// The reference text belongs to the sample viewer. A manuscript gets only
// its layout, filled with nodes from the selected, pre-effect source XHTML.
(() => {
  "use strict";
  const XHTML="http://www.w3.org/1999/xhtml";
  const EPUB="http://www.idpf.org/2007/ops";
  function fragment(html) {
    const doc=new DOMParser().parseFromString('<div xmlns="'+XHTML+'" xmlns:epub="'+EPUB+'">'+html+'</div>',"application/xml");
    if (doc.getElementsByTagNameNS("*","parsererror").length) throw Error("서식이나 원문 HTML의 태그를 확인해 주세요.");
    return doc.documentElement;
  }
  function write(root) {
    return Array.from(root.children,window.BookieEffects.serializeFragment).join("\n");
  }
  // Only unchanging UI symbols get a visual glyph. Values such as likes,
  // dates, avatars and badge text are never copied out of the reference book.
  const glyphClasses=".wplay,.btn.accept,.btn.decline,.arrow,.sns-action,.sns-comment-heart,.sns-verified,.sns-more,.ggs-search-icon,.ggs-close,.ggs-arrow,.ggs-item-icon,.ctz-add,.ctz-search-icon,.ctz-call,.igdm-info,.igdm-heart,.miss-icon";
  const fixedGlyph=/^(?:▶|✔|✓|✕|×|⌄|↓|→|↖|↩|↻|♡|♥|○|✈|▢|▥|•••|⋯|⌕|＋|☎|📞|💬|ⓘ)\uFE0F?$/u;
  function clearSample(root) {
    for (const el of [...root.querySelectorAll("*")]) {
      if (el.localName==="img" || el.classList.contains("bb-r")) {el.remove();continue;}
      const glyph=el.matches(glyphClasses) && !el.childElementCount ? el.textContent.trim() : "";
      for (const a of [...el.attributes]) {
        if (!["class","style","rowspan","colspan"].includes(a.name)) el.removeAttributeNode(a);
      }
      if (fixedGlyph.test(glyph)) {
        el.classList.add("bookie-ui-glyph");
        el.setAttribute("aria-label",glyph);
      }
    }
    const walker=root.ownerDocument.createTreeWalker(root,NodeFilter.SHOW_TEXT | NodeFilter.SHOW_COMMENT);
    const remove=[];let node;
    while ((node=walker.nextNode())) remove.push(node);
    remove.forEach(n=>n.remove());
  }
  // Use real paragraphs when a block holds multiple rows. A paragraph or
  // inline field takes the original children and paragraph attributes instead.
  function place(slot,paragraphs) {
    slot.replaceChildren();
    const block=/^(div|blockquote|td|th|li)$/.test(slot.localName);
    if (block && paragraphs.length>1) {
      slot.append(...paragraphs.map(p=>p.cloneNode(true)));
      return;
    }
    const shell=slot.cloneNode(false), after=slot.nextSibling;
    paragraphs.forEach((p,i)=>{
      let dest=slot;
      if (i && slot.localName==="p") {
        dest=shell.cloneNode(false);
        slot.parentElement.insertBefore(dest,after);
      } else if (paragraphs.length>1 && slot.localName!=="p") {
        if (i) slot.appendChild(slot.ownerDocument.createElementNS(XHTML,"br"));
        dest=slot.appendChild(slot.ownerDocument.createElementNS(XHTML,"span"));
      }
      for (const a of p.attributes) {
        if (a.name.startsWith("xmlns")) continue;
        if (a.name==="class") for (const cls of p.classList) dest.classList.add(cls);
        else if (a.name==="style" && dest.hasAttribute("style")) dest.setAttribute("style",dest.getAttribute("style")+";"+a.value);
        else dest.setAttributeNS(a.namespaceURI,a.name,a.value);
      }
      for (const child of p.childNodes) dest.appendChild(child.cloneNode(true));
    });
  }
  function repeat(root,containerSelector,itemSelector,fieldSelector,rows) {
    const container=root.querySelector(containerSelector), model=container?.querySelector(itemSelector);
    if (!model) return false;
    const item=model.cloneNode(true);
    container.replaceChildren();
    for (const row of rows) {
      const copy=item.cloneNode(true);
      const field=fieldSelector ? copy.querySelector(fieldSelector) : copy;
      if (!field) return false;
      if (fieldSelector && field.parentElement===copy) copy.replaceChildren(field);
      place(field,[row]);
      container.appendChild(copy);
    }
    return true;
  }
  const sourceParts=value=>window.BookieEffects.layoutParts(value);
  const reactions=key=>/^(icons|counts) /.test(key);
  function commentReaction(root,rows) {
    let end=rows.length-1;
    while (end>=0 && !rows[end].textContent.trim()) end--;
    if (end<0) return false;
    const tail=rows[end], parts=sourceParts(tail.textContent);
    const footer=parts.at(-1);
    if (!reactions(footer.key)) return false;
    const message=rows.slice(0,end), metrics=rows.slice(end);
    if (footer.from>0) {
      try {
        message.push(window.BookieEffects.sliceParagraph(tail,0,footer.from));
        metrics[0]=window.BookieEffects.sliceParagraph(tail,footer.from,tail.textContent.length);
      } catch {return false;} // A link crossing the boundary must remain intact.
    }
    if (!message.some(p=>p.textContent.trim()) || message.some(p=>sourceParts(p.textContent).some(part=>reactions(part.key)))) return false;
    const body=root.querySelector(".wcc"), bar=root.querySelector(".wcf");
    place(body,message);place(bar,metrics);
    return true;
  }

  // These named subparts have a single content field even when their samples
  // include a decorative icon, sample hashtags, several paragraphs or an avatar.
  const fields={
    "유튜브":{"영상 + 제목":".wn","댓글 수만":".wcount","영상 설명":".wdesc"},
    "카톡":{"상단 공지":".ktop-notice","퇴장 알림":".knoce","시스템 문구":".ksystem","입력창":".kinput"},
    "문자":{"문자 입력창":".input-box"},
    "인스타그램":{"게시문":".sns-content","댓글 한 개":".sns-comment"},
    "X":{"게시문":".sns-content","답글 한 개":".sns-comment"},
    "인스타 DM":{"내 메시지":".igdm-bubble","메시지 입력창":".igdm-placeholder"},
    "버블":{"팬 메시지":".bg_Ib span","아티스트 메시지":".bg_Ub"},
    "게시판":{"글 본문":".bb-c","댓글 한 개":".bb-m"},
    "뉴스":{"기사 본문":".news-body","기사 요약":".news-summary","헤드라인 한 줄":".news-headline","댓글 수와 정렬":".news-comment-count"},
    "블로그":{"본문":".blog-content"},
    "나무위키":{"항목 제목":".sjw-section"},
    "구글 검색":{"검색창":".ggs-query","추천 검색어 한 줄":".ggs-item-text"},
    "전화·통화":{"큰 수신 화면":".call_name"},
    "이메일":{"본문":".mail-body","메일 본문":".mail_body","발신 정보":".mail-info","보낸 사람·받는 사람·제목·날짜":".mail_head"},
    "메모·편지":{"줄노트":".linememo","양피지 편지":".letterbox","휴대폰 메모 · 제목만":".qp p"},
    "생활 알림":{"알림 본문":".bank-body"},
    "TV":{"TV 화면":".tv-content"}
  };
  const multiple={
    "유튜브":{"댓글만":[".wc",".cmt",".wcc"],"대댓글만":[".wc",".wdesc",".wcc"],"자막만":[".ytcaption-screen",".ytcaption-line",null]},
    "구글 검색":{"추천 검색어 목록":[".ggs-list",".ggs-item",".ggs-item-text"]},
    "뉴스":{"헤드라인 목록":[".news-list",".news-headline",null]}
  };
  const clocks=/^(?:\[|\()?\s*(?:오[전후]\s*|[AP]M\s*)?(?:[01]?\d|2[0-3])[:：][0-5]\d(?:[:：][0-5]\d)?(?:\s*[AP]M)?\s*(?:\]|\))?$/i;
  const username=/^(?:\[[^\[\]\n]{1,24}\]|@?[\p{L}\p{N}_.-]{1,20})$/u;
  function conversation(root,rows) {
    const bubble=root.querySelector(".kbubble,.bubble,.igdm-bubble,.rmsg-text,.dc");
    const name=root.querySelector(".name,.igdm-sender,.rmsg-recipient,.dn-name");
    const time=root.querySelector(".time,.dn-time");
    if (!bubble || (name && bubble.contains(name)) || (time && bubble.contains(time))) return false;
    const roles=[...root.querySelectorAll("*")].filter(el=>el===bubble || el===name || el===time);
    const source=rows.slice();
    const assignments=new Map();
    for (const el of roles) {
      if (el===bubble) {
        const reserve=time && roles.indexOf(time)>roles.indexOf(el) && clocks.test(source.at(-1)?.textContent.trim() || "") ? 1 : 0;
        const lines=source.splice(0,source.length-reserve);
        if (!lines.length) return false;
        assignments.set(el,lines);
      } else if (el===time && clocks.test(source[0]?.textContent.trim() || "")) {
        assignments.set(el,[source.shift()]);
      } else if (el===name && source.length>=2 && username.test(source[0].textContent.trim()) &&
          !clocks.test(source[0].textContent.trim()) && source.slice(1).some(p=>p.textContent.trim() && !clocks.test(p.textContent.trim()))) {
        assignments.set(el,[source.shift()]);
      }
    }
    if (source.length) return false;
    for (const el of roles) {
      if (assignments.has(el)) place(el,assignments.get(el));
      else el.remove();
    }
    return true;
  }
  const chats={
    "카톡":["상대 말풍선 · 이름과 시간","내 말풍선 · 시간","이름과 말풍선"],
    "문자":["상대 문자","내 문자","상대 문자 · 이름과 시간","내 문자 · 시간","메시지함 · 상대 이름 포함"],
    "인스타 DM":["상대 메시지"], "디스코드":["메시지 한 개"]
  };
  function alertBox(root,rows) {
    const inner=root.querySelector(".ffl-i"), title=inner.querySelector(".ffl-t"), p=inner.querySelector("p");
    const named=rows.length>1 && /^(?:[[【〈].{1,30}[\]】〉]|(?:제목|title)\s*[:：].+|시스템\s*(?:알림|메시지)|(?:퀘스트|호감도|상태)\s*(?:안내|알림|상승))$/iu.test(rows[0].textContent.trim());
    if (named) place(title,[rows[0]]); else title.remove();
    for (const other of inner.querySelectorAll("p")) if (other!==p) other.remove();
    place(p,named ? rows.slice(1) : rows);
    return true;
  }
  const contactName=value=>/^(?:@?[\p{L}][\p{L}\p{M}\p{N}_.·-]{0,19}(?: [\p{L}]{1,12}){0,2}|[+]?\d[\d -]{5,19}\d)$/u.test(value.trim());
  function phoneCall(root,rows) {
    const name=root.querySelector(".call-name,.calltone-name"), status=root.querySelector(".call-status,.calltone-status");
    if (rows.length>2 || !contactName(rows[0].textContent)) return false;
    if (rows[1] && !/^(?:전화\s*수신\s*중|수신\s*전화|전화\s*오는\s*중|연결\s*중|통화\s*중|incoming\s*call|calling|connecting)[. …]*$/iu.test(rows[1].textContent.trim())) return false;
    place(name,[rows[0]]);
    if (rows[1]) place(status,[rows[1]]); else status.remove();
    return true;
  }
  function newsComment(root,rows) {
    const body=root.querySelector(".news-comment-text"), footer=root.querySelector(".news-comment-reactions");
    if (!body || rows.length>2 || (rows[1] && !sourceParts(rows[1].textContent).some(part=>reactions(part.key)))) return false;
    root.querySelector(".news-comment-meta")?.remove();
    place(body,[rows[0]]);
    if (rows[1]) place(footer,[rows[1]]); else footer?.remove();
    return true;
  }
  const socialGroup=group=>group==="X" || group==="인스타그램";
  const socialSlot={
    "계정 헤더":".sns-head","프로필 헤더":".sns-head","게시문":".sns-content","사진 영역":".sns-media",
    "반응 버튼":".sns-actions","좋아요 수":".sns-meta","댓글 수":".sns-comment-count",
    "댓글 한 개":".sns-comment","답글 한 개":".sns-comment","스레드 글 한 개":".sns-thread-item"
  };
  function element(parent,tag,cls) {
    const el=parent.ownerDocument.createElementNS(XHTML,tag);
    if (cls) el.setAttribute("class",cls);
    return el;
  }
  // Wrap character runs inside their existing links/emphasis, including a
  // hashtag split by inline markup. IDs and reference elements stay unique.
  function wrapRuns(root,runs) {
    if (!runs.length) return;
    const walker=root.ownerDocument.createTreeWalker(root,NodeFilter.SHOW_TEXT);
    const leaves=[];
    for (let node; (node=walker.nextNode());) leaves.push(node);
    let start=0,index=0;
    for (const leaf of leaves) {
      if (!leaf.length) continue;
      const end=start+leaf.length, text=leaf.data;
      const output=root.ownerDocument.createDocumentFragment();
      let offset=start;
      while (index<runs.length && runs[index].from<end) {
        const run=runs[index], hi=Math.min(end,run.to), lo=Math.max(start,run.from);
        if (offset<lo) output.append(text.slice(offset-start,lo-start));
        const el=element(root,run.tag || "span",run.cls);
        el.textContent=text.slice(lo-start,hi-start);output.append(el);offset=hi;
        if (run.to>end) break;
        index++;
      }
      if (output.childNodes.length) {
        if (offset<end) output.append(text.slice(offset-start));
        leaf.replaceWith(output);
      }
      start=end;
    }
  }
  function markHashtags(root) {
    const urlsOrTags=/(?:https?:\/\/|www\.)[^\s]+|[#＃][\p{L}\p{M}\p{N}_]+/giu;
    const runs=[];
    for (const match of root.textContent.matchAll(urlsOrTags)) {
      if (/^[#＃]/u.test(match[0])) runs.push({from:match.index,to:match.index+match[0].length,cls:"sns-tag"});
    }
    wrapRuns(root,runs);
  }
  function fillSocialHeader(head,rows,group) {
    const grammar=window.BookieAutoSocial;
    const entries=rows.map(p=>p.textContent.replace(/[\u200B-\u200D\u2060-\u206F\uFEFF]/g,"").trim());
    const handleIndex=entries.findIndex(s=>grammar.handle.test(s) && !grammar.reply.test(s));
    const tail=entries.findLastIndex(Boolean);
    if (tail<0) return false;
    const joined=handleIndex>=0 && !entries[handleIndex].startsWith("@");
    const prev=handleIndex<0 ? tail : entries.slice(0,handleIndex).findLastIndex(Boolean);
    const name=joined ? handleIndex : prev>=0 && !grammar.platform(entries[prev]) ? prev : -1;
    const first=name>=0 ? name : handleIndex>=0 ? handleIndex : tail;
    const user=head.querySelector(".sns-user"), avatar=head.querySelector(".sns-avatar"), menu=head.querySelector(".sns-more");
    if (!user || !avatar) return false;
    head.replaceChildren(avatar,user);user.replaceChildren();
    if (menu) head.append(menu);
    if (!avatar.classList.contains("sns-ig-icon")) {
      avatar.classList.add("bookie-ui-glyph");
      avatar.setAttribute("aria-label",group==="X" ? "X" : "IG");
    }
    function appendField(cls,p) {
      const slot=element(user,cls==="sns-name" ? "strong" : "span",cls);
      place(slot,[p]);user.append(slot);return slot;
    }
    for (let i=0;i<rows.length;i++) {
      const p=rows[i];
      if (i<first) {head.before(p.cloneNode(true));continue;}
      if (i===handleIndex && joined) {
        const cut=p.textContent.indexOf("@"), length=p.textContent.length;
        try {
          const left=window.BookieEffects.sliceParagraph(p,0,cut), right=window.BookieEffects.sliceParagraph(p,cut,length);
          appendField("sns-name",left);appendField("sns-sub",right);
        } catch {
          // If a single link spans both fields, keep it and style its text.
          const outer=appendField("",p);
          wrapRuns(outer,[{from:0,to:cut,cls:"sns-name",tag:"strong"},{from:cut,to:length,cls:"sns-sub"}]);
        }
      } else appendField(i===name ? "sns-name" : i===handleIndex ? "sns-sub" : "",p);
    }
    for (const label of user.querySelectorAll(".sns-name")) {
      const runs=Array.from(label.textContent.matchAll(/[✓✔☑✅]\uFE0F?/gu),m=>({from:m.index,to:m.index+m[0].length,cls:"sns-verified"}));
      wrapRuns(label,runs);
    }
    return true;
  }
  function fillSocialActions(slot,rows) {
    slot.replaceChildren();
    const controls=/❐|⇆|⛉|➤|💬|🔄|🔁|↩|↻|🤍|♡|♥|❤️?|▥|답글|리트윗|재게시|재포스트|인용|마음(?:에\s*들어요)?|좋아요|조회|노출/gu;
    for (const p of rows) {
      const cuts=Array.from(p.textContent.matchAll(controls),m=>m.index);
      if (!cuts.length) {const span=element(slot,"span");place(span,[p]);slot.append(span);continue;}
      cuts[0]=0;cuts.push(p.textContent.length);
      const runs=cuts.slice(0,-1).map((from,i)=>({from,to:cuts[i+1],cls:"sns-action"}));
      let parts;
      try {parts=runs.map(run=>window.BookieEffects.sliceParagraph(p,run.from,run.to));}
      catch {
        const span=element(slot,"span");place(span,[p]);wrapRuns(span,runs);slot.append(span);continue;
      }
      for (const row of parts) {
        const span=element(slot,"span","sns-action");place(span,[row]);slot.append(span);
      }
    }
    Array.from(slot.querySelectorAll(".sns-action")).at(-1)?.classList.add("sns-action-last");
  }
  function socialField(entry,root,rows) {
    const selector=socialSlot[entry.label],slot=selector && root.querySelector(selector);
    if (!slot || !window.BookieAutoSocial) return false;
    if (selector===".sns-head") return fillSocialHeader(slot,rows,entry.group);
    if (selector===".sns-actions") {fillSocialActions(slot,rows);return true;}
    if (selector===".sns-content" || selector===".sns-thread-item") {
      slot.replaceChildren(...rows.map(p=>p.cloneNode(true)));
      for (const p of slot.children) markHashtags(p);
    } else {
      place(slot,rows);
      if (selector===".sns-comment") markHashtags(slot);
    }
    return true;
  }
  // A manually chosen full/mini card uses the same field renderer as automatic
  // posts. It can be used without a platform heading or reaction count.
  function socialCard(entry,root,rows) {
    const grammar=window.BookieAutoSocial, card=root.querySelector(".snsbox");
    if (!grammar || !card) return false;
    const lines=rows.map(p=>p.textContent.trim()), first=lines.findIndex(Boolean);
    if (first<0) return false;
    const nonblank=from=>lines.findIndex((s,i)=>i>=from && s);
    const labelled=grammar.platform(lines[first])===entry.group;
    const account=labelled ? nonblank(first+1) : first;
    if (account<0) return false;
    const next=nonblank(account+1);
    const separate=!grammar.handle.test(lines[account]) && next>=0 && lines[next].startsWith("@") && grammar.handle.test(lines[next]);
    if (!grammar.handle.test(lines[account]) && !separate && !(entry.group==="인스타그램" && /^[\w.]{2,40}$/.test(lines[account]))) return false;
    const headerEnd=separate ? next : account;
    const accounts=entry.group==="X" ? new Set(grammar.xAccountPosts(lines.map(text=>({text}))).find(post=>post.start===account)?.accounts) : null;
    const header=card.querySelector(".sns-head");
    card.replaceChildren(header);
    if (!fillSocialHeader(header,rows.slice(0,headerEnd+1),entry.group)) return false;
    let current="",chunk=[];
    function flush() {
      if (!chunk.length) return;
      const label=current || "게시문", model=window.BookieEffectCatalog.groups[entry.group].find(e=>e.label===label);
      const temp=scopedTemplate(model);clearSample(temp);
      socialField({...model,group:entry.group},temp,chunk);
      card.append(...Array.from(temp.querySelector(".snsbox").children));chunk=[];
    }
    for (let i=headerEnd+1;i<rows.length;i++) {
      const s=lines[i];
      let label="게시문";
      if (accounts?.has(i)) label="계정 헤더";
      else if (entry.group==="인스타그램" && grammar.imagePlaceholders.test(s)) label="사진 영역";
      else if (entry.group==="인스타그램" && grammar.instagramLikes.test(s)) label="좋아요 수";
      else if (entry.group==="인스타그램" && grammar.igComments.test(s)) label="댓글 수";
      else if (grammar.reply.test(s)) label=entry.group==="X" ? "답글 한 개" : "댓글 한 개";
      else if (entry.group==="X" && (grammar.xFooter.test(s) || /^(?:❐|⇆|♡|⛉|➤)(?:\s*[\d.,천만]+)?$/u.test(s))) label="반응 버튼";
      else if (!s) label=current || label;
      if (label!==current || grammar.reply.test(s)) flush();
      current=label;chunk.push(rows[i]);
    }
    flush();return true;
  }
  const noticeHeading=/^(?:새\s*(?:알림|메시지)|(?:푸시|앱|메시지|일반|부재중)\s*알림|알림(?:\s*(?:미리보기|센터))?)$/u;
  const noticePrefix=/^\s*(?:🔔\uFE0F?\s*)?(?:[\[【]([^\]】]{1,14})[\]】]|([^:：]{1,14})[:：])\s*/u;
  function noticeTitleEnd(text) {
    const prefix=noticePrefix.exec(text);
    if (prefix && noticeHeading.test((prefix[1] || prefix[2]).trim())) return prefix[0].length;
    return noticeHeading.test(text.trim().replace(/^🔔\uFE0F?\s*/u,"")) ? text.length : 0;
  }
  const noticeSymbol=/^\s*(?:\p{Extended_Pictographic}[\uFE0E\uFE0F]?\p{Emoji_Modifier}?)(?:\u200D\p{Extended_Pictographic}[\uFE0E\uFE0F]?\p{Emoji_Modifier}?)*\s*/u;
  function decorateGeneralNotice(box) {
    const item=box.querySelector(".notice-item"), text=box.textContent.trimStart();
    if (!noticeTitleEnd(text)) box.prepend(element(box,"p","notice-title notice-title-general"));
    if (!noticeSymbol.test(text)) {
      const icon=element(box,"span","notice-icon bookie-ui-glyph");icon.setAttribute("aria-label","🔔");item.prepend(icon);
    }
  }
  function noticeItem(box,row,missed,message) {
    const text=row.textContent, iconEnd=noticeSymbol.exec(text)?.[0].length || 0;
    const isMessage=missed && (message || /(?:메시지|메세지|문자)/u.test(text));
    const item=element(box,"div",isMessage ? "notice-item notice-message" : "notice-item");
    const count=missed && /^(?:부재중\s*)?(?:전화|통화|메시지|메세지|문자)\s*[:：([]?\s*[\d,]+(?:\s*(?:통|건|개|회))?[\])）]?\s*$/u.test(text.slice(iconEnd).trimStart()) &&
      /[\d,]+(?:\s*(?:통|건|개|회))?[\])）]?\s*$/u.exec(text);
    const runs=[];
    const bodyEnd=count ? count.index : text.length;
    if (iconEnd) runs.push({from:0,to:iconEnd,cls:"notice-icon"});
    if (bodyEnd>iconEnd) runs.push({from:iconEnd,to:bodyEnd,cls:"notice-text"});
    if (count) runs.push({from:bodyEnd,to:text.length,cls:"notice-count"});
    place(item,[row]);
    try {
      const fields=runs.map(run=>{
        const piece=window.BookieEffects.sliceParagraph(row,run.from,run.to), slot=element(item,"span",run.cls);
        slot.append(...piece.childNodes);return slot;
      });
      item.replaceChildren(...fields);
    } catch {
      // One link can span an icon, message and count. Keep its single target.
      wrapRuns(item,runs);
    }
    if (!iconEnd) {
      const icon=element(box,"span","notice-icon bookie-ui-glyph");
      icon.setAttribute("aria-label",missed ? (isMessage ? "💬" : "📞") : "🔔");
      item.prepend(icon);
    }
    box.append(item);return item;
  }
  function noticeCard(entry,root,rows,nameRow=-1) {
    const box=root.querySelector(".notice-box");
    if (!box) return false;
    const missed=!!box.querySelector(".notice-title-missed");
    const first=rows.findIndex(p=>p.textContent.trim());
    const titleIndex=rows.findIndex(p=>noticeTitleEnd(p.textContent)>0);
    if (missed && nameRow<0 && first>=0 && entry.label==="부재중 알림 전체") {
      const name=rows[first].textContent.trim(), next=rows.slice(first+1).find(p=>p.textContent.trim());
      if (/^[\p{L}\p{N}_·.-]{1,20}(?: [\p{L}\p{N}_·.-]{1,12}){0,2}$/u.test(name) &&
          !/전화|통화|메시지|문자|알림|부재중/.test(name) && next && (noticeTitleEnd(next.textContent) || /부재중/.test(next.textContent))) nameRow=first;
    }
    box.replaceChildren();
    let addedTitle=false,previous=null;
    for (const [i,p] of rows.entries()) {
      let row=p;
      if (i===nameRow) {
        const name=element(box,"p","notice-name");place(name,[row]);box.append(name);previous=null;continue;
      }
      if (!row.textContent.trim()) {box.append(row.cloneNode(true));previous=null;continue;}
      if (i===titleIndex) {
        const cut=noticeTitleEnd(row.textContent), all=cut===row.textContent.length;
        try {
          const heading=all ? row : window.BookieEffects.sliceParagraph(row,0,cut);
          if (!all) row=window.BookieEffects.sliceParagraph(row,cut,row.textContent.length);
          const title=element(box,"p","notice-title");place(title,[heading]);box.append(title);
          if (all) {previous=null;continue;}
        } catch { /* A linked title and body can stay together in the item. */ }
      } else if (titleIndex<0 && !addedTitle) {
        box.append(element(box,"p","notice-title "+(missed ? "notice-title-missed" : "notice-title-general")));addedTitle=true;
      }
      if (missed && previous && !previous.querySelector(".notice-count") && /^\s*[\d,]+(?:\s*(?:통|건|개|회))?\s*$/u.test(row.textContent)) {
        const count=element(previous,"span","notice-count");place(count,[row]);previous.append(count);previous=null;continue;
      }
      previous=noticeItem(box,row,missed,entry.label==="메시지 알림 한 줄");
    }
    return true;
  }
  function apply(entry,root,rows,single) {
    const {group,label}=entry;
    if (noticeCard(entry,root,rows)) return true;
    if (socialGroup(group)) {
      if (["전체형","미니멀형"].includes(label)) return socialCard(entry,root,rows);
      if (socialField(entry,root,rows)) return true;
    }
    if (group==="유튜브" && label==="댓글 본문 + 반응") return commentReaction(root,rows);
    if (group==="유튜브" && label==="제목 + 조회수 + 댓글 수") {
      if (rows.length!==3 || !/조회|views?/i.test(rows[1].textContent) || !/댓글|comments?/i.test(rows[2].textContent)) return false;
      [".wn",".wm",".wcount"].forEach((selector,i)=>place(root.querySelector(selector),[rows[i]]));
      return true;
    }
    if (group==="시스템·상태창" && root.querySelector(".ffl-i")) return alertBox(root,rows);
    if (group==="시스템·상태창" && label==="기본 상태창") {
      const content=root.querySelector(".ct");
      root.querySelector(".tt")?.remove();
      content.replaceChildren(...rows.map(p=>p.cloneNode(true)));
      return true;
    }
    if (group==="뉴스" && ["댓글 한 개","답글"].includes(label)) return newsComment(root,rows);
    if (group==="전화·통화" && ["작은 수신 화면","수신자와 상태","연결 중"].includes(label)) return phoneCall(root,rows);
    if (group==="승차권·출입증" && label==="방문자 출입증") {
      if (rows.length!==1 || !contactName(rows[0].textContent)) return false;
      place(root.querySelector(".vp-name"),rows);return true;
    }
    const repeating=multiple[group]?.[label];
    if (repeating) return repeat(root,...repeating,rows);
    if (chats[group]?.includes(label)) return conversation(root,rows);
    const selector=fields[group]?.[label];
    const slot=selector ? root.querySelector(selector) : single;
    if (!slot || !root.contains(slot) || label==="입력 중") return false;
    const cursor=slot.querySelector(".kcursor,.cursor")?.cloneNode(true);
    place(slot,rows);
    if (cursor) slot.appendChild(cursor);
    return true;
  }
  function scopedTemplate(entry) {
    return fragment(window.BookieEffectCatalog.exampleMarkup(entry));
  }
  function buildStock(entry,rawHtml) {
    const template=scopedTemplate(entry),raw=fragment(rawHtml);
    if (!template.children.length || !raw.children.length) throw Error("서식을 적용할 본문을 선택해 주세요.");
    const layout=template.cloneNode(true);
    const walker=layout.ownerDocument.createTreeWalker(layout,NodeFilter.SHOW_TEXT);
    const owners=new Set();let node;
    while ((node=walker.nextNode())) if (node.data.trim() && !window.BookieEffectCatalog.isPlayerGlyph(node.parentElement)) owners.add(node.parentElement);
    clearSample(layout);
    const rows=Array.from(raw.children);
    const placed=apply(entry,layout,rows,owners.size===1 ? owners.values().next().value : null);
    if (placed && layout.textContent===rows.map(p=>p.textContent).join("")) {
      window.BookieEffectCatalog.restorePlayer(layout,entry);
      return {html:write(layout),manual:false};
    }
    clearSample(template);
    window.BookieEffectCatalog.restorePlayer(template,entry);
    return {html:write(template)+"\n"+rawHtml,manual:true};
  }
  // Place explicitly recognized source fields, keeping the reference hierarchy.
  // Repeated fields use distinct nodes, even in a table longer than the sample.
  function stockFields(entry,rawHtml,fields,start) {
    const layout=scopedTemplate(entry), paragraphs=Array.from(fragment(rawHtml).children);
    clearSample(layout);
    if (noticeCard(entry,layout,paragraphs,(fields.find(f=>f.selector===".notice-name")?.start ?? start-1)-start)) {
      return layout.textContent===paragraphs.map(p=>p.textContent).join("") ? write(layout) : null;
    }
    if (socialGroup(entry.group) && fields.length===1 && socialField(entry,layout,paragraphs)) {
      return layout.textContent===paragraphs.map(p=>p.textContent).join("") ? write(layout) : null;
    }
    const uses=new Map();
    for (const field of fields) uses.set(field.selector,(uses.get(field.selector)||0)+1);
    for (const [selector,needed] of uses) {
      let choices=Array.from(layout.querySelectorAll(selector));
      if (!choices.length) return null;
      while (choices.length<needed) {
        const last=choices.at(-1),model=last.closest("tr") || last;
        model.after(model.cloneNode(true));
        const updated=Array.from(layout.querySelectorAll(selector));
        if (updated.length===choices.length) return null;
        choices=updated;
      }
    }
    const occupied=new Set(), indices=new Map(),slots=[];
    let cursor=start,offset=0;
    for (const field of fields) {
      const index=indices.get(field.selector)||0,slot=layout.querySelectorAll(field.selector)[index];
      if (!slot || field.start<cursor || field.end<field.start || field.end>=start+paragraphs.length) return null;
      const gap=paragraphs.slice(cursor-start,field.start-start);
      if (gap.length && offset || gap.some(p=>p.textContent.trim())) return null;
      const from=field.from ?? 0, to=field.to ?? paragraphs[field.end-start].textContent.length;
      if (from!==(gap.length ? 0 : offset)) return null;
      if ([...occupied].some(el=>el.contains(slot)||slot.contains(el))) return null;
      const selected=gap;
      for (let i=field.start;i<=field.end;i++) {
        const p=paragraphs[i-start],lo=i===field.start ? from : 0,hi=i===field.end ? to : p.textContent.length;
        if (!Number.isInteger(lo) || !Number.isInteger(hi) || lo<0 || hi<lo || hi>p.textContent.length) return null;
        selected.push(lo===0 && hi===p.textContent.length ? p : window.BookieEffects.sliceParagraph(p,lo,hi));
      }
      slots.push({slot,rows:selected});
      occupied.add(slot);indices.set(field.selector,index+1);
      cursor=field.end;offset=to;
      if (to===paragraphs[cursor-start].textContent.length) {cursor++;offset=0;}
    }
    const rest=paragraphs.slice(cursor-start);
    if (!slots.length || offset || rest.some(p=>p.textContent.trim())) return null;
    slots.at(-1).rows.push(...rest);
    const keep=new Set(occupied);
    for (const el of occupied) for(let parent=el.parentElement;parent;parent=parent.parentElement) keep.add(parent);
    if (entry.group==="문자" && ["상대 문자","내 문자"].includes(entry.label)) {
      for (const space of layout.querySelectorAll(":scope > p:has(> br:only-child)")) {
        keep.add(space);keep.add(space.firstElementChild);
      }
    }
    for (const el of [...layout.querySelectorAll("*")]) if (!keep.has(el)) el.remove();
    for (const {slot,rows} of slots) place(slot,rows);
    if (layout.textContent!==paragraphs.map(p=>p.textContent).join("")) return null;
    window.BookieEffectCatalog.restorePlayer(layout,entry);
    return write(layout);
  }
  function applyDefault(entry,html,store=window.BookieTemplateStore) {
    const source=store?.get(entry);
    return source==null ? html : window.BookieUserTemplate.apply(entry,source,html,store.baseline?.(entry));
  }
  // The new name identifies the user's design. The original layout still
  // identifies where a manuscript's names, text and reactions are placed.
  function baseEntry(entry) {
    return entry.baseLabel ? window.BookieEffectCatalog.findEntry(entry.group,entry.baseLabel,null) : entry;
  }
  function build(entry,rawHtml,store=window.BookieTemplateStore) {
    const built=buildStock(baseEntry(entry),rawHtml);
    if (store?.get(entry)==null) return built;
    // When fields need manual placement, customize the empty example shell.
    // The source paragraphs underneath it still belong to the manuscript.
    if (built.manual) {
      const shell=built.html.slice(0,-(rawHtml.length+1));
      return {html:applyDefault(entry,shell,store)+"\n"+rawHtml,manual:true};
    }
    return {html:applyDefault(entry,built.html,store),manual:false};
  }
  function buildFields(entry,rawHtml,fields,start,store=window.BookieTemplateStore) {
    const html=stockFields(baseEntry(entry),rawHtml,fields,start);
    return html==null ? null : applyDefault(entry,html,store);
  }
  window.BookieEffectPresets={build,buildFields,applyDefault,decorateGeneralNotice};
})();
