/* A whole-book rule styles literal manuscript text. The editing controls store
   only query/template; the exact text, links and attributes come from the book. */
(() => {
  "use strict";
  const ns="http://www.w3.org/1999/xhtml";
  const allowed=new Set("span b strong i em u del s small sub sup code ruby rt rp".split(" "));
  const blocks=new Set("html body div p h1 h2 h3 h4 h5 h6 address article aside blockquote dd dl dt figcaption figure footer header hr li main nav ol pre section table caption thead tbody tfoot tr td th ul br rt rp".split(" "));
  const invisible=new Set("head script style title template iframe object svg math".split(" "));
  const parse=value=>new DOMParser().parseFromString(value,"application/xhtml+xml");
  function isError(doc) {return !!doc.getElementsByTagNameNS("*","parsererror").length;}
  function compile(query,template) {
    if (typeof query!=="string" || !query.trim()) throw Error("서식을 입힐 단어나 문구를 입력해 주세요.");
    if (typeof template!=="string") throw Error("적용할 서식 HTML을 입력해 주세요.");
    const doc=parse('<root xmlns="'+ns+'">'+template+'</root>'),root=doc.documentElement;
    if (isError(doc)) throw Error("단어 서식의 여닫는 태그와 속성을 확인해 주세요.");
    const chain=[];
    let parent=root;
    // A wrapper may be indented. The innermost text must retain the exact
    // original phrase, including spaces and punctuation.
    while (parent.childElementCount) {
      if (parent.childElementCount!==1 || Array.from(parent.childNodes).some(n=>n.nodeType!==1 && (n.nodeType!==3 || n.data.trim()))) {
        throw Error("찾을 문구 전체를 한 겹 또는 여러 겹의 태그로 감싸 주세요.");
      }
      const el=parent.firstElementChild;
      if (el.namespaceURI!==ns || !allowed.has(el.localName)) throw Error("단어 서식에는 span, strong, em, u 같은 글자 태그를 사용해 주세요.");
      for (const a of el.attributes) {
        if (!["class","style","title","lang","xml:lang","dir","role","aria-label"].includes(a.name)) {
          throw Error("단어 서식에 사용할 수 없는 속성이에요. "+a.name);
        }
        if (a.name==="style" && /url|@|\\|expression|\/\*|behavior|-moz-binding/i.test(a.value)) {
          throw Error("단어 서식에는 EPUB 내부에서 표시할 글자 스타일을 사용해 주세요.");
        }
      }
      chain.push(el.cloneNode(false));parent=el;
    }
    if (!chain.length || parent.textContent!==query || Array.from(parent.childNodes).some(n=>n.nodeType!==3 && n.nodeType!==4)) {
      throw Error("서식 태그 안에 찾을 문구를 원문과 똑같이 넣어 주세요.");
    }
    return chain;
  }

  function rule(query,template) {
    compile(query,template);
    return {query,template};
  }

  function readChapter(xhtml) {
    const doc=parse(xhtml),body=doc.getElementsByTagNameNS("*","body")[0];
    if (isError(doc) || !body) throw Error("단어 서식을 적용할 회차의 XHTML 본문을 확인해 주세요.");
    return {doc,body};
  }
  function hidden(el) {
    return invisible.has(el.localName) || el.hasAttribute("hidden") || el.getAttribute("aria-hidden")==="true" ||
      /(?:^|;)\s*(?:display\s*:\s*none|visibility\s*:\s*(?:hidden|collapse))\s*(?:!\s*important\s*)?(?:;|$)/i.test(el.getAttribute("style") || "");
  }
  function textRuns(body) {
    const runs=[];
    let nodes=[];
    function flush() {
      if (nodes.length) runs.push({nodes,text:nodes.map(n=>n.data).join("")});
      nodes=[];
    }
    function visit(node) {
      if (node.nodeType===3 || node.nodeType===4) {if (node.length) nodes.push(node);return;}
      if (node.nodeType!==1) return;
      if (hidden(node) || node.localName==="img" || window.BookieEffectCatalog?.isPlayerGlyph?.(node)) {flush();return;}
      const boundary=blocks.has(node.localName);
      if (boundary) flush();
      for (const child of node.childNodes) visit(child);
      if (boundary) flush();
    }
    visit(body);flush();
    return runs;
  }
  function textBlocks(xhtml) {return textRuns(readChapter(xhtml).body).map(run=>run.text);}
  function* matches(text,query) {
    if (!query) return;
    for (let i=text.indexOf(query);i>=0;i=text.indexOf(query,i+query.length)) yield i;
  }
  function count(values,query) {
    let total=0;
    for (const text of values) for (const ignored of matches(text,query)) total++;
    return total;
  }
  function sameWrapper(el,model) {
    if (el.localName!==model.localName) return false;
    return Array.from(model.attributes).every(attr=>{
      if (attr.name==="class") return Array.from(model.classList).every(name=>el.classList.contains(name));
      if (attr.name==="style" && model.style?.length) {
        return Array.from(model.style).every(name=>model.style.getPropertyValue(name)===el.style.getPropertyValue(name) &&
          model.style.getPropertyPriority(name)===el.style.getPropertyPriority(name));
      }
      return el.getAttribute(attr.name)===attr.value;
    });
  }
  function alreadyStyled(node,chain) {
    let i=chain.length-1;
    for (let parent=node.parentElement;parent;parent=parent.parentElement) {
      if (blocks.has(parent.localName) && !allowed.has(parent.localName)) break;
      if (sameWrapper(parent,chain[i])) {
        if (--i<0) return true;
      }
    }
    return false;
  }
  function separate(node,offset) {
    // splitText on an XML CDATA section is not consistently supported by
    // browser DOMs. Create its sibling in the same node type.
    if (node.nodeType!==4) return node.splitText(offset);
    const tail=node.ownerDocument.createCDATASection(node.data.slice(offset));
    node.deleteData(offset,node.length-offset);node.parentNode.insertBefore(tail,node.nextSibling);
    return tail;
  }
  function decorate(parts,chain) {
    const chosen=new Set(),leaves=[];
    for (const {node,lo,hi} of parts) {
      if (alreadyStyled(node,chain)) continue;
      if (hi<node.length) separate(node,hi);
      const selected=lo ? separate(node,lo) : node;
      chosen.add(selected);leaves.push(selected);
    }
    // Keep an existing inline element whole when all its children are selected.
    // Partial links or spans keep their exact ID and original click area.
    for (const leaf of leaves) {
      let el=leaf.parentElement;
      while (el && !blocks.has(el.localName) && !hidden(el) && Array.from(el.childNodes).every(n=>chosen.has(n))) {
        chosen.add(el);el=el.parentElement;
      }
    }
    const roots=[];
    for (const leaf of leaves) {
      let el=leaf;
      while (chosen.has(el.parentNode)) el=el.parentNode;
      if (roots.at(-1)!==el) roots.push(el);
    }
    for (let i=0;i<roots.length;) {
      const first=roots[i],doc=first.ownerDocument;
      const top=doc.importNode(chain[0],false);
      let slot=top;
      for (const model of chain.slice(1)) slot=slot.appendChild(doc.importNode(model,false));
      first.parentNode.insertBefore(top,first);
      while (i<roots.length) {
        const item=roots[i++],next=item.nextSibling;
        slot.appendChild(item);
        if (roots[i]!==next) break;
      }
    }
    return leaves.length>0;
  }
  function apply(xhtml,rules) {
    const counts=[];
    if (!rules?.length) return {xhtml,counts};
    const {doc,body}=readChapter(xhtml);
    let changed=false;
    for (const {query,template} of rules) {
      const chain=compile(query,template);
      let hits=0;
      for (const {text,nodes} of textRuns(body)) {
        const starts=Array.from(matches(text,query));
        if (!starts.length) continue;
        hits+=starts.length;
        // Later occurrences leave the prefix of each original text node intact
        // so indices for the earlier matches still refer to the source text.
        let index=nodes.length-1,end=text.length;
        const lengths=nodes.map(n=>n.length);
        for (const start of starts.reverse()) {
          const finish=start+query.length;
          while (index>0 && end-lengths[index]>=finish) end-=lengths[index--];
          const parts=[];
          for (let j=index,hi=end;j>=0 && hi>start;j--) {
            const lo=hi-lengths[j];
            parts.push({node:nodes[j],lo:Math.max(start-lo,0),hi:Math.min(finish,hi)-lo});hi=lo;
          }
          if (decorate(parts.reverse(),chain)) changed=true;
        }
      }
      counts.push(hits);
    }
    if (changed) {
      const declaration=xhtml.match(/^\s*<\?xml\s[^?]*\?>\s*/)?.[0] || "";
      xhtml=declaration+window.BookieEffects.serializeDocument(doc).replace(/^\s*<\?xml\s[^?]*\?>\s*/,"");
    }
    return {xhtml,counts};
  }
  window.BookieWordFormat={apply,rule,textBlocks,count};
})();
