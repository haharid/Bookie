/* Only indent between block children. Inline runs, whitespace-sensitive elements,
   references, attributes, comments and entity spellings retain their source. */
(function () {
  "use strict";
  const blocks = new Set("div p blockquote ul ol li pre".split(" "));
  function format(source) {
    source=window.BookieEffects.cleanNamespaces(source);
    const doc = new DOMParser().parseFromString('<root xmlns:epub="http://www.idpf.org/2007/ops">'+source+"</root>","application/xml");
    if (doc.querySelector("parsererror")) return source;
    const root = {parts:[],name:"root"}, stack = [root];
    const tokens = source.match(/<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<\?[\s\S]*?\?>|<\/?[\w:.-]+(?:[^>"']|"[^"]*"|'[^']*')*>|[^<]+/g) || [];
    for (const token of tokens) {
      if (token.startsWith("</")) {stack.pop().end = token;continue;}
      const m = /^<([\w:.-]+)/.exec(token);
      if (!m) {stack.at(-1).parts.push(token);continue;}
      const node = {start:token,parts:[],name:m[1],end:""}; stack.at(-1).parts.push(node);
      if (!token.endsWith("/>")) stack.push(node);
    }
    function print(node,depth,preserve) {
      if (typeof node === "string") return node;
      const keep = preserve || node.name === "pre" || /xml:space\s*=\s*["']preserve["']|white-space\s*:\s*(?:pre|break-spaces)/i.test(node.start || "");
      const pieces = node.parts;
      const layout = !keep && (node === root || blocks.has(node.name)) && pieces.some(p=>typeof p === "object") &&
        pieces.every(p=>typeof p === "string" ? !p.trim() : blocks.has(p.name));
      const indent = "  ".repeat(depth);
      const body = layout ? pieces.filter(p=>typeof p === "object").map(p=>print(p,node === root ? depth : depth+1,keep)).join("\n"+indent+(node === root ? "" : "  ")) :
        pieces.map(p=>print(p,depth,keep)).join("");
      if (node === root) return body;
      return node.start+(layout ? "\n"+indent+"  "+body+"\n"+indent : body)+node.end;
    }
    return print(root,0,false);
  }
  function location(value,offset) {
    offset = Math.min(value.length,Math.max(0,offset));
    const head = value.slice(0,offset); return {line:head.split("\n").length,column:offset-head.lastIndexOf("\n")};
  }
  function issue(text,error) {
    if (error.line) {
      const lines = text.split("\n"), line = Math.max(1,Math.min(lines.length,error.line));
      return {line,column:Math.min(lines[line-1].length+1,Math.max(1,error.column || 1))};
    }
    const tag = /<([\w:.-]+)>/.exec(error.message);
    const attr = /속성이에요\.\s*([\w:.-]+)/.exec(error.message);
    const target = tag ? "<"+tag[1] : attr?.[1]+"=";
    const offset = (tag || attr) ? text.indexOf(target) : -1;
    return offset < 0 ? null : location(text,offset);
  }
  function select(textarea,start,end) {
    const value = textarea.value;
    textarea.focus({preventScroll:true}); textarea.setSelectionRange(start,end);
    const pos = location(value,start);
    const mirror = textarea.parentElement?.querySelector(".be-code-colors");
    const line = mirror?.children[pos.line-1];
    if (line) {
      mirror.scrollTop=textarea.scrollTop;
      let rect=line.getBoundingClientRect(), column=Math.min(pos.column-1,Math.max(0,line.textContent.length-1));
      const walker=document.createTreeWalker(line,NodeFilter.SHOW_TEXT);
      for (let node=walker.nextNode(); node; node=walker.nextNode()) {
        if (column<node.length) {
          const range=document.createRange();
          range.setStart(node,Math.min(column,node.length-1));
          range.setEnd(node,Math.min(column+1,node.length));
          rect=range.getBoundingClientRect(); break;
        }
        column-=node.length;
      }
      textarea.scrollTop += rect.top-textarea.getBoundingClientRect().top-textarea.clientHeight/2;
    }
    textarea.scrollLeft=0;
    textarea.dispatchEvent(new Event("scroll"));
  }
  function goto(textarea,pos) {
    const lines = textarea.value.split("\n");
    let start = 0; for (let i=0;i<pos.line-1;i++) start += lines[i].length+1;
    start += pos.column-1; select(textarea,start,Math.min(start+1,textarea.value.length));
  }
  const markupTokens=window.BookieEffects.markupTokens;

  const emptyTags=new Set("area base br col embed hr img input link meta param source track wbr".split(" "));
  function closingTagEdit(value,start,end,typed,prior=[]) {
    // In the ordinary keyboard path the '<' is already in the textarea.
    const begin=typed==="/" && start>0 && value[start-1]==="<" ? start-1 : typed==="</" ? start : -1;
    if (begin<0) return null;
    const stack=[...prior];
    for (const token of markupTokens(value.slice(0,begin))) {
      if (!token.complete || token.kind==="invalid") return null;
      if (token.kind==="open" && !token.selfClosing && !emptyTags.has(token.name.toLowerCase())) stack.push(token.name);
      if (token.kind==="close" && !emptyTags.has(token.name.toLowerCase()) && stack.length && stack.pop()!==token.name) return null;
    }
    const name=stack.at(-1);
    if (!name || !/^[a-z][a-z0-9]*$/.test(name)) return null;
    // The renderer owns the set of elements accepted by the final EPUB.
    try { window.BookieEffects?.continuation("<"+name+">"); } catch { return null; }
    const tail=value.slice(end);
    const suffix=new RegExp("^(?:</|/)?"+name+"\\s*>").exec(tail);
    const consumed=suffix?.[0] || (tail.startsWith(">") ? ">" : "");
    const text="</"+name+(suffix ? suffix[0].slice(suffix[0].indexOf(name)+name.length) : ">");
    return {start:begin,end:end+consumed.length,text,caret:begin+text.length};
  }

  const inserting=new WeakSet();
  function replaceRange(textarea,start,end,text) {
    if (textarea.disabled || textarea.readOnly) return;
    const doc=textarea.ownerDocument;
    if (doc.activeElement!==textarea) textarea.focus({preventScroll:true});
    textarea.setSelectionRange(start,end);
    if (textarea.value.slice(start,end)===text) {textarea.setSelectionRange(start+text.length,start+text.length);return;}
    inserting.add(textarea);
    try {
      // This editing command keeps a real textarea undo entry and emits input.
      if (doc.execCommand?.("insertText",false,text)) return;
      textarea.setRangeText(text,start,end,"end");
      textarea.dispatchEvent(new InputEvent("input",{bubbles:true,inputType:"insertText",data:text}));
    } finally {inserting.delete(textarea);}
  }

  function bindClosingTags(textarea,getPriorOpenTags) {
    textarea.addEventListener("beforeinput",event=>{
      if (!event.cancelable || event.defaultPrevented || event.isComposing || inserting.has(textarea) ||
          event.inputType!=="insertText" || (event.data!=="/" && event.data!=="</")) return;
      const {value,selectionStart:start,selectionEnd:end}=textarea;
      if (event.data==="/" && value[start-1]!=="<") return;
      const edit=closingTagEdit(value,start,end,event.data,getPriorOpenTags?.() || []);
      if (!edit) return;
      event.preventDefault();
      replaceRange(textarea,edit.start,edit.end,edit.text);
      textarea.setSelectionRange(edit.caret,edit.caret);
    });
  }

  window.BookieEditCode = {format,location,issue,select,goto,markupTokens,closingTagEdit,replaceRange,bindClosingTags};
})();
