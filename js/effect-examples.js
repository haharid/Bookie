/* Compare examples against the manuscript; compare the result against the user's edit. */
(() => {
  "use strict";
  const engine=window.BookieEffects;
  const compact=s=>s.replace(/\s/gu,"");
  function containsInOrder(output,expected) {
    let at=0;
    for(const ch of expected){
      const index=output.indexOf(ch,at);
      if(index<0)return false;
      at=index+ch.length;
    }
    return true;
  }
  const raw=(rows,span)=>engine.markup(rows,{...span,type:"original",html:null,customHtml:null});
  function parse(html) {
    try {return engine.fragment(html);} catch {return null;} // In-progress opening and closing fragments are supported.
  }
  function parts(rows,c) {
    return rows.slice(c.start,c.end+1).map((row,k)=>compact(row.text.slice(k===0?c.from:undefined,k+c.start===c.end?c.to:undefined)));
  }
  function labels(rows,c) {
    const fallback=engine.manualRoles(rows,c);
    return rows.slice(c.start,c.end+1).map((row,n)=>{
      const s=row.text.trim();
      if(!s)return "";
      if(/^[⤷└↳⌞]+/u.test(s))return "reply";
      if(/^(?:–|―|[-•])\s*/u.test(s))return "comment";
      if(/^\S.{0,65}@[A-Za-z0-9_.]+$/u.test(s))return "account";
      if(/^(?:[\[(（【].*?|\S+)\.(?:mp4|gif|jpg|png|jpeg|webp|mp3)[\])）】]?$/iu.test(s) ||
          /^\[(?:사진|영상(?:재생)?|이미지|첨부(?:파일)?)\]$/u.test(s))return "media";
      if(/[\d:：|｜]/u.test(s)){
        const fields=engine.fieldNames?.(s);
        if(fields?.length>1)return "counters";
        if(fields?.length===1)return "label/"+fields[0];
      }
      const key=s.match(/^[\[(【]?\s*([\p{L} ]{1,16})\s*[:：|｜]/u);
      return key ? "label/"+compact(key[1]) : fallback[n+c.start];
    });
  }
  // Repetition is one role. A 4-comment and an 8-comment post therefore
  // remain close even with an optional writer, attachment or count.
  function shape(series){
    return series.filter(Boolean).filter((v,n,a)=>v!==a[n-1]);
  }
  function distance(a,b){
    const x=shape(a),y=shape(b);
    if(x.join("\t")===y.join("\t"))return 0;
    const cost=Array.from({length:y.length+1},(_,i)=>i);
    for(const [i,v] of x.entries()){
      let last=cost[0];cost[0]=i+1;
      for(let j=1;j<=y.length;j++){
        const old=cost[j];
        cost[j]=Math.min(1+cost[j-1],1+old,last+Number(v!==y[j-1]));
        last=old;
      }
    }
    return cost[y.length];
  }
  function fields(root,values,nodes,includeContainers=false) {
    const map=new Map();
    let offset=0;
    const at=new Map();
    values.forEach((s,i)=>{if(s)at.set(offset,i);offset+=s.length;});
    let pos=0;
    function collect(node,features) {
      if(!["p","div","span"].includes(node.localName))features.add("<"+node.localName+">");
      for(const cls of node.classList)features.add("."+cls);
      for(const name of node.style || [])features.add(name+"="+node.style.getPropertyValue(name));
    }
    function visit(node) {
      if(node.nodeType===3 || node.nodeType===4){pos+=compact(node.data).length;return;}
      const first=pos;
      for(const child of node.childNodes)visit(child);
      const i=at.get(first);
      if(i==null || pos-first!==values[i].length || node===root || node.nodeType!==1)return;
      if(nodes && (!nodes[i] || !node.firstElementChild?.matches("p,div,section,article,blockquote,li")))nodes[i]=node;
      if(!map.has(i))map.set(i,new Set());
      collect(node,map.get(i));
    }
    visit(root);
    // A container enclosing one example row can enclose many target rows.
    // Only ancestors of this actual row count, never a sibling or an inner card.
    if(includeContainers)for(const [i,tokens] of map){
      for(let el=nodes[i]?.parentElement;el && el!==root;el=el.parentElement){
        collect(el,tokens);
        if(el.matches(".snsbox,.bb,.kchat,.chat-box"))break;
      }
    }
    return map;
  }
  function common(byRole,key,tokens){
    if(!byRole.has(key))byRole.set(key,new Set(tokens));
    else for(const v of byRole.get(key))if(!tokens?.has(v))byRole.get(key).delete(v);
  }
  function wrappers(root){
    const result=[];
    let el=root;
    while(el.childElementCount===1 && !Array.from(el.childNodes).some(n=>n.nodeType===3&&n.data.trim())){
      el=el.firstElementChild;
      if(el.childElementCount && (el.classList.length || el.hasAttribute("style") || !["p","div","span"].includes(el.localName)))result.push(el);
    }
    return result;
  }
  function preserves(el,model){
    return el.localName===model.localName && [...model.classList].every(cls=>el.classList.contains(cls)) &&
      Array.from(model.style || []).every(key=>el.style.getPropertyValue(key)===model.style.getPropertyValue(key));
  }
  // Check the final HTML, after preserving any previously formatted inner spans.
  // Only require a decoration shared by every occurrence of a role. Optional
  // fields never impose a minimum row count on another post.
  function exampleModel(rows,example,before) {
    const code=example.html ?? example.customHtml ?? engine.markup(rows,example);
    const source=parse(code),original=parse(raw(rows,example)),values=parts(rows,example);
    const literal=source && compact(source.textContent)===values.join("");
    const added=source && !literal && values.join("") && containsInOrder(compact(source.textContent),values.join(""));
    const outer=source && values.filter(Boolean).length>1 ? wrappers(source) : [];
    const roles=labels(rows,example),style=before && engine.styleChanges?.(before,code);
    const required=new Map(),srcNodes=[],editedNodes=[];
    if(literal && original) {
      const originalFields=fields(original,values,srcNodes),styled=fields(source,values,editedNodes);
      for(const [i,tokens] of styled)required.set(i,new Set([...tokens].filter(t=>!originalFields.get(i)?.has(t))));
    }
    function score(items,c) {
      const other=labels(items,c);
      const size=Math.abs(roles.length-other.length);
      return 10*distance(roles,other)+Math.min(4,size/Math.max(1,roles.length));
    }
    function audit(items,c,html,composed=false) {
      if(!html)return "서식이 비어 있어요.";
      const output=parse(html);
      if(!source)return ""; // Deliberately unfinished code is checked at export.
      if(!output)return "예시의 태그가 완성된 결과에 모두 연결되지 않았어요.";
      try{engine.markup(items,{...c,html});}catch(error){return error.message;}
      if(outer.length && !composed){
        const boxes=wrappers(output);
        let index=0;
        for(const expected of outer){
          while(index<boxes.length && !preserves(boxes[index],expected))index++;
          if(index===boxes.length)return "예시에서 지정한 바깥 서식이 빠졌어요.";
          index++;
        }
      }
      if(!literal && !added)return ""; // Respect intentional deletions and moved labels.
      const target=parts(items,c);
      if(added && containsInOrder(compact(output.textContent),target.join("")))return "";
      if(compact(output.textContent)!==target.join("")){
        if(composed)return ""; // Nested edits may intentionally remove names or times.
        return "후보의 원문이 빠지거나 순서가 달라졌어요.";
      }
      if(!required.size || composed)return "";
      const resultNodes=[],wanted=new Map(),actual=fields(output,target,resultNodes,true);
      const matching=new Map(),seen=new Map();
      const left=c.sourceRoles,right=c.targetRoles;
      const role=(list,start,n,fallback)=>list?.[start+n] || fallback[n];
      const other=labels(items,c);
      values.forEach((value,i)=>{
        if(!value)return;
        const key=role(left,example.start,i,roles);
        common(wanted,key,required.get(i));
        if(!matching.has(key))matching.set(key,[]);
        matching.get(key).push(i);
      });
      for(let i=0;i<target.length;i++){
        if(!target[i])continue;
        let key=role(right,c.start,i,other);
        if(!wanted.has(key) && !right && wanted.has("counters") && key.startsWith("label/"))key="counters";
        const need=wanted.get(key);
        if(!need)continue;
        for(const token of need)if(!actual.get(i)?.has(token))return (c.start+i+1)+"문단에 "+token+" 서식이 빠졌어요.";
        const group=matching.get(key),n=seen.get(key)||0;
        seen.set(key,n+1);
        const j=group[Math.min(n,group.length-1)];
        if(engine.auditRoleFields && srcNodes[j] && editedNodes[j]?.childElementCount && resultNodes[i] && /[\d:：｜|]/u.test(target[i])){
          const dest=engine.fragment(items[c.start+i].html).firstElementChild;
          const issue=engine.auditRoleFields(srcNodes[j],editedNodes[j],dest,resultNodes[i]);
          if(issue)return issue;
        }
      }
      return "";
    }
    return {rows,example,code,score,audit,style};
  }

  // Prefer validated alternatives. An explicitly authored example always owns
  // its span. Resolving overlaps here keeps preview and commit on the same list.
  function mergeExamples(hits,overlaps) {
    const priority=h=>h.anchor ? -1 : h.blocked ? 3 : h.unmapped ? 2 : 0;
    const sorted=hits.slice().sort((a,b)=>priority(a)-priority(b)||a.distance-b.distance||a.exampleIndex-b.exampleIndex||a.c.start-b.c.start);
    const result=[],used=new Map(),owners=new Map();
    const variant=h=>({html:h.c.html,baseHtml:h.baseHtml,number:h.exampleNumber});
    for(const hit of sorted){
      const c=hit.c;
      let clash=false;
      for(let n=c.start;n<=c.end;n++)if(used.get(n)?.some(o=>overlaps(o,c))){clash=true;break;}
      if(clash){
        const other=used.get(c.start)?.find(x=>x.start===c.start && x.end===c.end && x.from===c.from && x.to===c.to);
        if(other && other.html!==c.html && !hit.anchor && !hit.unmapped && !hit.blocked){
          const best=owners.get(other);
          if(best && !best.anchor && !best.unmapped && !best.blocked && best.c.type===c.type &&
             best.c.pairExample===c.pairExample && !!best.c.fromAutomatic===!!c.fromAutomatic && best.c.html && c.html){
            best.variants ||= [variant(best)];
            if(!best.variants.some(v=>v.html===c.html))best.variants.push(variant(hit));
            if(best.distance===hit.distance){
              best.checked=false;best.review=true;
              best.layoutLabel="여러 예시가 비슷하게 맞아요. 결과를 확인해 주세요.";
            }
          }
        }
        continue;
      }
      result.push(hit);owners.set(c,hit);
      for(let n=c.start;n<=c.end;n++){
        if(!used.has(n))used.set(n,[]);
        used.get(n).push(c);
      }
    }
    return result.sort((a,b)=>a.c.start-b.c.start||(a.c.from||0)-(b.c.from||0));
  }
  Object.assign(engine,{exampleModel,mergeExamples});
})();

