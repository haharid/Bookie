// Convert the selected effect's current XHTML, including its manual edits.
(() => {
  "use strict";
  const ns="http://www.w3.org/1999/xhtml";
  const feeds=["X","인스타그램"], chats=["카톡","인스타 DM","문자"];
  const legacy={chat:"카톡",board:"게시판",system:"시스템·상태창"};
  const catalog=()=>window.BookieEffectCatalog.groups;
  const parse=html=>{
    const doc=new DOMParser().parseFromString('<root xmlns="'+ns+'" xmlns:epub="http://www.idpf.org/2007/ops">'+html+'</root>',"application/xml");
    if (doc.querySelector("parsererror")) throw Error("따로 작성 중인 여는 태그와 닫는 태그를 먼저 연결해 주세요.");
    return doc.documentElement;
  };
  const write=root=>Array.from(root.childNodes,window.BookieEffects.serializeFragment).join("");
  const create=(root,tag,cls)=>{
    const el=root.ownerDocument.createElementNS(ns,tag);
    if (cls) el.setAttribute("class",cls);
    return el;
  };
  function group(c) {
    if (c.preset?.group || c.autoGroup) return c.preset?.group || c.autoGroup;
    const html=c.html ?? c.customHtml;
    if (html && c.type==="original") {
      const classes=new Set([...html.matchAll(/\sclass\s*=\s*(["'])(.*?)\1/gi)].flatMap(m=>m[2].split(/\s+/)));
      for (const [name,markers] of [["X",["sns-x"]],["인스타그램",["sns-ig"]],["인스타 DM",["igdm-box","igdm-bubble"]],["카톡",["kchat","kleft","kright"]],["문자",["rmsg","chat-box","chat-me","chat-you"]],["유튜브",["wy"]],["전화·통화",["notice-title-missed"]],["알림 미리보기",["notice-box"]],["게시판",["bb"]]]) {
        if (markers.some(m=>classes.has(m))) return name;
      }
      return "직접 작성한 HTML";
    }
    return legacy[c.type] || "";
  }
  const classCache=new Map();
  function sourceClasses(name) {
    if (!classCache.has(name)) {
      const names=new Set(name==="카톡" ? ["name1","kchat1"] : []);
      for (const e of catalog()[name] || []) {
        names.add(e.scope);names.add(e.body);
        if (e.scope) names.add("bookie-preset-body-"+e.scope);
        for (const m of e.markup.matchAll(/\sclass="([^"]+)"/g)) for (const cls of m[1].split(/\s+/)) names.add(cls);
      }
      if (name==="일반 박스" || name==="시스템·상태창") names.add("box1");
      classCache.set(name,names);
    }
    return classCache.get(name);
  }
  function clearClasses(root,name) {
    const classes=sourceClasses(name);
    for (const el of root.querySelectorAll("[class]")) {
      for (const cls of [...el.classList]) if (classes.has(cls)) el.classList.remove(cls);
      if (!el.classList.length) el.removeAttribute("class");
    }
  }
  const feedLabel={"계정 헤더":"프로필 헤더","프로필 헤더":"계정 헤더","답글 한 개":"댓글 한 개","댓글 한 개":"답글 한 개"};
  function changeFeed(root,from,to,label) {
    const old=from==="X" ? "sns-x" : "sns-ig", next=to==="X" ? "sns-x" : "sns-ig";
    const frames=[...root.querySelectorAll("."+old)];
    if (!frames.length) return null;
    for (const frame of frames) {
      frame.classList.replace(old,next);
      for (const head of frame.querySelectorAll(".sns-head")) {
        let avatar=head.querySelector(".sns-avatar");
        if (!avatar) {avatar=create(head,"span","sns-avatar");head.prepend(avatar);}
        if (!avatar.textContent.trim() && !avatar.querySelector("img")) {
          const camera=to==="인스타그램" && frame.classList.contains("sns-mini");
          avatar.classList.toggle("bookie-ui-glyph",!camera);
          avatar.classList.toggle("sns-ig-icon",camera);
          if (camera) avatar.removeAttribute("aria-label");
          else avatar.setAttribute("aria-label",to==="X" ? "X" : "IG");
        }
      }
    }
    return (catalog()[to].some(e=>e.label===label) && label) || feedLabel[label] || "전체형";
  }
  const directions=".kright,.igdm-right,.chat-me,.rmsg-compose";
  const chatRows=".kleft,.kright,.igdm-left,.igdm-right,.chat-you,.chat-me,.rmsg";
  const messageFields=".kbubble,.igdm-bubble,.bubble,.rmsg-text";
  const chatClasses={
    "카톡":{shell:"kchat",left:"kleft",right:"kright",body:"kbubble",name:"name",time:"time",notice:"ksystem",input:"kinput"},
    "문자":{shell:"chat-box",left:"chat-you",right:"chat-me",body:"bubble",name:"name",time:"time",notice:"chat-system",input:"input-box"},
    "인스타 DM":{shell:"igdm-box",left:"igdm-left",right:"igdm-right",body:"igdm-bubble",name:"igdm-sender",time:"igdm-day",notice:"igdm-day",input:"igdm-placeholder"}
  };
  function changeChat(root,from,to) {
    const dest=chatClasses[to], roles=[],oldContainers=[];
    const known=sourceClasses(from);
    for (const el of root.querySelectorAll("*")) {
      let role="";
      if (el.matches(".chat-system .bubble")) role="notice";
      else if (el.matches(messageFields)) role="body";
      else if (el.matches(".name,.name1,.igdm-sender,.igdm-name,.rmsg-recipient")) role="name";
      else if (el.matches(".time,.igdm-day")) role="time";
      else if (el.matches(".ktop-notice,.ksystem,.knoce,.igdm-seen,.igdm-reaction")) role="notice";
      else if (el.matches(".kinput,.input-box,.igdm-placeholder")) role="input";
      if (role) roles.push({el,role,row:el.closest(chatRows),right:!!el.closest(directions)});
      else if (el.matches("div,span") && [...el.classList].some(cls=>known.has(cls))) oldContainers.push(el);
    }
    if (!roles.length) return false;
    clearClasses(root,from);
    const shell=create(root,"div",dest.shell);
    const content=to==="인스타 DM" ? create(root,"div","igdm-chat") : shell;
    if (shell!==content) shell.append(content);
    const changedRows=new Set();
    for (const {el,role,row:priorRow,right} of roles) {
      el.classList.add(dest[role]);
      if (role!=="body") continue;
      if (priorRow && changedRows.has(priorRow)) continue;
      const row=priorRow || create(root,"div","");
      if (!priorRow) {el.before(row);row.append(el);}
      row.classList.add(right ? dest.right : dest.left);
      changedRows.add(row);
      if (to==="문자" && !right) {
        const name=row.querySelector(".name");
        if (name && row.firstElementChild===name) row.before(name);
      }
    }
    content.append(...root.childNodes);
    // Pure wrappers from the old frame can interfere with flex/table layouts.
    for (const el of oldContainers.reverse()) {
      if (!el.attributes.length) el.replaceWith(...el.childNodes);
    }
    if (to==="문자") {
      const space=()=>{const p=create(root,"p");p.append(create(root,"br"));return p;};
      // One card per message. Keep names, timestamps and edited nodes in order.
      let card=create(root,"div","chat-box");
      for (const node of [...shell.childNodes]) {
        card.append(node);
        if (node.nodeType===1 && node.matches(".chat-you,.chat-me")) {
          root.append(space(),card,space());card=create(root,"div","chat-box");
        }
      }
      if (card.childNodes.length) root.append(card);
      return true;
    }
    if (to==="카톡") {
      const scope=create(root,"div","ex51 bookie-preset-body-ex51");scope.append(shell);root.append(scope);
    } else root.append(shell);
    return true;
  }

  // When switching between unrelated layouts, use the destination's content
  // field. Clone only its ancestor chain, so no sample words enter the book.
  const destinations={
    "X":["게시문",".sns-content"],"인스타그램":["게시문",".sns-content"],
    "카톡":["상대 말풍선 · 이름과 시간",".kbubble"],"인스타 DM":["상대 메시지",".igdm-bubble"],"문자":["상대 문자",".bubble"],
    "유튜브":["영상 설명",".wdesc"],"디스코드":["메시지 본문",".dc"],"버블":["아티스트 메시지",".bg_Ub"],
    "게시판":["글 본문",".bb-c"],"뉴스":["기사 본문",".news-body"],"블로그":["본문",".blog-content"],"나무위키":["본문 문단",".sjw-text"],
    "구글 검색":["검색창",".ggs-query"],"알림 미리보기":["아이콘과 본문",".notice-text"],"시스템·상태창":["상태 알림",".ffl-i"],
    "게임":["플레이어 전적표","td"],"전화·통화":["작은 수신 화면",".call-name"],"연락처·명함":["연락처 한 줄",".ctz-name"],
    "이메일":["본문",".mail-body"],"메모·편지":["줄노트",".linememo"],"생활 알림":["알림 본문",".bank-body"],
    "승차권·출입증":["방문자 출입증",".vp-name"],"TV":["TV 화면",".tv-content"],"일반 박스":["기본 박스",".box1"]
  };
  function destination(root,from,to,previousLabel="") {
    if (to==="유튜브") {
      if (/^댓글 수/.test(previousLabel)) return ["댓글 수만",".wcount"];
      if (/^(?:대댓글|답글)/.test(previousLabel)) return ["대댓글만",".wcc"];
      if (/^(?:고정 댓글|댓글)/.test(previousLabel) ||
          from==="게시판" && root.querySelector(".bb-m") && !root.querySelector(".bb-t,.bb-n,.bb-a,.bb-c")) return ["댓글만",".wcc"];
    }
    return destinations[to];
  }
  function changeLayout(root,from,to,previousLabel) {
    const [label,selector]=destination(root,from,to,previousLabel);
    const entry=to==="일반 박스" ? {markup:'<div class="box1"></div>'} : catalog()[to].find(e=>e.label===label);
    const layout=parse(entry.markup),slot=layout.querySelector(selector);
    if (!slot) throw Error("대상 서식의 본문 위치를 찾을 수 없어요.");
    if (from==="유튜브") {
      for (const play of root.querySelectorAll(".wy > .wt > .wplay")) {
        if (window.BookieEffectCatalog.isPlayerGlyph(play)) play.textContent="";
      }
    }
    for (const glyph of root.querySelectorAll(".bookie-ui-glyph:empty")) glyph.remove();
    clearClasses(root,from);
    // Some presets use a span or p for their sample's single text node.
    // A div can also carry the book's existing block paragraphs in this field.
    let target=create(root,/^(td|th|blockquote|li)$/.test(slot.localName) ? slot.localName : "div",slot.className);
    target.append(...root.childNodes);
    for (let el=slot.parentElement;el && el!==layout;el=el.parentElement) {
      const blockParent=/^(div|blockquote|li|ul|ol|table|thead|tbody|tfoot|tr|td|th)$/.test(el.localName);
      const parent=create(root,blockParent ? el.localName : "div",el.className);
      parent.append(target);target=parent;
    }
    let first=true;
    for (const cls of [entry.body,entry.scope]) if (cls) {
      const wrapper=create(root,"div",cls);
      if (first && /^ex\d+$/.test(entry.scope)) wrapper.classList.add("bookie-preset-body-"+entry.scope);
      first=false;wrapper.append(target);target=wrapper;
    }
    root.append(target);
    window.BookieEffectCatalog.restorePlayer(root,entry);
    if (to==="알림 미리보기") window.BookieEffectPresets.decorateGeneralNotice(root.querySelector(".notice-box"));
    return label;
  }
  function convert(rows,c,to,nested=[]) {
    const from=group(c);
    if (!from || from===to || !destinations[to]) throw Error("서로 다른 효과를 골라 주세요.");
    const html=window.BookieEffects.markup(rows,c,nested);
    const root=parse(html);
    // A pasted reference template can contain a literal platform badge.
    // Only that badge is decoration. The same characters in a post stay intact.
    if (feeds.includes(from) && feeds.includes(to)) {
      const css=from==="X" ? ".sns-x" : ".sns-ig",old=from==="X" ? "X" : "IG";
      for (const avatar of root.querySelectorAll(css+" .sns-head .sns-avatar")) {
        if (!avatar.childElementCount && avatar.textContent.trim()===old) avatar.textContent="";
      }
    }
    const manuscriptText=window.BookieEffectCatalog.manuscriptText;
    const text=manuscriptText(root);
    let label;
    const sourceEntry=c.preset && window.BookieEffectCatalog.findEntry(from,c.preset.label);
    const previousLabel=sourceEntry?.baseLabel || c.preset?.label;
    if (feeds.includes(from) && feeds.includes(to)) label=changeFeed(root,from,to,previousLabel);
    if (!label && chats.includes(from) && chats.includes(to) && changeChat(root,from,to)) label="대화 전체";
    if (!label) label=changeLayout(root,from,to,previousLabel);
    if (manuscriptText(root)!==text) throw Error("변경 전후의 본문이 일치하지 않아요.");
    const {start,end,from:lo,to:hi,replaceGame}=c;
    const entry=catalog()[to]?.find(e=>e.label===label);
    const converted=write(root);
    const htmlWithDefault=entry ? window.BookieEffectPresets.applyDefault(entry,converted) : converted;
    const next={type:"original",start,end,from:lo,to:hi,replaceGame,selected:true,manual:true,preserveText:true,
      html:htmlWithDefault,preset:{group:to,label,manual:false},reason:from+"에서 "+to+" 효과로 변경했어요."};
    window.BookieEffects.markup(rows,next);
    return next;
  }
  window.BookieEffectConvert={group,convert,targets:()=>[...Object.keys(catalog()),"일반 박스"].filter(name=>destinations[name])};
})();
