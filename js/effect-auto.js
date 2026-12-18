/* Detect on the unstyled chapter. Only selected, non-overlapping source ranges
   become effects. Each rendered field keeps a map back to its manuscript rows. */
(() => {
  "use strict";
  const engine=window.BookieEffects;
  const ns="http://www.w3.org/1999/xhtml", epub="http://www.idpf.org/2007/ops";
  const marker="data-bookie-source-row";
  const legacy={"카톡":"chat","게시판":"board","시스템·상태창":"system"};
  const legacyGroups=Object.fromEntries(Object.entries(legacy).map(([group,type])=>[type,group]));
  const box={group:"일반 박스",label:"기본 박스",markup:'<div class="box1">내용</div>',styles:["epub.css"]};
  const xml=engine.serializeFragment;
  const fragment=html=>new DOMParser().parseFromString('<root xmlns="'+ns+'" xmlns:epub="'+epub+'">'+html+"</root>","application/xml").documentElement;
  const autoKey=c=>legacy[c.autoGroup] || c.autoGroup || c.type;
  function autoLabels() {
    const labels={chat:"카톡",system:"시스템·상태창",board:"게시판"};
    for (const group of Object.keys(window.BookieEffectCatalog.groups)) labels[legacy[group]||group]=group;
    labels[box.group]=box.group;
    return labels;
  }
  function entryFor(group,label) {
    return group===box.group && label===box.label ? box : window.BookieEffectCatalog.groups[group]?.find(e=>e.label===label);
  }
  function automaticEntry(store,entry,rows,start,end) {
    if (!entry || !store?.hasAutomatic?.(entry)) return entry;
    const lines=rows.slice(start,end+1).map(row=>row.text);
    // A separate marker just before a detected block is context. Its original
    // paragraph remains at its original position in the chapter.
    const preceding=rows[start-1];
    if (preceding && !preceding.protected && store.prefixVariants().some(v=>
      v.group===entry.group && v.baseLabel===entry.label && v.prefix===preceding.text.trim()) &&
        engine.sameRegion(rows,start-1,start)) lines.unshift(preceding.text);
    return store.choose(entry,lines);
  }

  // A unique marker can also identify a small passage with no built-in
  // platform cues. Keep established screen boundaries whenever they exist.
  function markedPassages(rows,prefixes,blocked) {
    const passages=[];
    for (let i=0;i<rows.length;i++) {
      if (rows[i].protected || rows[i].blank || blocked.has(i)) continue;
      const text=rows[i].text.trimStart();
      const matches=prefixes.filter(entry=>text.startsWith(entry.prefix));
      if (!matches.length) continue;
      const longest=Math.max(...matches.map(entry=>entry.prefix.length));
      const best=matches.filter(entry=>entry.prefix.length===longest);
      if (best.length!==1) continue;
      const entry=best[0];
      let end=i;
      if (text.trimEnd()===entry.prefix) {
        const next=rows[i+1];
        if (!next || next.protected || next.blank || blocked.has(i+1) || !engine.sameRegion(rows,i,i+1) ||
            prefixes.some(other=>next.text.trimStart().startsWith(other.prefix))) continue;
        end++;
      }
      passages.push({group:entry.group,label:entry.baseLabel,start:i,end,marked:true,
        reason:"원문의 "+entry.prefix+" 표식이 저장한 ‘"+entry.label+"’ 구성과 일치해요."});
      i=end;
    }
    return passages;
  }

  // Join the media frame and successive comment lists; each individual
  // comment stays separate even when it has exactly the same CSS class.
  const frames=new Set(["wy","wc","news-wrap","news-comments","seojun-wiki","ggs-page","ggs-panel","snsbox","sns-comments","sns-thread","igdm-box","dd","box_bu","kchat"]);
  function appendPart(parent,child,mergeBoard=false) {
    if (child.nodeType===1 && child.classList.contains("wt") && parent.classList.contains("wy") &&
        parent.querySelector(":scope > .wt > .wplay") && child.querySelector(":scope > .wplay")) {
      // Parts of the same video share its screen. Keep later field contents
      // at their original position, even when a part also contains a status.
      child.querySelector(":scope > .wplay").remove();
      for (const nested of [...child.childNodes]) parent.appendChild(nested);
      return;
    }
    const prev=parent.lastElementChild;
    if (prev && child.nodeType===1 && !child.hasAttribute(marker) && !prev.hasAttribute(marker) &&
        child.localName==="div" && prev.localName==="div" &&
        [...child.classList].some(cls=>frames.has(cls) || /^ex\d+$/.test(cls) || mergeBoard && (cls==="bb" || cls==="bb-list")) &&
        child.cloneNode(false).isEqualNode(prev.cloneNode(false))) {
      for (const nested of [...child.childNodes]) appendPart(prev,nested,mergeBoard);
    } else parent.appendChild(child);
  }
  function materialize(rows,proposal,store) {
    const {group,label,start,end}=proposal, entry=proposal.chosenEntry || automaticEntry(store,entryFor(group,label),rows,start,end);
    if (!entry) return null;
    const raw=fragment(rows.slice(start,end+1).map(r=>r.html).join(""));
    const source=[...raw.children];
    if (source.length!==end-start+1) return null;
    source.forEach((el,i)=>el.setAttribute(marker,start+i));
    const out=fragment("");
    // A saved whole-screen layout works on the assembled fields. Otherwise
    // each recognized component can independently use its saved layout.
    const whole=!!proposal.parts && store?.get(entry)!=null;
    const partStore=whole ? null : store;
    let cursor=start;
    function originalBlanks(to) {
      while (cursor<to) {
        if (!rows[cursor].blank) return false;
        out.appendChild(source[cursor++-start].cloneNode(true));
      }
      return true;
    }
    for (const part of proposal.parts || [proposal]) {
      if (part.start<cursor || part.end<part.start || part.end>end || !originalBlanks(part.start)) return null;
      const variant=part.chosenEntry || automaticEntry(partStore,entryFor(group,part.label),rows,part.start,part.end);
      if (!variant) return null;
      const input=source.slice(part.start-start,part.end-start+1).map(xml).join("");
      let html;
      if (part.fields?.length) html=window.BookieEffectPresets.buildFields(variant,input,part.fields,part.start,partStore);
      else {
        const built=window.BookieEffectPresets.build(variant,input,partStore);
        if (!built.manual) html=built.html;
      }
      if (!html) return null;
      for (const el of [...fragment(html).children]) appendPart(out,el,group==="게시판" && !!proposal.legacy);
      cursor=part.end+1;
    }
    if (!originalBlanks(end+1)) return null;
    const output=whole ? fragment(window.BookieEffectPresets.applyDefault(entry,[...out.children].map(xml).join(""),store)) : out;
    const manuscriptText=window.BookieEffectCatalog.manuscriptText;
    if (manuscriptText(output)!==manuscriptText(raw)) return null;
    const autoRows=[],covered=new Set();
    [...output.querySelectorAll("*")].forEach((el,i)=>{
      if (!el.hasAttribute(marker)) return;
      const row=Number(el.getAttribute(marker));
      autoRows.push([i,row]); covered.add(row); el.removeAttribute(marker);
    });
    if (covered.size!==source.length) return null;
    const html=[...output.children].map(xml).join("");
    const record={type:"original",start,end,html,autoRows,autoGroup:group,
      selected:proposal.selected!==false,preserveText:true,reason:proposal.reason,
      preset:{group,label:entry.label,manual:false}};
    // Use the same safe-tag and reference checks as manual edits. A detected
    // segment can never erase an original link or make the chapter unsavable.
    engine.markup(rows,record);
    return record;
  }
// Classify the container before interpreting a dash as a comment or a
  // colon as a speaker. Context is evidence only; it stays outside the range.
  const commentLead=/^(?:[-–―—]|⤷|↳|└|ㄴ\s)/u;
  const onlineSpeech=/[ㅋㅎㅠㅜ]{2,}|ㄹㅇ|개추|윗댓|추천\s*박|ㄷㄷ|댓글|대댓글|ㅇㅇ|ㅋㅋ|실화냐/u;
  const fieldLabel=/^[\[【(]?\s*(?:.{0,6}능력치|잠재력|진행도|등급|특성|직업|스킬|속성|대상|종목|효과|조건|직책|계획|월|화|수|목|금|토|일)\s*[:：]/u;
  function refineLegacy(rows,c) {
    const at=i=>rows[i]?.text.trim()||"";
    if(c.type==="chat"){
      if(c.selected===false && rows.slice(c.start,c.end+1).filter(r=>fieldLabel.test(r.text.trim())).length>=2)return null;
      return {...c,preserveText:true};
    }
    if(c.type!=="board" || c.selected!==false || !/마지막 댓글|대시가 댓글|답글만/.test(c.reason))return c;
    let start=c.start;
    while(start<=c.end&&!commentLead.test(at(start)))start++;
    if(start>c.end)return c;
    let intro="";
    for(let k=c.start-1;k>=0&&k>=c.start-4&&!rows[k].protected;k--)intro=at(k)+" "+intro;
    const header=at(c.start),near=intro+" "+(start>c.start?header:"");
    const strong=/게시판|게시글|커뮤니티|댓글(?:들|란|창|이|을|은)|답글|시청자|팬카페/.test(near);
    const explicit=/^(?:제목|게시글|작성자|글쓴이)\s*[:：]|^\[(?:제목|작성자)[:\]]/.test(header);
    if(!explicit && /플래카드|현수막|피켓|노랫소리|가사|로드맵|성장\s*단계|특성\s*목록|방어구|부상|다치기라도|고학년|등록된 플레이어/.test(near) && !strong)return null;
    const entries=rows.slice(start,c.end+1).filter(r=>commentLead.test(r.text.trim()));
    const online=entries.filter(r=>onlineSpeech.test(r.text)).length;
    const replies=entries.some(r=>/^(?:⤷|↳|└|ㄴ\s)/.test(r.text.trim()));
    if(!explicit&&!strong&&!online&&!replies)return null;
    if(!explicit && (strong || online>=2 || online && replies)){
      const roles={};for(let k=start;k<=c.end;k++)if(!rows[k].blank)roles[k]=/^(?:⤷|↳|└|ㄴ\s)/.test(at(k))?"reply":"comment";
      return {...c,start,roles,selected:true,preserveText:true,reason:"앞뒤 서술을 제외하고 이어지는 독자 반응을 찾았어요."};
    }
    return c;
  }
  function postScreens(rows){
    const found=[];
    const partsFor=(roles,start,end)=>Object.entries(roles).filter(([k])=>k>=start&&k<=end).map(([key,role])=>{
      const pos=Number(key),pair=({category:["게시판명",".bb-n"],title:["글 제목",".bb-t"],author:["작성자",".bb-a"],
        count:["댓글 수",".bb-count"],reply:["댓글 한 개",".bb-m"],comment:["댓글 한 개",".bb-m"]})[role]||["글 본문",".bb-c"];
      return {label:pair[0],start:pos,end:pos,fields:[{selector:pair[1],start:pos,end:pos}]};
    });
    function offer(start,end,roles,groupLabel){
      found.push({group:"게시판",label:groupLabel,start,end,legacy:true,parts:partsFor(roles,start,end),priority:104,
        reason:"게시물의 제목·본문 또는 앞 게시물에 달린 댓글의 경계를 찾았어요."});
    }
    // A discussion can alternate unmarked top-level comments and arrow replies.
    // Look for a parent per reply run, stopping at narration and platform boundaries.
    const arrow=t=>/^(?:⤷|↳)\s*\S/u.test(t);
    const parentText=t=>t && t.length<=220 && !/^(?:[“「『\[【]|[-–―]|⤷|↳)/u.test(t) &&
      (onlineSpeech.test(t) || /(?:[?？!~]|(?:네|냐|지|임|함|요|노|듯|아|거야)[.!]?)$/u.test(t));
    const previous=k=>{while(k>=0&&rows[k].blank&&!rows[k].protected)k--;return k;};
    for(let i=1;i<rows.length;i++){
      if(rows[i].protected || !arrow(rows[i].text.trim()))continue;
      const parent=previous(i-1);
      if(parent<0 || rows[parent].protected || !parentText(rows[parent].text.trim()))continue;
      let start=parent;
      while(start>0){
        const k=previous(start-1);
        if(k<0 || rows[k].protected || !parentText(rows[k].text.trim()))break;
        start=k;
      }
      let end=i,roles={};
      for(let k=start;k<i;k++)if(!rows[k].blank)roles[k]="comment";
      for(let k=i;k<rows.length&&!rows[k].protected;k++){
        if(rows[k].blank)continue;
        if(!arrow(rows[k].text.trim()))break;
        end=k;roles[k]="reply";
      }
      const intro=rows.slice(Math.max(0,start-6),start).map(r=>r.text.trim()).join(" ");
      if(!/유튜브|YouCube|YouTube|영상\s*댓글|기사\s*댓글|인스타그램|트위터/i.test(intro)){
        found.push({group:"게시판",label:"댓글 묶음",start,end,legacy:true,implicitReplies:true,parts:partsFor(roles,start,end),priority:82,
          reason:"표식 없는 원댓글 뒤로 화살표 답글이 이어져요."});
      }
      i=end;
    }
    for(const p of engine.sourcePosts?.(rows)||[]){
      const known=Object.values(p.roles),title=rows[p.start].text;
      let meta=p.start+1;
      while(meta<=p.end && rows[meta].blank && !rows[meta].protected)meta++;
      if(meta<=p.end && window.BookieAutoSocial.datedVideoViews(rows[meta].text))continue;
      const marked=known.includes("count") || known.includes("attachment") || known.includes("meta") || known.includes("author");
      const lead=rows.slice(Math.max(0,p.start-3),p.start+1);
      if(!marked && !(p.left!=null&&p.right!=null) || /^(?:뉴스|기사|유튜브|YouCube)/i.test(title) ||
          lead.some(r=>/^\[?(?:유[튜큐]브|YouTube|YouCube|기사|뉴스|인스타그램|트위터|X)\]?$/i.test(r.text.trim())))continue;
      const feedback=known.includes("comment") || known.includes("reply");
      if(!feedback && !(known.includes("attachment") && (known.includes("author") || /제목\s*[:：]/.test(title))))continue;
      if(/^(?:오전|오후)\s*\d+:\d+|^(?:사진|\(사진\))$/.test(title) ||
          !feedback && !marked || /^\s*[“‘"「]/.test(title))continue;
      offer(p.start,p.end,p.roles,"게시글 전체 · 작성자 "+(known.includes("author")?"포함":"없음"));
    }
    for(let i=0;i<rows.length;i++){
      if(rows[i].protected || !/댓글|답글/.test(rows[i].text) || !/(?:게시글|게시판|커뮤니티).{0,40}(?:댓글|답글)|댓글.{0,20}(?:달리기|쏟아지기)/.test(rows[i].text))continue;
      let j=i+1,start=-1,end=-1;const roles={};
      while(j<rows.length&&!rows[j].protected){
        const s=rows[j].text.trim();if(!s){j++;continue;}
        if(!commentLead.test(s))break;
        if(start<0)start=j;end=j;roles[j]=/^(?:⤷|↳|└|ㄴ\s)/.test(s)?"reply":"comment";j++;
      }
      if(start>=0)offer(start,end,roles,"댓글 묶음");
    }
    return found;
  }


  function defaultProposal(proposal,store) {
    const {group,label,start,end}=proposal;
    const scope=group==="문자" && (label==="내 문자" ? "out" : label==="상대 문자" ? "in" : "");
    const chosen=(scope && store?.autoDefault?.(group,scope)) || store?.autoDefault?.(group);
    if (group==="문자" && proposal.parts?.length && (store?.autoDefault?.(group,"in") || store?.autoDefault?.(group,"out"))) {
      return {...proposal,parts:proposal.parts.map(part=>defaultProposal({...part,group},store))};
    }
    if (!chosen) return proposal;
    if ((chosen.baseLabel || chosen.label)===label) return {...proposal,chosenEntry:chosen};
    return {group,start,end,label:chosen.label,chosenEntry:chosen,selected:proposal.selected,reason:proposal.reason};
  }

  function legacyStyle(rows,c,store) {
    const group=c.autoGroup || legacyGroups[c.type], chosen=store?.autoDefault?.(group);
    if (!chosen && (group!=="시스템·상태창" || c.autoGroup || c.templateIssue)) return c;
    const entry=chosen || entryFor(group,"상태 알림");
    if (!entry) return c;
    const source=rows.slice();
    for (const i of new Set([c.start,c.end])) {
      if (!(i===c.start && c.from!=null || i===c.end && c.to!=null)) continue;
      const p=engine.fragment(rows[i].html).firstElementChild;
      const part=engine.sliceParagraph(p,i===c.start ? c.from ?? 0 : 0,i===c.end ? c.to ?? rows[i].text.length : rows[i].text.length);
      source[i]={...source[i],text:part.textContent,html:xml(part)};
    }
    try {
      const picked=materialize(source,{...c,group,label:entry.label,chosenEntry:entry},store);
      if (picked) return {...c,...picked};
    } catch { /* Keep the original range available for review. */ }
    return {...c,selected:false,templateIssue:true,reason:"지정한 기본 서식에 원문을 배치할 수 없어 검토가 필요해요."};
  }

  function detectAll(rows,raw,enabled={},store=window.BookieTemplateStore) {
    const documents=[...window.BookieAutoDocuments(rows,raw),...postScreens(rows)];
    const titleLayout=entryFor("유튜브","영상 + 제목");
    const useTitleOnly=!!titleLayout && (store?.get(titleLayout)!=null ||
      (store?.hasAutomatic?.(titleLayout) && (i=>automaticEntry(store,titleLayout,rows,i,i)!==titleLayout)));
    const proposals=[...window.BookieAutoSocial(rows,raw,documents,useTitleOnly),...documents];
    const occupied=new Set(),reviewed=new Set(),found=[];
    const order=(a,b)=>Number(a.selected===false)-Number(b.selected===false) ||
      b.priority-a.priority || a.start-b.start || b.end-a.end;
    const range=(c,fn)=>{for(let i=c.start;i<=c.end;i++) if(fn(i)) return true; return false;};
    function accept(p) {
      if (!Number.isInteger(p.start)||!Number.isInteger(p.end)||p.start<0||p.end>=rows.length||p.end<p.start ||
          enabled[legacy[p.group]||p.group]===false ||
          range(p,i=>rows[i].protected || occupied.has(i) || p.selected===false && reviewed.has(i)) ||
          !engine.sameRegion(rows,p.start,p.end)) return false;
      const preferred=defaultProposal(p,store);
      let record, issue;
      try { record=materialize(rows,preferred,store); }
      catch (error) { issue=error.message; }
      if (!record && preferred!==p) {
        const fallback={type:"original",autoGroup:p.group,start:p.start,end:p.end,selected:false,preserveText:true,templateIssue:true,
          reason:"지정한 기본 서식에 원문을 배치할 수 없어 검토가 필요해요."};
        record={...fallback,html:engine.markup(rows,fallback),preset:{group:p.group,label:preferred.chosenEntry?.label || p.label,manual:true}};
      }
      if (!record && [p,...(p.parts || [])].some(part=>{
        const entry=automaticEntry(store,entryFor(p.group,part.label),rows,part.start,part.end);
        return !!entry && store?.get(entry)!=null;
      })) {
        // Keep an identifiable review candidate when an older saved template
        // cannot map a particular manuscript. Do not silently apply stock HTML.
        try { record=materialize(rows,p,null); } catch { if (!p.marked) return false; }
        if (record) {
          record.selected=false;
          record.templateIssue=true;
          record.reason="저장한 기본 서식을 이 원문에 적용할 수 없어 검토가 필요해요."+(issue ? " "+issue : "");
        }
      }
      if (!record && p.marked) {
        const entry=automaticEntry(store,entryFor(p.group,p.label),rows,p.start,p.end);
        const raw=engine.markup(rows,{type:"original",start:p.start,end:p.end});
        record={type:"original",autoGroup:p.group,start:p.start,end:p.end,selected:false,preserveText:true,templateIssue:true,
          preset:{group:p.group,label:entry.label,manual:true},html:raw,
          reason:"원문 표식을 찾았어요. 이 구간의 내용을 서식에 배치해 주세요."};
        try {
          const candidate={...record,html:window.BookieEffectPresets.build(entry,raw,store).html};
          engine.markup(rows,candidate);record=candidate;
        } catch { /* A saved template may need repair. Keep the manuscript in the review candidate. */ }
      }
      if (!record) return false;
      found.push(record);
      const filled=record.selected || record.templateIssue ? occupied : reviewed;
      for(let i=p.start;i<=p.end;i++) filled.add(i);
      return true;
    }
    for (const p of proposals.sort(order)) {
      if (accept(p) || !p.parts || p.parts.length<2) continue;
      // One conflicting field need not discard every other recognized
      // comment or section on the same screen.
      for (const part of p.parts) accept({...part,group:p.group,selected:p.selected,reason:p.reason});
    }
    // An extended board or chat must stop at a more specific media screen.
    // Run the general rules on the remainder in this same detection pass.
    // A disabled article or video thread still belongs to that platform. Its
    // reaction lines must not reappear as generic board candidates.
    const reserved=new Set(occupied);
    for (const p of proposals) if (p.selected!==false && ["유튜브","뉴스"].includes(p.group) && enabled[p.group]===false) {
      for (let i=p.start;i<=p.end;i++) reserved.add(i);
    }
    const remainder=reserved.size ? rows.map((r,i)=>reserved.has(i) ? {...r,protected:true} : r) : rows;
    const legacyHits=[];
    for (const hit of engine.detect(remainder,raw)) {
      const c=refineLegacy(remainder,hit);
      if(!c)continue;
      if (enabled[c.type]===false || range(c,i=>occupied.has(i)) ||
          c.selected===false && range(c,i=>reviewed.has(i))) continue;
      const styled=window.BookieLegacyDefault && store ? window.BookieLegacyDefault(rows,c,store,materialize,
        (parent,child)=>appendPart(parent,child,true)) : c;
      legacyHits.push(legacyStyle(rows,styled,store));
    }
    const prefixes=(store?.prefixVariants?.() || []).filter(v=>enabled[legacy[v.group]||v.group]!==false);
    if (prefixes.length) {
      for (const c of legacyHits) if (c.autoGroup) {
        for (let i=c.start;i<=c.end;i++) reserved.add(i);
      }
      for (const p of markedPassages(rows,prefixes,reserved)) accept(p);
    }
    for (const c of legacyHits) if (!range(c,i=>occupied.has(i))) found.push(c);
    return found.sort((a,b)=>a.start-b.start||(a.from||0)-(b.from||0)||a.end-b.end);
  }
  Object.assign(engine,{autoKey,autoLabels,automaticEntry,detectAll});
})();
