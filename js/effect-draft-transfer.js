// A draft may still have XML errors. Map only complete manuscript text or
// untouched source paragraphs and retain the user's surrounding code verbatim.
(() => {
  "use strict";
  const effects = window.BookieEffects;
  const ns = "http://www.w3.org/1999/xhtml";
  const serialize = effects.serializeFragment;

  function selectedRows(rows, c) {
    const {start,end,from,to,replaceGame} = c;
    const html = effects.markup(rows,{type:"original",start,end,from,to,replaceGame});
    const doc = new DOMParser().parseFromString('<root xmlns="'+ns+'" xmlns:epub="http://www.idpf.org/2007/ops">'+html+'</root>',"application/xml");
    return Array.from(doc.documentElement.children, el => {
      const whole = serialize(el);
      return {el,whole};
    });
  }

  // Skip entire markup tokens, including quoted attributes and comments.
  // Even a broken tag is opaque: its attributes cannot stand in for prose.
  function tagEnd(html,start) {
    for (const [open,close] of [["<!--","-->"],["<![CDATA[","]]>"],["<?","?>"]]) {
      if (html.startsWith(open,start)) {
        const end = html.indexOf(close,start+open.length);
        return end < 0 ? html.length : end+close.length;
      }
    }
    let quote = "";
    for (let i=start+1; i<html.length; i++) {
      const ch = html[i];
      if (quote) { if (ch === quote) quote = ""; }
      else if (ch === '"' || ch === "'") quote = ch;
      else if (ch === ">") return i+1;
    }
    return html.length;
  }

  function innerMarkup(el) {
    if (!Array.from(el.attributes).some(a=>!a.name.startsWith("xmlns"))) {
      return Array.from(el.childNodes,serialize).join("");
    }
    const span = el.ownerDocument.createElementNS(ns,"span");
    for (const attr of el.attributes) if (!attr.name.startsWith("xmlns")) span.setAttributeNS(attr.namespaceURI,attr.name,attr.value);
    span.append(...Array.from(el.childNodes,n=>n.cloneNode(true)));
    return serialize(span);
  }

  function textValue(raw) {
    if (!raw.includes("&")) return raw;
    const doc = new DOMParser().parseFromString("<r>"+raw+"</r>","application/xml");
    return doc.querySelector("parsererror") ? raw : doc.documentElement.textContent;
  }

  effects.transferDraft = function (sourceRows,example,targetRows,target) {
    const raw = example.html ?? example.customHtml;
    if (!raw) return null;
    const html = effects.cleanNamespaces(raw);
    // Valid fragments already went through the structural transfer engine.
    // Its refusal can mean an ambiguous alignment or a deliberately removed field.
    try { effects.markup(sourceRows,example); return null; } catch {}
    let source, dest;
    try {
      source = selectedRows(sourceRows,example);
      dest = selectedRows(targetRows,target);
    } catch { return null; }
    if (!source.length || source.length !== dest.length) return null;
    for (let n=0;n<source.length;n++) {
      if (!!source[n].el.textContent.trim() !== !!dest[n].el.textContent.trim()) return null;
    }
    let row = 0, pos = 0, out = "";
    while (pos < html.length) {
      const original = source[row];
      if (original && html.startsWith(original.whole,pos)) {
        out += dest[row++].whole; pos += original.whole.length; continue;
      }
      if (html[pos] === "<") {
        const end = tagEnd(html,pos);
        const token = html.slice(pos,end);
        // Existing links and IDs are transferable as whole paragraphs above.
        // A literal reference inside an arbitrary broken tag could belong to the seed alone.
        if (/\s(?:id|href|src|epub:type)\s*=/i.test(token)) return null;
        out += token; pos = end; continue;
      }
      const next = html.indexOf("<",pos);
      const raw = html.slice(pos,next<0 ? html.length : next);
      pos += raw.length;
      if (!raw.trim()) { out += raw; continue; }
      const text = textValue(raw);
      let offset = 0;
      while (offset < text.length) {
        const space = /^\s+/u.exec(text.slice(offset));
        if (space) { out += space[0]; offset += space[0].length; continue; }
        const from = source[row]?.el;
        if (!from || from.hasAttribute("id") || from.querySelector("a,img,[id],[href],[src]")) return null;
        const words = from.textContent.trim().split(/\s+/u);
        if (!words[0]) return null;
        for (const [i,word] of words.entries()) {
          if (i) {
            const gap = /^\s+/u.exec(text.slice(offset));
            if (!gap) return null;
            offset += gap[0].length;
          }
          if (!text.startsWith(word,offset)) return null;
          offset += word.length;
        }
        out += innerMarkup(dest[row++].el);
      }
    }
    return row === source.length ? out : null;
  };
})();
