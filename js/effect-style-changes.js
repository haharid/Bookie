// Reapply an edit to an existing effect. The plan contains formatting only.
// In particular, text, links, IDs and images always come from the candidate.
(() => {
  "use strict";
  const effects=window.BookieEffects;
  const labels={"bb-t":"제목","bb-a":"작성자","bb-c":"본문","bb-list":"댓글 목록","bb-m":"댓글",
    "sns-actions":"통계","sns-action":"통계 항목","sns-content":"게시물 본문","sns-thread-item":"답글",
    "sns-name":"계정명",kleft:"왼쪽 말풍선",kright:"오른쪽 말풍선",p:"문단"};
  const builtin=/^(?:bb|bb-(?:[acmnt]|list|count)|snsbox|sns-(?:action|actions|avatar|comment(?:-count|-heart)?|comments|content|follow|head|media(?:-placeholder)?|meta|more|name|sub|tag|thread(?:-handle|-item|-name)?|time|user|verified)|rdx-d[ft]|chat-(?:box|me|you|system)|bubble|name1?|k(?:chat|left|right|r?bubble1?|reply(?:-answer|-name|-text)?|system|top-notice)|w(?:y|t|play|cc|count)|news-(?:title|comment-text))$/;
  const wrappers=/^(?:div|section|article|aside|blockquote|header|footer|span|em|i|b|u|strong|mark|small|s|sub|sup)$/;
  const coreAttrs=el=>Array.from(el.attributes).filter(a=>!/^(?:class|style|xmlns(?::epub)?)$/.test(a.name))
    .map(a=>JSON.stringify([a.name,a.value])).sort().join("\n");
  const onlyChild=el=>el.childElementCount===1 && !Array.from(el.childNodes).some(n=>n.nodeType!==1 && n.textContent.trim());
  const shell=el=>[el.localName,el.getAttribute("class"),el.getAttribute("style")];
  const canWrap=el=>wrappers.test(el.localName) && !coreAttrs(el);
  const ambiguous=()=>{throw Error("바꾼 서식과 같은 위치를 찾지 못했어요.");};
  const compact=el=>el.textContent.replace(/\s+/g,"");
  const marker=el=>el.querySelector("p,div,section,article,li")?0:
    /^(?:[⤷└↳⌞➥]\s*)+/u.exec(el.textContent.trim())?.[0].replace(/\s/g,"").length || 0;

  // Sibling fields share a role only at the same level. A nested post's
  // statistics can never satisfy a request for its parent's statistics.
  function role(el) {
    const tag=el.localName;
    const name=Array.from(el.classList).find(c=>builtin.test(c));
    let detail="";
    if(name==="snsbox")detail=["sns-x","sns-ig","sns-mini","sns-full"].filter(c=>el.classList.contains(c)).join(".");
    if(name==="sns-action")detail=compact(el).replace(/[+-]?\d[\d.,]*(?:천만|천|만|억|[kKmMbB])?/gu,"").replace(/[:：]/gu,"");
    if(tag==="p" && (!name || name==="bb-c") && (/^[(\[（【].*\.(?:jpe?g|png|gif|webp|mp4|mov)[)\]）】]$/iu.test(compact(el)) ||
        /^\[(?:사진|영상(?:재생)?|이미지|첨부(?:파일)?)\]$/u.test(compact(el))))detail="attachment";
    if(!name && tag==="p" && !compact(el) && !el.querySelector("img"))detail="blank";
    return {tag,name,detail,classes:name?[]:Array.from(el.classList).sort()};
  }
  function matches(model,actual) {
    if(model.tag!==actual.tag || model.name!==actual.name || model.detail!==actual.detail)return false;
    return model.classes.length ? model.classes.every(cls=>actual.classes.includes(cls)) : actual.classes.length===0;
  }
  function changes(before,after) {
    const add=Array.from(after.classList).filter(c=>!before.classList.contains(c));
    const remove=Array.from(before.classList).filter(c=>!after.classList.contains(c));
    const css=[];
    if(before.getAttribute("style")!==after.getAttribute("style")) {
      const a=before.style,b=after.style;
      for(const key of new Set([...a,...b])) {
        const value=b.getPropertyValue(key),priority=b.getPropertyPriority(key);
        if(value!==a.getPropertyValue(key) || priority!==a.getPropertyPriority(key))css.push([key,value,priority]);
      }
      if(!css.length && (!a.length || a.cssText!==b.cssText))ambiguous();
    }
    return {add,remove,css};
  }
  function sameEdits(edits) {
    const first=JSON.stringify(edits[0]);
    return edits.every(edit=>JSON.stringify(edit)===first);
  }
  function fieldsFor(before,edited) {
    const groups=new Map(),fields=[];
    Array.from(before.children).forEach((node,i)=>{
      const model=role(node),key=JSON.stringify(model);
      if(!groups.has(key))groups.set(key,{model,nodes:[],edits:[]});
      const group=groups.get(key);
      group.nodes.push(node);
      group.edits.push(plan(node,edited.children[i]));
    });
    function record(model,edits,depth) {
      if(!edits.some(Boolean))return;
      const repeat=sameEdits(edits);
      fields.push({model,depth,repeat,edits:repeat?[edits[0]]:edits});
    }
    for(const {model,nodes,edits} of groups.values()) {
      if(!edits.some(Boolean))continue;
      // A single class can represent both a comment and its replies. Infer a
      // depth-specific edit when only the replies (or only the parents) changed.
      const depths=nodes.map(marker),unique=new Set(depths);
      if(unique.size>1 && !sameEdits(edits)) {
        for(const d of unique)record(model,edits.filter((_,i)=>depths[i]===d),d);
      } else record(model,edits,unique.size===1 && depths[0] ? depths[0] : null);
    }
    return fields;
  }
  function plan(before,edited,root=false) {
    if(before.isEqualNode(edited))return null;
    if(compact(before)!==compact(edited))ambiguous();
    const chain=[edited],inside=[];
    if(!root)while(onlyChild(chain.at(-1)) && canWrap(chain.at(-1)))chain.push(chain.at(-1).firstElementChild);
    const compatible=el=>before.localName===el.localName && coreAttrs(before)===coreAttrs(el);
    const prior=role(before);
    const after=chain.find(el=>compatible(el) && matches(prior,role(el))) || chain.find(compatible);
    if(!after)ambiguous();
    const outside=chain.slice(0,chain.indexOf(after)).map(shell);
    const patch=changes(before,after);
    let content=after;
    while(before.childElementCount!==content.childElementCount && onlyChild(content) && canWrap(content.firstElementChild)) {
      content=content.firstElementChild;
      inside.push(shell(content));
    }
    if(before.childElementCount!==content.childElementCount)ambiguous();
    const fields=fieldsFor(before,content);
    if(!fields.length && !outside.length && !inside.length && !patch.add.length && !patch.remove.length && !patch.css.length)return null;
    return {...patch,outside,inside,fields,after:role(after)};
  }
  // Recognize an earlier pass without using any marker in the EPUB itself.
  function peel(node,stack) {
    for(const [tag,cls,style] of stack) {
      if(node.localName!==tag || node.getAttribute("class")!==cls || node.getAttribute("style")!==style ||
         !onlyChild(node) || coreAttrs(node))return null;
      node=node.firstElementChild;
    }
    return node;
  }
  function wrap(node,stack,inside) {
    for(const [tag,cls,style] of stack) {
      const box=node.ownerDocument.createElementNS(node.namespaceURI,tag);
      if(cls!==null)box.setAttribute("class",cls);
      if(style!==null)box.setAttribute("style",style);
      if(inside)box.append(...Array.from(node.childNodes));
      else node.replaceWith(box);
      if(inside)node.append(box);
      else box.append(node);
      if(inside)node=box;
    }
  }
  function apply(node,edit) {
    if(!edit)return;
    let content=node,wrapped=true;
    for(const spec of edit.inside) {
      if(!onlyChild(content) || coreAttrs(content.firstElementChild) ||
          JSON.stringify(shell(content.firstElementChild))!==JSON.stringify(spec)) {
        content=node;wrapped=false;break;
      }
      content=content.firstElementChild;
    }
    // Resolve against a snapshot. Editing the first group may add classes
    // used in another group or insert a new parent.
    const tasks=[],seen=new Set();
    for(const {model,depth,repeat,edits} of edit.fields) {
      const targets=[];
      for(const child of content.children) {
        if(depth!=null && marker(child)!==depth)continue;
        const change=edits[repeat?0:targets.length];
        const peeled=change?.outside.length && peel(child,change.outside);
        const field=peeled || child,actual=role(field);
        if(!matches(model,actual)) {
          // Renaming a class can make a previously styled field match only
          // the destination role. Never use that role to change a new field.
          if(!change || !matches(change.after,actual) || change.outside.length && !peeled)continue;
          const probe=field.cloneNode(true);
          apply(probe,change);
          if(!probe.isEqualNode(field))continue;
        }
        if(seen.has(child))ambiguous();
        seen.add(child);
        targets.push({field,change,peeled});
      }
      const label=labels[model.name] || labels[model.tag] || "항목";
      if(!targets.length)throw Error("같은 위치에 ‘"+label+"’ 항목이 없어요.");
      if(!repeat && edits.length!==targets.length)throw Error("‘"+label+"’ 중 일부만 바뀌었는데 개수가 달라요.");
      tasks.push(...targets);
    }
    for(const {field,change,peeled} of tasks) {
      if(!change)continue;
      apply(field,change);
      if(!peeled)wrap(field,change.outside,false);
    }
    if(edit.remove.length) {
      node.classList.remove(...edit.remove);
      if(!node.classList.length)node.removeAttribute("class");
    }
    if(edit.add.length)node.classList.add(...edit.add);
    for(const [key,value,priority] of edit.css)node.style.setProperty(key,value,priority);
    if(edit.css.length && !node.style.length)node.removeAttribute("style");
    if(!wrapped)wrap(node,edit.inside,true);
  }
  effects.styleChanges=function(beforeHtml,editedHtml) {
    if(!beforeHtml || !editedHtml || beforeHtml===editedHtml)return null;
    let edit;
    try {
      const before=effects.fragment(beforeHtml),after=effects.fragment(editedHtml);
      if(!before.childElementCount)return null;
      effects.checkCustom(before);effects.checkCustom(after);
      edit=plan(before,after,true);
    } catch {return null;}
    if(!edit)return null;
    return targetHtml=>{
      try {
        const root=effects.fragment(targetHtml);
        const text=root.textContent;
        apply(root,edit);
        effects.checkCustom(root);
        if(text!==root.textContent)ambiguous();
        const html=Array.from(root.childNodes,node=>effects.serializeFragment(node)).join("");
        return {html};
      } catch(error) {return {issue:error.message};}
    };
  };
})();
