// Inline formatting follows the labelled value, even when siblings move,
// appear or disappear. The candidate's own DOM supplies all text and links.
(() => {
  "use strict";
  const compact = value => value.replace(/\s/gu,"");
  const aliases = new Map();
  for (const names of [
    ["조회수","조회","조회횟수","views","view"], ["추천","추천수"], ["비추천","비추천수"],
    ["댓글","댓글수"], ["답글","답글수"], ["재게시","재게시수","리트윗","리트윗수"],
    ["인용","인용수"], ["마음에들어요","마음에들어요수","좋아요","좋아요수"],
    ["작성자","글쓴이"], ["이름","성명"], ["닉네임","별명"], ["레벨","lv","lv."],
    ["구독자","구독자수"], ["팔로워","팔로워수"], ["공유","공유수"]
  ]) for (const name of names) aliases.set(name,names[0]);

  // Sticky expressions make every non-separator character accountable.
  // A decimal and its unit form a single value, including optional spacing.
  const numeric = /([\p{L}_][\p{L}\p{M}_. \t-]{0,26}?|\p{Extended_Pictographic}\uFE0F?)(?:\s*[:：=＝|｜])?\s*([+-]?\d+(?:,\d{3})*(?:\.\d+)?(?:\s*(?:천만|백만|십만|[조억만천백kmb]))?(?:\s*(?:개|명|회|건|원|점|표|%|％))?)(?=$|[\s,，|｜/／·•;；)）\]】])/diyu;
  const named = /([\p{L}_][\p{L}\p{M}\p{N}_. \t-]{0,24}?)\s*[:：=＝|｜]\s*([^|｜/／·•;；)）\]】]+?)(?=\s*(?:$|[|｜/／·•;；)）\]】]))/dyu;
  const author = /(작성자|글쓴이|이름|성명|닉네임|별명)\s+([^|｜/／·•;；)）\]】]+?)(?=\s*(?:$|[|｜/／·•;；)）\]】]))/dyu;
  const separator = /[\s,，|｜/／·•;；(（\[【)）\]】]+/yu;
  function fields(text) {
    const result=new Map();
    let pos=0;
    while(pos<text.length) {
      separator.lastIndex=pos;
      if(separator.test(text))pos=separator.lastIndex;
      if(pos===text.length)break;
      numeric.lastIndex=named.lastIndex=author.lastIndex=pos;
      const found=numeric.exec(text) || named.exec(text) || author.exec(text);
      if(!found)return null;
      const label=compact(found[1]).toLowerCase(),key=aliases.get(label) || label;
      if(result.has(key))return null;
      const [start,labelEnd]=found.indices[1],[value,end]=found.indices[2];
      result.set(key,{key,start,labelEnd,value,end});
      pos=end;
    }
    return result;
  }

  // Compare positions without the indentation introduced by the HTML editor.
  // Preserve raw offsets for every operation on the candidate.
  function locate({start,labelEnd,value,end},from,to) {
    if(from===start && to===end)return ["start","end"];
    if(from===start && to===labelEnd)return ["start","labelEnd"];
    if(from===value && to===end)return ["value","end"];
    if(from===start && to===value)return ["start","value"];
    if(from===labelEnd && to===end)return ["labelEnd","end"];
    return null;
  }
  const identity=/^(?:id|href|src|name|xml:id|xlink:href|on\w+)$/i;
  function spans(root){
    const intervals=new Map();
    let pos=0;
    function read(node) {
      const from=pos;
      if(node.nodeType===3 || node.nodeType===4)pos+=compact(node.data).length;
      else if(node.nodeType===1){
        for(const c of node.childNodes)read(c);
        intervals.set(node,{from,to:pos});
      }
    }
    read(root);
    return intervals;
  }
  function plan(source,edited,left) {
    const before=spans(source),after=spans(edited),text=source.textContent;
    const total=after.get(edited).to;
    const offset=pos=>compact(text.slice(0,pos)).length;
    const positions=Array.from(left.values(),f=>({key:f.key,start:offset(f.start),labelEnd:offset(f.labelEnd),
      value:offset(f.value),end:offset(f.end)}));
    const items=new Map(),whole=[];
    for(const node of edited.querySelectorAll("*")) {
      const {from,to}=after.get(node);
      // A link or emphasis at this position in the original belongs to that
      // manuscript. A new emphasis on the same word elsewhere must still move.
      if(Array.from(source.getElementsByTagName(node.localName)).some(el=>
          before.get(el).from===from && before.get(el).to===to && el.isEqualNode(node)))continue;
      if(from===to || [...node.attributes].some(a=>identity.test(a.name)))return null;
      const entire=from===0 && to===total;
      if(entire && /^(?:p|div|header|section|aside|article|blockquote|li|h[1-6])$/.test(node.localName)){
        whole.push(node);continue;
      }
      const field=positions.find(f=>f.start<=from && to<=f.end);
      const cuts=field && locate(field,from,to);
      if(!cuts) {
        if(!entire)return null;
        whole.push(node);continue;
      }
      if(!items.has(field.key))items.set(field.key,[]);
      items.get(field.key).push({cuts,node});
    }
    if(!items.size)return null;
    // An extra role may inherit a repeated uniform wrapper. A role-specific
    // colour or class must never leak to an unfamiliar item.
    const sample=items.values().next().value;
    const same=(a,b)=>a.length===b.length && a.every(({cuts,node},i)=>
      cuts.join()===b[i].cuts.join() && node.cloneNode(false).isEqualNode(b[i].node.cloneNode(false)));
    const uniform=left.size>1 && items.size===left.size && [...items.values()].every(list=>same(list,sample));
    return {whole,items,common:uniform?sample:[]};
  }

  // Wrap the exact target range in place. Never slice a link into two
  // elements or invent a second bookmark while dividing neighbouring fields.
  function wrap(root,start,end,style) {
    const doc=root.ownerDocument,walker=doc.createTreeWalker(root,4|8);
    const range=doc.createRange();
    let pos=0,started=false;
    for(let n=walker.nextNode();n;n=walker.nextNode()){
      const next=pos+n.length;
      if(!started && start<next) {
        range.setStart(n,start-pos);started=true;
      }
      if(started && end<=next) {
        range.setEnd(n,end-pos);
        const common=range.commonAncestorContainer;
        while(range.startContainer!==common && !range.startOffset)range.setStartBefore(range.startContainer);
        while(range.endContainer!==common && range.endOffset===(range.endContainer.length ?? range.endContainer.childNodes.length))
          range.setEndAfter(range.endContainer);
        for(let host=common.nodeType===1 ? common : common.parentElement;host && host!==root;host=host.parentElement){
          if(host.textContent.length!==end-start)break;
          if(host.cloneNode(false).isEqualNode(style.cloneNode(false)))return true;
        }
        try{range.surroundContents(style.cloneNode(false));return true;}
        catch{return false;}
      }
      pos=next;
    }
    return false;
  }
  function shell(source,edited,target) {
    const result=edited.cloneNode(false);
    for(const attr of Array.from(result.attributes)){
      if(identity.test(attr.name) || attr.name==="class" || attr.name==="style" ||
          source.getAttribute(attr.name)===attr.value)result.removeAttributeNode(attr);
    }
    for(const a of target.attributes)if(!result.hasAttributeNS(a.namespaceURI,a.localName))
      result.setAttributeNS(a.namespaceURI,a.name,a.value);
    for(const cls of edited.classList)if(!source.classList.contains(cls))result.classList.add(cls);
    for(const cls of source.classList)if(!edited.classList.contains(cls))result.classList.remove(cls);
    if(!source.hasAttribute("style") && !target.hasAttribute("style") && edited.hasAttribute("style")){
      result.setAttribute("style",edited.getAttribute("style"));
    }else if(edited.hasAttribute("style") || source.hasAttribute("style")) {
      for(const property of new Set([...source.style,...edited.style])) {
        const value=edited.style.getPropertyValue(property),priority=edited.style.getPropertyPriority(property);
        if(source.style.getPropertyValue(property)!==value || source.style.getPropertyPriority(property)!==priority)
          result.style.setProperty(property,value,priority);
      }
    }
    result.append(...Array.from(target.childNodes,n=>n.cloneNode(true)));
    return result;
  }
  function match(source,edited,target) {
    if(!source || !edited?.childElementCount || !target ||
        compact(source.textContent)!==compact(edited.textContent))return null;
    const left=fields(source.textContent),right=fields(target.textContent);
    if(!left?.size || !right?.size || ![...right.keys()].some(k=>left.has(k)))return null;
    const recipe=plan(source,edited,left);
    return recipe && {right,recipe};
  }
  function hasStyle(actual,wanted) {
    if(actual.localName!==wanted.localName)return false;
    for(const cls of wanted.classList)
      if(cls!=="sns-action-last" && !actual.classList.contains(cls))return false;
    for(const key of wanted.style || [])
      if(actual.style.getPropertyValue(key)!==wanted.style.getPropertyValue(key) ||
          actual.style.getPropertyPriority(key)!==wanted.style.getPropertyPriority(key))return false;
    return true;
  }
  // The correct number of tags is not sufficient. A style on "votes" must
  // cover that value, with its unit, even when the user moved it before views.
  function audit(mapping,target,result) {
    const ranges=spans(result),text=target.textContent,flat=compact(text);
    for(const field of mapping.right.values()) {
      const steps=mapping.recipe.items.get(field.key);
      if(!steps)continue; // A new sibling has no prescribed decoration.
      for(const {cuts:[a,b],node} of steps) {
        const from=compact(text.slice(0,field[a])).length,to=compact(text.slice(0,field[b])).length;
        let found=false;
        for(const [el,span] of ranges){
          // Action bars may keep the following slash or middle dot inside
          // their span. The entire value, including its unit, must still fit.
          if(span.from!==from || span.to<to || !hasStyle(el,node))continue;
          if(span.to===to || a==="start" && b==="end" && /^[·•|｜/／,，]+$/u.test(flat.slice(to,span.to))){
            found=true;break;
          }
        }
        if(!found)return "‘"+text.slice(field.start,field.labelEnd)+"’ 항목의 서식이 예시와 다른 위치에 있거나 빠졌어요.";
      }
    }
    return "";
  }
  function auditRoleFields(source,edited,target,result) {
    if(!target || !result || compact(result.textContent)!==compact(target.textContent))return "";
    const mapping=match(source,edited,target);
    return mapping ? audit(mapping,target,result) : "";
  }
  function roleFields(source,edited,target) {
    const mapping=match(source,edited,target);
    if(!mapping)return null;
    const {right,recipe}=mapping;
    const result=shell(source,edited,target);
    // Apply outer wrappers first. Later inline cuts then land within them.
    for(const field of right.values()) {
      const steps=recipe.items.get(field.key) || recipe.common;
      for(const {cuts:[a,b],node} of steps){
        if(!wrap(result,field[a],field[b],node))return null;
      }
    }
    for(const style of recipe.whole.reverse()){
      if(result.childElementCount===1 && result.firstElementChild.textContent===result.textContent &&
         result.firstElementChild.cloneNode(false).isEqualNode(style.cloneNode(false)))continue;
      const box=style.cloneNode(false);
      box.append(...Array.from(result.childNodes));result.append(box);
    }
    return result.textContent===target.textContent && !audit(mapping,target,result) ? result:null;
  }
  function fieldNames(text){
    const keyed=fields(text);
    return keyed ? Array.from(keyed.keys()) : [];
  }
  Object.assign(window.BookieEffects,{roleFields,auditRoleFields,fieldNames});
})();
