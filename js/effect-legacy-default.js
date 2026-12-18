// The original detectors know the actual speaker and board role of each row.
// Reuse those decisions for personalized templates without reclassifying prose.
(() => {
  "use strict";
  const groupFor={board:"게시판",chat:"카톡",system:"시스템·상태창"};
  const boardRoles={
    category:["게시판명",".bb-n"],title:["글 제목",".bb-t"],author:["작성자",".bb-a"],
    body:["글 본문",".bb-c"],count:["댓글 수",".bb-count"],comment:["댓글 한 개",".bb-m"],reply:["댓글 한 개",".bb-m"]
  };
  const field=(selector,start,end=start)=>({selector,start,end});
  const variant=(group,label)=>window.BookieEffectCatalog.groups[group]?.find(entry=>entry.label===label);
  const marked="data-effect-row";

  function boardUnits(rows,c) {
    const units=[];
    for(let i=c.start;i<=c.end;i++) {
      const role=c.roles?.[i], pair=boardRoles[role];
      const previous=units.at(-1);
      if (!rows[i].blank && previous?.role==="body" && role==="body") {
        previous.end=i;previous.fields[0].end=i;continue;
      }
      units.push(!rows[i].blank && pair ? {start:i,end:i,role,label:pair[0],fields:[field(pair[1],i)]} : {start:i,end:i});
    }
    return units;
  }
  function chatUnits(rows,c,stored) {
    const units=[],left="상대 말풍선 · 이름과 시간",right="내 말풍선 · 시간",named="이름과 말풍선";
    for(let i=c.start;i<=c.end;i++) {
      const start=i;
      let speaker=c.speakers?.[i];
      if (speaker?.nameOnly && i<c.end && c.speakers?.[i+1]?.direction) speaker=c.speakers[++i];
      if (!speaker?.direction || speaker.header || rows[i].blank) {units.push({start,end:i});continue;}
      const prefix=speaker.name && rows[i].text.slice(0,speaker.bodyStart||0).includes(speaker.name) ? speaker.bodyStart : 0;
      const hasName=start<i || prefix>0;
      const incoming=speaker.direction==="left";
      const label=incoming ? hasName && stored(named,start,i) ? named : left : right;
      const fields=[];
      if (incoming && start<i) fields.push(field(".name",start));
      else if (incoming && prefix>0 && prefix<rows[i].text.length) fields.push({...field(".name",i),to:prefix});
      const bubble=field(".kbubble",fields.length ? i : start,i);
      if (fields[0]?.to) bubble.from=prefix;
      fields.push(bubble);
      units.push({start,end:i,label,fields});
    }
    return units;
  }
  function commentRuns(units) {
    const result=[];
    for(const unit of units) {
      if (!["count","comment","reply"].includes(unit.role)) {result.push(unit);continue;}
      let run=result.at(-1);
      if (!run?.parts) {run={start:unit.start,label:"댓글 묶음",parts:[]};result.push(run);}
      run.parts.push(unit);run.end=unit.end;
    }
    return result;
  }
  function partialRows(rows,c) {
    if (c.from==null && c.to==null) return rows;
    const result=rows.slice(), effects=window.BookieEffects;
    for (const i of new Set([c.start,c.end])) {
      const row=rows[i], el=effects.fragment(row.html).firstElementChild;
      const slice=effects.sliceParagraph(el,i===c.start ? c.from ?? 0 : 0,i===c.end ? c.to ?? row.text.length : row.text.length);
      result[i]={...row,text:slice.textContent,blank:!slice.textContent.trim(),html:effects.serializeFragment(slice)};
    }
    return result;
  }

  window.BookieLegacyDefault=function(rows,c,store,materialize,appendPart) {
    const group=groupFor[c.type];
    if (!store || !group || c.manual || c.reviewed || c.html!=null || c.customHtml!=null) return c;
    const entries=window.BookieEffectCatalog.groups[group];
    if (!entries.some(e=>store.get(e)!=null || store.hasAutomatic?.(e))) return c;
    const effects=window.BookieEffects;
    let input;
    try {input=partialRows(rows,c);} catch {return c;}
    const chosen=(label,start=c.start,end=c.end)=>effects.automaticEntry(store,variant(group,label),input,start,end);
    const stored=(label,start,end)=>!!label && store.get(chosen(label,start,end))!=null;
    let units,whole;
    if (c.type==="board") {
      units=boardUnits(rows,c);
      const roles=new Set(units.map(u=>u.role));
      whole=roles.has("title") || roles.has("body") || roles.has("author") || roles.has("category") ?
        "게시글 전체 · 작성자 "+(roles.has("author") ? "포함" : "없음") : "댓글 묶음";
      if (whole!=="댓글 묶음" && !stored(whole) && stored("댓글 묶음")) units=commentRuns(units);
    } else if (c.type==="chat") {
      whole="대화 전체";units=chatUnits(rows,c,stored);
    } else {
      const label=stored("한 줄 시스템 메시지") ? "한 줄 시스템 메시지" : "상태 알림";
      units=[{start:c.start,end:c.end,label}];
    }
    const entire=stored(whole);
    if (!entire && !units.some(unit=>stored(unit.label,unit.start,unit.end))) return c;

    try {
      const out=effects.fragment("");
      const parsed=record=>{
        const root=effects.fragment(record.html), nodes=[...root.querySelectorAll("*")];
        for(const [idx,row] of record.autoRows) nodes[idx].setAttribute(marked,row);
        return root;
      };
      for(const unit of units) {
        let root;
        if (unit.label && (entire || stored(unit.label,unit.start,unit.end))) {
          const record=materialize(input,{...unit,group,legacy:true},entire ? null : store);
          if (!record) throw Error(unit.label+"의 원문을 예문 칸에 연결할 수 없어요.");
          root=parsed(record);
        } else {
          root=effects.fragment(effects.rowLayout(input,{...c,start:unit.start,end:unit.end,from:undefined,to:undefined,preserveText:true}));
          // For a whole conversation the catalog encloses .kchat in its EPUB
          // scope. Put unstyled profile/blank rows into that same scope.
          if (entire && c.type==="chat") {
            const scope=effects.fragment(window.BookieEffectCatalog.exampleMarkup(variant(group,whole)));
            let node=root.firstElementChild;
            for(let p=scope.querySelector(".kchat").parentElement;p!==scope;p=p.parentElement) {
              const outer=p.cloneNode(false);outer.append(node);node=outer;
            }
            root.replaceChildren(node);
          }
        }
        for (const el of [...root.children]) appendPart(out,el);
      }
      const write=root=>[...root.children].map(effects.serializeFragment).join("");
      const result=entire ? effects.fragment(window.BookieEffectPresets.applyDefault(chosen(whole),write(out),store)) : out;
      const original=input.slice(c.start,c.end+1).map(r=>r.text).join("");
      if (result.textContent!==original) throw Error("원문의 내용이나 순서를 유지할 수 없어요.");
      const autoRows=[],covered=new Set();
      [...result.querySelectorAll("*")].forEach((el,idx)=>{
        if (!el.hasAttribute(marked)) return;
        const row=Number(el.getAttribute(marked));
        if (!Number.isInteger(row) || row<c.start || row>c.end) throw Error("원문 문단 위치를 확인해 주세요.");
        autoRows.push([idx,row]);covered.add(row);el.removeAttribute(marked);
      });
      if (covered.size!==c.end-c.start+1) throw Error("원문 문단 위치를 확인해 주세요.");
      const label=entire ? chosen(whole).label : whole || chosen(units[0].label).label;
      const next={...c,type:"original",autoGroup:group,preset:{group,label,manual:false},preserveText:true,html:write(result),autoRows};
      effects.markup(rows,next);
      return next;
    } catch(e) {
      return {...c,selected:false,reason:"저장한 기본 서식과 원문의 구성을 확인해 주세요. "+e.message};
    }
  };
})();
