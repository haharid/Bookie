// Range changes are prepared in memory. A caller commits the complete result
// only after the same renderer used by the EPUB export accepts it.
(function (engine) {
  "use strict";
  const invalid = message => { throw Error(message); };
  const compare = (a,b) => a.row - b.row || a.offset - b.offset;
  const head = c => ({row:c.start,offset:c.from ?? 0});
  const tail = (rows,c) => ({row:c.end,offset:c.to ?? rows[c.end].text.length});
  const copy = value => JSON.parse(JSON.stringify(value));
  const xml = engine.serializeFragment;
  const parseMarkup = (html, type) => {
    const root=engine.fragment(html);
    return type==="original" ? root : root.firstElementChild;
  };
  const custom = c => c.html ?? c.customHtml;
  const own = (obj,key) => Object.prototype.hasOwnProperty.call(obj,key);

  function slice(rows, base, first, last) {
    if (compare(first,last) >= 0) return null;
    let start = first.row, end = last.row, from = first.offset, to = last.offset;
    if (start < end && from > 0 && from === rows[start].text.length) { start++; from = 0; }
    if (start < end && to === 0) { end--; to = rows[end].text.length; }
    if (start === end && from >= to) return null;
    const result = {...copy(base),start,end};
    for (const prop of ["from","to","html","customHtml","batch"]) delete result[prop];
    if (from) result.from = from;
    if (to !== rows[end].text.length) result.to = to;
    for (const prop of ["speakers","roles","roleOverrides"]) {
      if (result[prop]) result[prop] = Object.fromEntries(Object.entries(result[prop]).filter(([i]) => i >= start && i <= end));
    }
    if (result.messages) result.messages = result.messages.filter(s => s.row >= start && s.row <= end);
    if (result.speakers?.[end]?.nameOnly && end < base.end) invalid("화자 이름과 뒤의 메시지를 함께 선택해 주세요.");
    return result;
  }

  function layout(rows, candidate) {
    const structure = engine.fragment(engine.rowLayout(rows,candidate)).firstElementChild;
    const keys = Array.from(structure.children,el => {
      const row = el.getAttribute("data-effect-row") ?? el.querySelector("[data-effect-row]")?.getAttribute("data-effect-row");
      const lane = candidate.type === "chat" && el.classList.contains("name1") ? "name" : "content";
      return row + "/" + lane;
    });
    const plain = parseMarkup(engine.markup(rows,{...candidate,html:null,customHtml:null}),candidate.type);
    return {keys,plain};
  }

  function stripDeclarations(node) {
    const el = node.cloneNode(true);
    for (const child of [el,...el.querySelectorAll("*")]) {
      for (const attr of Array.from(child.attributes)) if (attr.name === "xmlns" || attr.name.startsWith("xmlns:")) child.removeAttributeNode(attr);
    }
    return el;
  }
  const identical = (a,b) => stripDeclarations(a).isEqualNode(stripDeclarations(b));
  function shell(node) { return node.cloneNode(false); }
  const unsafe = () => invalid("수정한 HTML을 새 범위에 정확히 대응시킬 수 없어요. 해당 HTML을 조정한 뒤 다시 시도해 주세요.");

  // In a boxed preset the source paragraphs are siblings inside the content
  // element, even when the edited HTML has several outer frames.
  function resizeBox(rows, source, result) {
    if (source.type!=="original" || custom(source)==null) return null;
    const root=engine.fragment(engine.markup(rows,source));
    let body=root;
    while (body.childElementCount===1 && !body.firstElementChild.matches(".ffl-t") && /^(div|section|article|blockquote)$/.test(body.firstElementChild.localName) &&
        [...body.childNodes].every(n=>n.nodeType===1 || n.nodeType===3 && !n.textContent.trim())) {
      body=body.firstElementChild;
    }
    if (body===root) return null;
    const fields=Array.from(body.children);
    if (fields.length!==source.end-source.start+1 || !fields.every((el,i)=>el.localName==="p" || i===0 && el.matches("div.ffl-t")) ||
        [...body.childNodes].some(n=>n.nodeType!==1 && (n.nodeType!==3 || n.textContent.trim()))) return null;

    const plain=c=>Array.from(engine.fragment(engine.markup(rows,{...c,html:null,customHtml:null})).children);
    const old=plain(source), next=plain(result);
    const classes=[...fields[0].classList].filter(cls=>fields[0].localName==="p" && fields.every((el,i)=>el.classList.contains(cls) && !old[i].classList.contains(cls)));
    const styles=Array.from(fields[0].style).filter(k=>fields[0].localName==="p" && fields.every((el,i)=>
      el.style.getPropertyValue(k)===fields[0].style.getPropertyValue(k) &&
      el.style.getPropertyPriority(k)===fields[0].style.getPropertyPriority(k) &&
      el.style.getPropertyValue(k)!==old[i].style.getPropertyValue(k)));
    for (let i=0;i<next.length;i++) {
      const row=result.start+i, j=row-source.start, field=fields[j];
      if (!field) {
        for (const cls of classes) next[i].classList.add(cls);
        for (const k of styles) next[i].style.setProperty(k,fields[0].style.getPropertyValue(k),fields[0].style.getPropertyPriority(k));
        continue;
      }
      const start=c=>row===c.start ? c.from ?? 0 : 0;
      const end=c=>row===c.end ? c.to ?? rows[row].text.length : rows[row].text.length;
      if (start(source)===start(result) && end(source)===end(result)) {next[i]=field;continue;}
      if (identical(field,old[j])) continue;
      if (field.textContent!==old[j].textContent) unsafe();
      const lo=Math.max(start(source),start(result)), hi=Math.min(end(source),end(result));
      if (lo>=hi) unsafe();
      const target=next[i], kept=engine.sliceParagraph(field,lo-start(source),hi-start(source));
      if (lo>start(result)) kept.prepend(...Array.from(engine.sliceParagraph(target,0,lo-start(result)).childNodes));
      if (hi<end(result)) kept.append(...Array.from(engine.sliceParagraph(target,hi-start(result),target.textContent.length).childNodes));
      if (target.id) kept.id=target.id;else kept.removeAttribute("id");
      next[i]=kept;
    }
    body.replaceChildren(...next);
    result.html=Array.from(root.childNodes,xml).join("");
    engine.markup(rows,result);
    return result;
  }

  // The original and edited outer structure anchor each row. Whole unchanged
  // source rows can carry arbitrary valid inner formatting across a split.
  function preserve(rows, contributors, result) {
    if (!contributors.some(c => custom(c) != null)) return result;
    const target = layout(rows,result);
    let wrapper = null;
    const patches = new Map();
    for (const src of contributors) {
      const {keys,plain} = layout(rows,src);
      const altered = custom(src) == null ? plain : parseMarkup(engine.markup(rows,src),src.type);
      if (altered.children.length !== keys.length || Array.from(altered.childNodes).some(n => n.nodeType === 3 && n.textContent.trim())) unsafe();
      if (wrapper && !identical(shell(wrapper),shell(altered))) unsafe();
      wrapper = altered;
      keys.forEach((key,i) => {
        const edited = altered.children[i], original = plain.children[i];
        if (identical(edited,original)) return;
        if (patches.has(key)) unsafe();
        patches.set(key,{original,edited});
      });
    }
    const out = shell(wrapper);
    for (const [i, el] of Array.from(target.plain.children).entries()) {
      const key = target.keys[i], patch = patches.get(key);
      if (patch && !identical(el,patch.original)) unsafe();
      out.appendChild((patch ? patch.edited : el).cloneNode(true));
      patches.delete(key);
    }
    // A modified name might disappear when two same-speaker runs join.
    // Retain the two original effects when this would lose a custom edit.
    for (const key of patches.keys()) {
      const row = Number(key.split("/")[0]);
      if (row >= result.start && row <= result.end) unsafe();
    }
    result.html = result.type === "original" ? Array.from(out.children,xml).join("\n") : xml(out);
    engine.markup(rows,result);
    return result;
  }

  function point(rows, row, offset) {
    if (!Number.isInteger(row) || !rows[row] || !Number.isInteger(offset) || offset < 0 || offset > rows[row].text.length) {
      invalid("현재 회차의 본문 안에서 범위를 선택해 주세요.");
    }
    return {row,offset};
  }

  function editRange(rows, source, action, selection) {
    const first = head(source), last = tail(rows,source);
    const start = point(rows,selection.start,selection.from ?? 0);
    const end = action === "split" ? start : point(rows,selection.end,selection.to ?? rows[selection.end]?.text.length);
    if (compare(start,first) < 0 || compare(end,last) > 0 || compare(start,end) > 0) invalid("수정 중인 효과 안에서 위치를 골라 주세요.");
    if (action !== "split" && action !== "eject") invalid("범위 편집 종류를 확인해 주세요.");
    if (action === "eject" && compare(start,end) === 0) invalid("효과 밖으로 뺄 내용을 선택해 주세요.");
    const parts = [slice(rows,source,first,start),slice(rows,source,end,last)].filter(Boolean);
    if (action === "split" && parts.length !== 2) invalid("두 효과 사이가 될 본문 위치에 커서를 놓아 주세요.");
    return parts.map(part => preserve(rows,[source],part));
  }

  function mergeRanges(rows, a, b) {
    const [left,right] = compare(head(a),head(b)) <= 0 ? [a,b] : [b,a];
    if (left.type !== right.type) invalid("같은 종류의 효과끼리 합칠 수 있어요.");
    const end = tail(rows,left), start = head(right);
    if (compare(end,start) > 0) invalid("서로 겹친 효과의 범위를 먼저 조정해 주세요.");
    const gap = rows.slice(end.row,start.row+1);
    if (gap.some((row,i) => row.protected || row.text.slice(i === 0 ? end.offset : 0,
        i === gap.length-1 ? start.offset : undefined).trim())) invalid("사이에 일반 본문이 있어요. 바로 이웃한 효과를 선택해 주세요.");
    const result = {...copy(left),end:right.end,to:right.to};
    delete result.html; delete result.customHtml; delete result.batch;
    for (const key of ["speakers","roles","roleOverrides"]) {
      if (!left[key] && !right[key]) continue;
      result[key] = {...left[key]};
      for (const [i,val] of Object.entries(right[key] || {})) {
        if (own(result[key],i) && JSON.stringify(result[key][i]) !== JSON.stringify(val)) invalid("같은 문단에 서로 다른 화자나 역할이 있어요.");
        result[key][i] = val;
      }
    }
    result.directions = {...left.directions,...right.directions};
    if (left.messages || right.messages) result.messages = [...(left.messages || []),...(right.messages || [])];
    return preserve(rows,[left,right],result);
  }

  // Read the unstyled preview, whose row text and character offsets exactly
  // match the normalized XHTML. A caret is a split point or a whole-row eject.
  function selectionSpan(doc, rows, action) {
    const selection = doc?.getSelection();
    if (!selection?.rangeCount) invalid("적용 전 미리보기에서 커서를 놓거나 본문을 드래그해 주세요.");
    const range = selection.getRangeAt(0);
    const elements = Array.from(doc.querySelectorAll("[data-effect-row]"));
    function boundary(container,offset,atStart) {
      const nearest = (container.nodeType === 1 ? container : container.parentElement)?.closest("[data-effect-row]");
      if (nearest) {
        const local = doc.createRange(); local.selectNodeContents(nearest); local.setEnd(container,offset);
        return point(rows, Number(nearest.dataset.effectRow),local.toString().length);
      }
      const touched = elements.filter(el => range.intersectsNode(el));
      const edge = atStart ? touched[0] : touched[touched.length-1];
      if (!edge) invalid("본문 문단 안에서 커서를 놓거나 드래그해 주세요.");
      const row = Number(edge.dataset.effectRow);
      return {row,offset:atStart ? 0 : rows[row].text.length};
    }
    const first = boundary(range.startContainer,range.startOffset,true);
    if (selection.isCollapsed && action === "eject") return {start:first.row,end:first.row};
    const last = selection.isCollapsed ? first : boundary(range.endContainer,range.endOffset,false);
    return {start:first.row,from:first.offset,end:last.row,to:last.offset};
  }

  function setRole(rows, source, index, value) {
    if (source.type !== "board" || index < source.start || index > source.end ||
        !["category","title","author","body","count","comment","reply","reactions"].includes(value)) invalid("게시글 문단과 역할을 확인해 주세요.");
    const result = copy(source);
    result.roles = {...result.roles,[index]:value};
    result.roleOverrides = {...result.roleOverrides,[index]:value};
    delete result.html; delete result.customHtml;
    return preserve(rows,[source],result);
  }
  function resize(rows, source, span) {
    if (compare(head(source),head(span))===0 && compare(tail(rows,source),tail(rows,span))===0) return copy(source);
    const result = {...copy(source),...span,...engine.describe(rows,span.start,span.end,source.type)};
    delete result.html; delete result.customHtml;
    if (span.from==null) delete result.from;
    if (span.to==null) delete result.to;
    delete result.autoRows; delete result.sharedFrame;
    for (const name of ["roles","speakers","roleOverrides"]) {
      const entries = Object.entries(copy(source[name] || {})).filter(([i])=>i >= span.start && i <= span.end);
      if (entries.length || result[name]) result[name] = {...result[name],...Object.fromEntries(entries)};
    }
    if (result.roleOverrides) result.roleOverrides = Object.fromEntries(Object.entries(result.roleOverrides).filter(([i])=>i >= span.start && i <= span.end));
    for (const speaker of Object.values(result.speakers || {})) {
      if (own(source.directions || {},speaker.name || "")) speaker.direction = source.directions[speaker.name || ""];
    }
    return resizeBox(rows,source,result) || preserve(rows,[source],result);
  }
  engine.range = {edit:editRange,merge:mergeRanges,selection:selectionSpan,setRole,resize};
})(window.BookieEffects);
