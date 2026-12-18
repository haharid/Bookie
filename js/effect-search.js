/* Search what the book actually contains, and retain the source range for editing. */
(function () {
  "use strict";
  const rowName = /^(p|h[1-6])$/;
  const sectionName = /^(p|h[1-6]|div|section|article|aside|header|footer|li|blockquote|td|tr|ol|ul|table|main|pre|figure|figcaption|nav)$/;
  function number(el, attr) {return el.hasAttribute(attr) ? Number(el.getAttribute(attr)) : undefined;}
  function extend(a,b) {
    if (!b) return a;
    if (!a) return b;
    return {start:Math.min(a.start,b.start),end:Math.max(a.end,b.end),effect:a.effect && a.effect === b.effect ? a.effect : null};
  }

  // The XML parser normalizes tag spellings and whitespace when reserializing.
  // Keep the exact original bytes-as-text for code search. Pair the real tags
  // with the preview DOM by document order, excluding comments and quoted >.
  function lexBody(xml, body, metadata) {
    const markup = /<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<\?[\s\S]*?\?>|<![^>]*>|<\/?[\w:.-]+(?:[^>"']|"[^"]*"|'[^']*')*>/g;
    const nodes = Array.from(body.querySelectorAll("*"));
    const stack = [], spans = [];
    let base = -1, end = -1, cursor = 0, next = 0;
    function emit(lo,hi,info,markup=false) {
      if (info && hi > lo) spans.push({lo:lo-base,hi:hi-base,info,markup});
    }
    for (const match of xml.matchAll(markup)) {
      const raw = match[0], start = match.index, stop = start + raw.length;
      const name = /^<(\/?)([\w:.-]+)/.exec(raw);
      const local = name?.[2].split(":").pop(), close = name?.[1] === "/";
      if (base < 0) {
        if (local === "body" && !close) {base = stop; cursor = stop;}
        continue;
      }
      const content=stack.at(-1)?.content;
      if (local === "body" && close) {emit(cursor,start,content); end = start;break;}
      emit(cursor,start,content); cursor = stop;
      if (!local) {emit(start,stop,content,true); continue;}
      if (close) {emit(start,stop,stack.pop()?.closing,true); continue;}
      const el = nodes[next++];
      if (!el || el.localName !== local) throw Error("검색 위치와 회차 XHTML의 요소 순서가 일치하지 않아요.");
      const meta=metadata.get(el);
      emit(start,stop,meta.opening || meta.range,true);
      if (!raw.endsWith("/>")) stack.push({content:meta.content,closing:meta.opening ? meta.closing : meta.range});
    }
    if (base < 0 || end < base || next !== nodes.length) throw Error("검색할 회차 본문을 확인해 주세요.");
    const prefix = xml.slice(0,base), lineStarts = [0];
    const value = xml.slice(base,end);
    for (let i=0;i<value.length;i++) if (value[i] === "\n") lineStarts.push(i+1);
    return {value,spans,caseSensitive:true,lineStarts,firstLine:prefix.split("\n").length,
      firstColumn:base-prefix.lastIndexOf("\n")};
  }

  function build(xml, markedXml, sourceRows) {
    const parsed = new DOMParser().parseFromString(markedXml || xml,"application/xml");
    const body = parsed.getElementsByTagNameNS("*","body")[0];
    if (!body || parsed.getElementsByTagNameNS("*","parsererror").length) throw Error("회차 XHTML을 읽을 수 없어요.");
    const metadata = new WeakMap();
    let sourceIndex = 0;
    function edge(el,kind) {
      const prefix="data-effect-"+kind+"-";
      const start=number(el,prefix+"start");
      if (start==null) return null;
      const effect={start,end:number(el,prefix+"end"),from:number(el,prefix+"from"),to:number(el,prefix+"to")};
      return {...effect,effect};
    }
    function visit(el, inherited) {
      const rawStart = number(el,"data-effect-start");
      const effect = rawStart != null ? {start:rawStart,end:number(el,"data-effect-end"),from:number(el,"data-effect-from"),to:number(el,"data-effect-to")} : inherited?.effect;
      let row;
      if (!markedXml && rowName.test(el.localName)) row = sourceIndex++;
      else row = number(el,"data-effect-row") ?? inherited?.row;
      // A custom effect may contain new words and markup with no paragraph
      // counterpart. These results navigate to the owning editable effect.
      const own = effect ? {...effect,effect} : row != null ? {start:row,end:row} : null;
      const meta = {row,effect,range:own}; metadata.set(el,meta);
      let descendants = null;
      for (const child of el.children) descendants = extend(descendants,visit(child,meta));
      meta.range = own || descendants;
      // A wrapper spanning several edits belongs to one record at its opening
      // and another at its closing. Its descendants keep their own ranges.
      meta.opening=edge(el,"open");
      meta.closing=edge(el,"close");
      meta.content=meta.opening || meta.range;
      return meta.range;
    }
    visit(body,null);
    const used = new Map(), parts = [], spans = [];
    let length = 0, lines = 0;
    function line(value,info) {
      if (!info) return;
      if (lines++) {parts.push("\n");length++;}
      const lo = length; length += value.length; parts.push(value);
      let offset;
      if (info.effect) {
        const e = info.effect;
        used.set(e.end,e.to ?? sourceRows[e.end]?.text.length ?? 0);
      } else if (info.start === info.end) {
        const source = sourceRows[info.start]?.text || "";
        const pos = source.indexOf(value,used.get(info.start) || 0);
        if (pos >= 0) {offset = pos; used.set(info.start,pos+value.length);}
      }
      spans.push({lo,hi:length,info,offset});
    }
    const visibleText = el => {
      if (el.nodeType === 3 || el.nodeType === 4) return el.nodeValue;
      if (el.nodeType !== 1 || el.hasAttribute("hidden") || window.BookieEffectCatalog?.isPlayerGlyph?.(el)) return "";
      if (el.localName === "br") return "\n";
      return Array.from(el.childNodes,visibleText).join("");
    };
    function read(el) {
      if (el.hasAttribute("hidden") || ["script","style"].includes(el.localName)) return;
      const meta = metadata.get(el);
      const blocks = Array.from(el.children).some(child=>sectionName.test(child.localName));
      if (!blocks) {
        const value = visibleText(el);
        // A placeholder <p><br/></p> represents one empty paragraph.
        line(/^\n$/.test(value) ? "" : value,meta.content); return;
      }
      let inline = "";
      function flush() {if (inline.trim()) line(inline,meta.content); inline = "";}
      for (const child of el.childNodes) {
        if (child.nodeType === 1 && sectionName.test(child.localName)) {flush();read(child);}
        else inline += visibleText(child);
      }
      flush();
    }
    read(body);
    return {text:{value:parts.join(""),spans}, code:lexBody(xml,body,metadata)};
  }

  function compact(value,positions) {
    const chars = []; let offset = 0;
    for (const part of value.matchAll(/\S+/g)) {
      chars.push(part[0]);
      if (positions) positions.push({lo:offset,hi:offset+part[0].length,original:part.index});
      offset += part[0].length;
    }
    return chars.join("");
  }
  // First span whose exclusive end is after the given UTF-16 offset.
  function locate(spans,offset) {
    let lo = 0, hi = spans.length;
    while (lo < hi) {const mid = (lo+hi)>>>1;if(spans[mid].hi <= offset) lo = mid+1;else hi = mid;}
    return lo;
  }
  function find(view,query,loose) {
    let text = view.value, pattern = query;
    if (!pattern.trim()) return [];
    if (loose) {
      pattern = compact(pattern);
      if (!view.compacted) {const positions = [];view.compacted = {value:compact(text,positions),positions};}
      text = view.compacted.value;
    }
    const escaped = pattern.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
    const results = [];
    for (const occurrence of text.matchAll(new RegExp(escaped,view.caseSensitive ? "gu" : "giu"))) {
      let from = occurrence.index, to = from + occurrence[0].length;
      if (loose) {
        const ps = view.compacted.positions, left = ps[locate(ps,from)], right = ps[locate(ps,to-1)];
        from = left.original+from-left.lo; to = right.original+to-right.lo;
      }
      let first, last, shape = null, markup = false;
      for (let i=locate(view.spans,from);i<view.spans.length && view.spans[i].lo<to;i++) {
        const s = view.spans[i];
        first ||= s; last = s; shape = extend(shape,s.info); markup ||= s.markup;
      }
      if (!shape) continue;
      let startOffset, endOffset;
      if (!shape.effect && first.info.start === shape.start && first.offset != null) startOffset = first.offset + Math.max(0,from-first.lo);
      if (!shape.effect && last.info.end === shape.end && last.offset != null) endOffset = last.offset + Math.min(last.hi-last.lo,to-last.lo);
      const prefix = view.value.slice(Math.max(0,from-26),from);
      const hit = to-from > 140 ? view.value.slice(from,from+137)+"…" : view.value.slice(from,to);
      const result = {start:shape.start,end:shape.end,from:startOffset,to:endOffset,effect:shape.effect,
        snippet:prefix+hit+view.value.slice(to,to+42),match:hit,markup};
      if (view.lineStarts) {
        let low=0, high=view.lineStarts.length;
        while(low+1<high){const mid=(low+high)>>>1;if(view.lineStarts[mid]<=from) low=mid; else high=mid;}
        result.line = view.firstLine+low;
        result.column = (low ? 1 : view.firstColumn)+from-view.lineStarts[low];
      }
      results.push(result);
    }
    return results;
  }
  function codeSample(view,hit) {
    if (!view.rowRanges) {
      view.rowRanges = new Map();
      for (const s of view.spans) {
        const key = s.info.start + "/" + s.info.end;
        const range = view.rowRanges.get(key);
        if (range) range.hi = s.hi;
        else view.rowRanges.set(key,{lo:s.lo,hi:s.hi});
      }
    }
    const range = view.rowRanges.get(hit.start+"/"+hit.end) || view.rowRanges.get(hit.start+"/"+hit.start);
    if (!range) return "";
    const source = view.value.slice(range.lo,range.hi);
    const pos = source.indexOf(hit.match);
    const begin = Math.max(0,pos-32);
    return (begin ? "…" : "")+source.slice(begin,begin+140)+(source.length>begin+140?"…":"");
  }
  window.BookieEffectSearch = {build,find,codeSample};
})();
