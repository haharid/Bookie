// Screen labels and adjacent controls identify the platform. Plain manuscript
// lines are read for classification only; field ranges always refer to source rows.
(() => {
  "use strict";
  const reply = /^(?:[└┗⤷↳]+|ㄴ(?=\s))\s*\S/u;
  const dots = /^(?:[.·…⋯]\s*)+$/;
  const guide = /^(?:(?:you(?:tube|cube)|유[튜큐]브)\s*)?(?:커뮤니티\s*가이드(?:라인)?|댓글\s*가이드라인).{0,120}(?:댓글|존중|자세히\s*알아보기)|^remember to keep comments respectful/i;
  const videoFooter = /^(?:(?:👍[\uFE0F\p{Emoji_Modifier}]*\s*[\d.,]*\s*[천만억kmb]?\s*(?:개)?\s*[|·]?\s*)?(?:👎[\uFE0F\p{Emoji_Modifier}]*\s*[\d.,]*\s*[|·]?\s*)(?:💬\uFE0F?\s*[\d.,]*|답글(?:\s*[\d.,]+\s*개?)?)|(?:👍\uFE0F?|좋아요)\s*[\d.,]+\s*[천만억kmb]?\s*(?:개)?\s*[|·]?\s*(?:답글|💬)(?:\s*[\d.,]+\s*개?)?)$/iu;
  const views = /^(?:조회\s*수\s*[:：]?\s*[\d.,]+\s*[천만억]?\s*회?|[\d.,]+\s*[천만억]?\s*views?)(?:\s*[•·|∙]?\s*(?:[\d.,]+\s*(?:년|개월|달|주|일|시간|분|초)\s*전|방금\s*전|스트리밍.*|최초\s*공개.*))?$/i;
  const datedVideoViews=s=>views.test(s.trim()) && /회\s*[•·|∙]?\s*(?:[\d.,]+\s*(?:년|개월|달|주|일|시간|분|초)\s*전|방금\s*전)/u.test(s);
  const channel = /^(?:@[\w.\-]+|[A-Z\d][\w .\-]{0,45}\b(?:OFFICIAL|CHANNEL)|[A-Za-z\d_]{3,28})$/i;
  const subscriber = /^(?:구독자\s*[\d.,]+\s*[천만억]?\s*명|[\d.,]+\s*[kmb]?\s*subscribers?)$/i;
  const videoTitle = /(?:[\[(【].+[\])】]|(?:official|performance|fan\s?cam|music\s*video|직캠|뮤직비디오|라이브|MV|티저|트레일러))/i;
  const hashtag = /^#[^\s#]+(?:\s+#[^\s#]+)*$/u;
  const metric=String.raw`\d+(?:[,.]\d+)*(?:\s*[천만억kmb])?\s*(?:회|개)?`;
  const gap=String.raw`\s*[·|]?\s*`;
  const xFooter=new RegExp("^(?:(?:💬|답글)\\s*"+metric+gap+")?(?:🔄|🔁|⇆|↻|리트윗|재게시|재포스트)\\s*"+metric+gap+
    "(?:인용(?:\\s*(?:게시물|트윗))?\\s*"+metric+gap+")?(?:🤍|♡|♥|❤️?|마음(?:에\\s*들어요)?|좋아요)\\s*"+metric+
    "(?:"+gap+"(?:조회|노출)\\s*"+metric+")?$","iu");
  const xControl=/💬|답글|🔄|🔁|⇆|↻|리트윗|재게시|재포스트|인용(?:\s*(?:게시물|트윗))?|🤍|♡|♥|❤️?|마음(?:에\s*들어요)?|좋아요|조회|노출/gu;
  const xValue=/\d+(?:[,.]\d+)*(?:\s*[천만억kmb])?/giu;
  function xReactions(text) {
    if (!xFooter.test(text.trim())) return null;
    const labels=[...text.matchAll(xControl)], values=[...text.matchAll(xValue)];
    if (labels.length!==values.length) return null;
    return labels.map((m,i)=>({label:m[0],start:m.index,value:values[i][0],offset:values[i].index}));
  }
  const instagramLikes = /^(?:좋아요\s*[\d.,]+\s*[천만억]?\s*개|[^\s]{1,40}님\s*외\s*[\d.,]+\s*[천만억]?\s*명이\s*좋아합니다)[.!]?$/;
  const igComments = /^댓글\s*[\d.,]+\s*개\s*(?:모두\s*)?보기$/;
  // A platform control or an explicitly chosen post identifies the platform.
  // In that context the display name may touch the @, or occupy its own row.
  const handle = /^[^@\n]{0,80}@[\p{L}\p{M}\p{N}_][\p{L}\p{M}\p{N}_.-]{0,63}(?:\s*[·•|]\s*(?:[\d.,]+\s*(?:분|시간|일|주|개월|년)\s*전?|\d{1,2}[./]\d{1,2}))?$/u;
  const imagePlaceholders=/^(?:\s*[\[(（【](?:사진|이미지|동영상|영상)(?:\s*\d+)?[\])）】]\s*)+$/u;
  const socialTagLine=/^[#＃][\p{L}\p{N}_]/u;
  const bareAccount=/^[A-Za-z0-9_][A-Za-z0-9_.]{1,39}$/;
  const repost = /^.{1,65}?\s*님이\s*(?:재게시|리트윗|재포스트)(?:함|했습니다)[.!]?$/;
  const speaker = /^(?:[\[【][^\]】]{1,23}[\]】]\s*\S|(?:@?[\p{L}\p{N}_.·\-]{1,20}|나|상대방|아티스트|팬)\s*[:：]\s*\S)/u;
  const self = /^(?:[\[【](?:나|내 메시지|me)[\]】]|(?:나|나의 메시지|내 메시지|me)\s*[:：])/i;
  const clock = /^(?:(?:오늘|어제)\s*)?(?:(?:오전|오후)\s*)?\d{1,2}:\d{2}(?:\s*(?:AM|PM))?$/i;
  const username = /^(?:@?[\p{L}\p{N}_.·\-]{1,20}(?:\s[\p{L}_.·\-]{1,12}){0,2}|\+?[\d][\d() -]{5,18}\d)$/u;
  const nameWithClock = /^.{1,35}\s+(?:(?:오늘|어제)\s*)?(?:(?:오전|오후)\s*)?\d{1,2}:\d{2}$/;
  const senderField = /^(?:보낸\s*(?:사람|이)|발신(?:인|자)|from|수신(?:인|자)|받는\s*(?:사람|이)|to|참조|cc|제목|subject|title|날짜|date|보낸\s*날짜)\s*[:：]/i;
  const callState = /^(?:[☎📞]\uFE0F?\s*)?(수신\s*전화|전화\s*수신(?:\s*중)?|수신\s*중|전화\s*오는\s*중|통화\s*연결\s*중|연결\s*중|발신\s*중|통화\s*중|incoming call|calling|connecting)[.…\s]*$/i;
  const undress = value => value.replace(/^[\[【〈]\s*|\s*[\]】〉]$/gu,"").trim();
  const prose = s=>/^[“‘「『]/u.test(s) || /(?:[었였했렸았]다|것이다|것이었다|것일까|것인가)[.!?…]$/.test(s);
  const platforms = [
    ["인스타 DM",/^(?:인스타(?:그램)?\s*(?:DM|디엠|다이렉트(?:\s*메시지)?)|Instagram\s*(?:DM|direct)|DM|디엠)$/i],
    ["디스코드",/^(?:디스코드|discord)(?:\s*[|·:：#]\s*[^.!?]{1,25})?$/i],
    ["버블",/^(?:디어유\s*)?(?:버블|bubble)(?:\s*(?:메시지|채팅|대화(?:창)?))?$/i],
    ["문자",/^(?:문자(?:\s*(?:메시지|메세지|대화|수신|발신|메시지함))?|SMS|MMS|iMessage|메시지함)$/i],
    ["카톡",/^(?:카카오톡|카톡|KakaoTalk)(?:\s*(?:대화(?:방|창)?|단체방|오픈채팅))?$/i],
    ["인스타그램",/^(?:인스타(?:그램)?|Instagram)(?:\s*(?:피드|게시물|게시글|프로필))?$/i],
    ["X",/^(?:트위터(?:\s*\(X\))?|크위커|twitter|kwikker|X(?:\s*\(트위터\))?)(?:\s*(?:피드|게시물|타임라인|트윗))?$/i],
    ["유튜브",/^(?:유튜브|유큐브|You(?:Tube|Cube))(?:\s*(?:댓글|동영상|영상|채널))?$/i]
  ];
  const isKakaoRoomHeader = s=>s.includes("‹") && /^‹\s*[^‹⋯☰\s][^‹⋯☰\r\n]{0,63}[⋯☰]$/u.test(s.replace(/[\u200b-\u200f\u2060-\u206f\ufeff]/gu,"").trim());
  const platform = s=>isKakaoRoomHeader(s) ? "카톡" : platforms.find(([,pattern])=>pattern.test(undress(s)))?.[0];
  const xPostCache=new WeakMap(),examplePostCache=new WeakMap();
  function xAccountPosts(rows,exampleMode=false) {
    // Only a hand-picked example opts in to alternate metric arrangements.
    const cache=exampleMode ? examplePostCache : xPostCache;
    if (cache.has(rows)) return cache.get(rows);
    const posts=[], accounts=[];
    let hasBody=false, blanks=0;
    for (let i=0;i<rows.length;i++) {
      const row=rows[i], s=row.text.replace(/[\u200B-\u200D\u2060-\u206F\uFEFF]/g,"").trim();
      if (!row.protected && !s && ++blanks<=3) continue;
      const controls=xFooter.test(s) || exampleMode && !!window.BookieEffects?.postReactions?.(s);
      if (accounts.length && controls && hasBody && !row.protected) {
        posts.push({start:accounts[0],end:i,accounts:accounts.slice()});
        accounts.length=0;
      } else if (row.protected || !s || platform(s) || controls || instagramLikes.test(s) ||
          /^(?:마음에\s*들어요|재게시|인용|좋아요|리트윗)\s*[\d.,천만억]+(?:\s*(?:회|개))?$|^(?:작성자|글쓴이)\s*[|:：]|^(?:#\d+|[*＊※]{3,})$/.test(s) ||
          reply.test(s) || igComments.test(s) || guide.test(s) || views.test(s) ||
          (blanks && prose(s))) {
        accounts.length=0;
      } else if (s.includes("@") && handle.test(s) &&
          !/(?:^|\s)[\w.+-]+@[\w-]+(?:\.[\w-]+)+$/.test(s)) {
        if (!hasBody) accounts.length=0;
        accounts.push(i);hasBody=false;
      } else if (accounts.length) hasBody=true;
      blanks=0;
    }
    cache.set(rows,posts);
    return posts;
  }
  const field = (selector,start,end=start)=>({selector,start,end});
  const part = (label,selector,start,end=start)=>({label,start,end,fields:[field(selector,start,end)]});
  function smsPart(text,row) {
    const prefix=/^\s*(?:(?:[\[【]([^\]】:\n：]{1,24})[\]】])\s*(?=\S)|[\[【]?([\p{L}\p{N}_.· -]{1,24})\s*[:：]\s*)(?=\S)/u.exec(text);
    const name=(prefix?.[1] || prefix?.[2] || "").trim();
    const own=/^(?:나|내 메시지|나의 메시지|me)$/i.test(name);
    const fields=[field(".bubble",row)];
    if (name && !own) {
      fields[0].from=prefix[0].length;
      fields.unshift({...field(".name",row),to:prefix[0].length});
    }
    return {label:own ? "내 문자" : "상대 문자",start:row,end:row,fields};
  }
  const messageTemplates = {
    "인스타 DM":{title:["상대 프로필",".igdm-name"],in:["상대 메시지",".igdm-bubble"],out:["내 메시지",".igdm-bubble"]},
    "디스코드":{title:["닉네임과 시각",".dn-name"],in:["메시지 본문",".dc"]},
    "버블":{title:["아티스트 메시지 묶음",".bu_name"],in:["아티스트 메시지",".bg_Ub"],out:["팬 메시지",".bg_Ib span"]},
    "문자":{title:["메시지함 · 상대 이름 포함",".rmsg-recipient"],in:["메시지함 · 본문만",".rmsg-text"],out:["메시지 작성",".rmsg-text"]},
    "카톡":{title:["상단 공지",".ktop-notice"],in:["상대 말풍선 · 이름과 시간",".kbubble"],out:["내 말풍선 · 시간",".kbubble"]}
  };

  window.BookieAutoSocial = function(rows,raw,documents,useTitleOnly=false) {
    const found=[];
    const lines=rows.map(row=>(row.text || "").replace(/[\u200B-\u200D\u2060-\u206F\uFEFF]/g,"").trim());
    const t=i=>lines[i] || "";
    const usable=i=>!!rows[i] && !rows[i].protected;
    const next=(i,step=1)=>{
      let j=i+step;
      while (usable(j) && !t(j) && Math.abs(j-i)<=4) j+=step;
      return usable(j) && t(j) ? j : -1;
    };
    function offer(group,label,start,end,priority,reason,options={}) {
      if (start<0 || end<start || !t(start) || !t(end) || rows.slice(start,end+1).some(row=>row.protected)) return;
      found.push({group,label,start,end,priority,reason,...options});
    }
    // Blanks between identified components belong to the next component.
    // Including them in the field range keeps their original XHTML intact.
    function sequence(group,label,parts,priority,reason) {
      if (!parts.length) return;
      for (let n=1;n<parts.length;n++) {
        const start=parts[n-1].end+1, piece=parts[n];
        if (start>piece.start || lines.slice(start,piece.start).some(Boolean)) return;
        if (start!==piece.start) {
          piece.start=start;
          if (piece.fields) piece.fields[0].start=start;
        }
      }
      offer(group,label,parts[0].start,parts.at(-1).end,priority,reason,{parts});
    }
    // A reaction bar and a reply arrow occur on all three kinds of page.
    // Attribute the thread to the surrounding screen before assigning fields.
    function commentScreens() {
      const news="뉴스",video="유튜브",board="게시판";
      const screens=new Map(),implicit=new Set(),datedScreens=new Set();
      let inDatedVideo=false;
      for (const p of [...(documents || window.BookieAutoDocuments?.(rows) || []),...found]) {
        if (p.selected===false) continue;
        const dated=p.group===video && p.label==="전체형" && rows.slice(p.start,p.end+1).some(r=>datedVideoViews(r.text));
        for (let k=p.start;k<=p.end;k++){
          screens.set(k,p.group);
          if(p.implicitReplies)implicit.add(k);else implicit.delete(k);
          if(dated)datedScreens.add(k);else datedScreens.delete(k);
        }
      }
      const screenAt=k=>screens.has(k) && !(inDatedVideo && implicit.has(k));
      const boardHeader=/^(?:연예|잡담|게시판|커뮤니티|카페|.{1,18}(?:게시판|갤러리|커뮤니티)|(?:제목|게시글|작성자|글쓴이|닉네임)\s*[:：].+|\[(?:제목|작성자|글쓴이)\].+)$/;
      const count=/^(?:💬\s*)?(?:(?:전체|기사|뉴스|영상|동영상|유튜브|게시판)\s*)?댓글(?:\s*(?:수|총))?\s*[:：]?\s*[([]?[\d,.천만]*\s*(?:개|건)?[)\]]?(?:\s*(?:[|·]\s*)?(?:공감순|순공감순|최신순|등록순|추천순|인기순|정렬\s*기준).*)?$/;
      const sort=/^(?:(?:공감순|순공감순|최신순|등록순|추천순|인기순|정렬\s*기준)(?:\s*[·|/]\s*|\s+)?)+$/;
      const newsReaction=/^(?:👍\s*)?(?:순?공감|추천)\s*[\d,.]+\s*(?:[·|/]\s*)?(?:👎\s*)?(?:비공감|비추천)\s*[\d,.]+(?:\s*[·|/]?\s*(?:답글|댓글)\s*[\d,.]+)?$/;
      const newsMeta=/^(?:BEST\s+)?[\p{L}\p{N}_.*-]{1,36}\s*[·| ]\s*(?:20\d{2}[./-]\s*\d{1,2}[./-]\s*\d{1,2}|(?:\d+\s*(?:시간|분|일)\s*전))\b/iu;
      const videoMeta=/^@[\p{L}\p{N}_.-]+(?:\s*[·| ]\s*\d+\s*(?:년|개월|주|일|시간|분)\s*전)?$/u;
      const topMark=/^(?:[-–—]\s*|\(글쓴이\))\S/u;
      const scene=/^#\s*\d+\s*화|^(?:[*＊※]\s*){3,}$|(?:화면|창|휴대폰|핸드폰|앱).{0,15}(?:껐|닫았|꺼졌|덮었|내려놓았|내려놨|닫고|끄고|덮고|내려놓고).{0,50}[다요][.!…]$/;
      const voice=s=>prose(s) || /^[“‘「『"']|^(?:쿵|쾅|철컥|털썩)[.!…]+$/u.test(s) ||
        /(?:[었았였했됐겠렸쳤났]다|이다|한다|는다|있다|없다|때문이다)[.!…](?:[”’])?$/.test(s);
      const source=raw && window.BookieEffects?.sourceLineIndexes?.(rows,raw);
      const gap=(a,b)=>b>a+1 || (source && source[a]>=0 && source[b]>source[a]+1);
      function explicit(s) {
        const h=undress(s),kind=platform(s);
        if (kind) return kind;
        if (/^(?:기사|뉴스|신문\s*기사)(?:\s*(?:댓글(?:\s*창)?|독자\s*의견))?$/i.test(h) || /^기사\s*댓글(?:\s|[(\d]|$)/.test(h)) return news;
        if (/^(?:동?영상|유튜브|유큐브)\s*댓글(?:\s|[(\d]|$)/.test(h)) return video;
        if (boardHeader.test(h) || /^게시판\s*댓글/.test(h)) return board;
        if (/^(?:X|인스타(?:그램)?|트위터|카톡|블로그)\s*댓글/.test(h)) return "기타";
        return null;
      }
      function narratorCue(s) {
        if (!/댓글|답글/.test(s) || /^(?:[-–—└⤷ㄴ“‘「『"'])/.test(s)) return "";
        const cues=[
          [video,/(?:동영상|영상|직캠|뮤직비디오|유[튜큐]브|You(?:Tube|Cube))(?:에|의|에는|에도|에서|마다|의\s*아래에?|을\s*보고)?\s*(?:달린\s*|밑의?\s*|아래의?\s*)?댓글/i],
          [news,/(?:뉴스|기사)(?:에|의|에는|에서|마다)?\s*(?:달린\s*|밑의?\s*|아래의?\s*)?댓글/],
          [board,/(?:게시판|게시글|커뮤니티|카페\s*글)(?:에|의|에는|에서|마다)?\s*(?:달린\s*|밑의?\s*|아래의?\s*)?댓글/]
        ];
        return cues.find(([,re])=>re.test(s))?.[0] || "";
      }
      function plausible(s) {
        return !!s && !scene.test(s) && !explicit(s) && !guide.test(s) && !count.test(s) &&
          !sort.test(s) && !videoFooter.test(s) && !newsReaction.test(s) && !narratorCue(s);
      }
      function linkedBody(i) {
        let j=i;
        // Unmarked comments sometimes run for several lines before an actual
        // reply. A paragraph break, another screen or narration ends this run.
        for (let n=0;n<5 && j>=0;n++) {
          if (!plausible(t(j)) || voice(t(j)) || screenAt(j)) return false;
          const k=next(j);
          if (k<0 || gap(j,k)) return false;
          if (reply.test(t(k)) || videoFooter.test(t(k)) || newsReaction.test(t(k))) return true;
          j=k;
        }
        return false;
      }
      // Some novels interleave a narrated video with short runs of unmarked
      // viewer reactions. Require conversational evidence within the original
      // contiguous lines; adjacent lyrics or several ordinary paragraphs do
      // not become comments merely because a video was mentioned earlier.
      function reactionRun(start) {
        let end=-1,signals=0,stamp=false,size=0;
        for (let j=start;j>=0 && size<12;j=next(j)) {
          const s=t(j);
          if (end>=0 && gap(end,j) || s.length>220 || screenAt(j) || !plausible(s) || voice(s) || reply.test(s)) break;
          if (/[ㅋㅎㅠㅜㄷ]{2,}|[!?？!！]{2,}|(?:아니|와|헐|대박)\s|(?:인가요|거임|같음|실화|ㄹㅇ|미쳤네|같은데요)[.?!;~]*$/.test(s)) signals++;
          if (/(?:^|\s)\d{1,2}:[0-5]\d(?=\s|$)/.test(s)) stamp=true;
          end=j;size++;
        }
        return size>=2 && (signals>=2 || signals && stamp) ? end : -1;
      }
      let owner="",age=0;
      for (let start=0;start<rows.length;start++) {
        const s=t(start);
        if (!usable(start) || scene.test(s)) {owner="";inDatedVideo=false;continue;}
        if (!s) continue;
        if (owner===video && /영상\s*속|(?:그|해당)\s*영상|유[튜큐]브\s*공식\s*계정/.test(s) && voice(s)) age=0;
        if (++age>24) {owner="";inDatedVideo=false;}
        if (screenAt(start)) {owner=screens.get(start);inDatedVideo=datedScreens.has(start);age=0;continue;}
        const h=explicit(s),intro=narratorCue(s);
        const boardCue=inDatedVideo ? /(?:커뮤니티|게시판|핫글)(?:에서|으로|에|을|를|로|의)?\s*.{0,18}(?:열었|열어|열고|넘어|보러|들어|접속|확인)/u.test(s) :
          /커뮤니티|게시판|핫글/.test(s) && /(?:열|넘|보|들어|접속|확인)/.test(s);
        if (boardCue && !topMark.test(s)){owner=board;age=0;}
        if (h || intro) {owner=h || intro;age=0;}
        if(owner!==video)inDatedVideo=false;
        const isGuide=guide.test(s);
        if (isGuide && (!owner || /^(?:you(?:tube|cube)|유[튜큐]브)\s*/i.test(s))) owner=video;
        if (!owner && count.test(undress(s)) && /(?:공감순|순공감순)/.test(s+" "+t(next(start))) &&
            [next(start),next(next(start))].some(k=>k>=0 && (newsMeta.test(t(k)) || /^BEST$/i.test(t(k))))) owner=news;
        if (owner!==video && owner!==news) continue;
        const isNews=owner===news, nextRow=next(start), f=isNews ? ".news-comment-text" : ".wcc";
        const isHeader=count.test(undress(s)) || isGuide;
        const isFooter=v=>videoFooter.test(v) || (isNews && newsReaction.test(v));
        const meta=isNews ? newsMeta : videoMeta;
        const reactionsEnd=!isNews && !isHeader && !h && !intro ? reactionRun(start) : -1;
        if (!isHeader && (h || intro || !plausible(s) || !(topMark.test(s) || reply.test(s) || meta.test(s) ||
          isFooter(t(nextRow)) || linkedBody(start) || reactionsEnd>=start))) continue;
        const parts=[];
        if (isHeader) parts.push(part(isNews?"댓글 수와 정렬":"댓글 수만",isNews?".news-comment-count":".wcount",start));
        let i=isHeader ? nextRow : start, comments=0;
        while (i>=0 && !screenAt(i) && !scene.test(t(i))) {
          const value=t(i);
          if (sort.test(value) && isHeader && !comments) {
            parts.push(part(isNews?"댓글 수와 정렬":"댓글 수만",isNews?".news-comment-sort":".wcount",i));i=next(i);continue;
          }
          if (!plausible(value)) break;
          const isReply=reply.test(value),fields=[];
          let body=i;
          const briefName=x=>/^[\p{L}\p{N}_.*-]{1,20}$/u.test(x);
          const nameRow=/^BEST$/i.test(value) ? next(i) : i;
          const stamp=next(nameRow);
          const dateRow=isNews && nameRow>=0 && briefName(t(nameRow).replace(/^[⤷↳└]\s*/,"")) &&
            /^20\d{2}[./-]\s*\d{1,2}[./-]\s*\d{1,2}(?:[.\s]+(?:오[전후]\s*)?\d{1,2}:\d{2})?[.]?$/.test(t(stamp));
          if (dateRow && next(stamp)>=0 && !screenAt(next(stamp)) && plausible(t(next(stamp)))) {
            if (nameRow!==i) fields.push(field(".news-comment-best",i,nameRow-1));
            fields.push(field(".news-comment-name",nameRow,stamp-1),field(".news-comment-date",stamp,next(stamp)-1));
            body=next(stamp);
          } else if ((meta.test(value) || (isNews && isReply && briefName(value.replace(/^[⤷↳└]\s*/,"")))) &&
            next(i)>=0 && plausible(t(next(i))) && !screenAt(next(i)) && !reply.test(t(next(i))) && !voice(t(next(i)))) {
            body=next(i);
            if (isNews) fields.push(field(".news-comment-meta",i,body-1));
          }
          let end=body,after=next(body);
          const hasFooter=isFooter(t(after)), marked=isReply || topMark.test(value);
          const plain=i<=reactionsEnd || (isHeader && !voice(value) && !gap(parts.at(-1)?.end ?? i,i)) || linkedBody(i);
          if (!marked && !hasFooter && body===i && !plain) break;
          if (!marked && !hasFooter && dots.test(value) && !(reply.test(t(after)) || linkedBody(i))) break;
          if (!marked && !hasFooter && parts.length && gap(parts.at(-1).end,i) && body===i && !linkedBody(i)) break;
          fields.push(field(f,isNews ? body : i,hasFooter ? after-1 : body));
          if (hasFooter) {
            fields.push(field(isNews?".news-comment-reactions":".wcf",after));end=after;
          }
          const label=isNews ? (isReply?"답글":"댓글 한 개") : hasFooter ? "댓글 본문 + 반응" : isReply ? "대댓글만" : "댓글만";
          parts.push({label,start:i,end,fields});comments++;
          i=next(end);
        }
        if (!parts.length) continue;
        sequence(owner,isNews?"댓글 묶음":"댓글 + 안내문",parts,98,isNews?"기사와 연결된 댓글·답글 구간이에요.":"영상 화면과 연결된 댓글·답글 구간이에요.");
        start=parts.at(-1).end;age=0;
      }
    }
    function videoInfo(i) {
      const a=next(i,-1), b=next(i);
      if (a<0 || !t(a) || prose(t(a)) || t(a).length>260 || senderField.test(t(a))) return;
      if (!(datedVideoViews(t(i)) ||
            platform(t(next(a,-1)))==="유튜브" || subscriber.test(t(b)) || videoTitle.test(t(a)) && !/^\[(?:단독|속보|종합|뉴스)\]/.test(t(a)) && (hashtag.test(t(b)) || channel.test(t(b))))) return;
      const fields=[field(".wn",a,i-1),field(".wm",i)];
      let end=i;
      function take(selector,predicate) {
        const row=next(end);
        if (row<0 || !predicate(t(row),row)) return;
        fields.push(field(selector,end+1,row));end=row;
      }
      take(".wtag",s=>hashtag.test(s));
      take(".wcnm",(s,j)=>channel.test(s) || s.length<=55 && !prose(s) && subscriber.test(t(next(j))));
      take(".wcs",s=>subscriber.test(s));
      take(".wsubscribe",s=>/^(?:구독(?:\s*중)?|subscribe(?:d)?)$/i.test(s));
      offer("유튜브","전체형",a,end,92,"영상 제목과 조회 수·업로드 정보를 찾았어요.",{fields});
    }
    const xButtons=[/^❐(?:\s*[\d,.천만억]+)?$/,/^⇆(?:\s*[\d,.천만억]+)?$/,/^[♡🤍](?:\s*[\d,.천만억]+)?$/u,/^⛉$/,/^➤$/];
    const xPostsByEnd=new Map(xAccountPosts(rows).map(post=>[post.end,post]));
    function socialPost(i,group,end) {
      const x=group==="X", parts=[];
      const post=x && xPostsByEnd.get(i);
      if (post && post.accounts.length>1) {
        for (const [index,header] of post.accounts.entries()) {
          const bodyEnd=(post.accounts[index+1] ?? i)-1;
          parts.push(part("계정 헤더",".sns-name",header),part("게시문",".sns-content",header+1,bodyEnd));
        }
        parts.push(part("반응 버튼",".sns-actions",i,end));
        sequence("X","전체형",parts,106,"계정별 게시문 뒤에 하나의 재게시 반응 줄이 있어요.");
        return;
      }
      let a=-1, first=-1, marker=-1, thread=-1;
      for (let j=next(i,-1);j>=0 && i-j<=38;j=next(j,-1)) {
        const s=t(j), format=platform(s);
        if (x && /^[┃│┆•]$/.test(s)) {thread=j;continue;}
        if ((format && format!==group) || xFooter.test(s) || xButtons[0].test(s) || xButtons[4].test(s) ||
            guide.test(s) || views.test(s) || instagramLikes.test(s)) break;
        if (format===group) {marker=j;break;}
        if (a<0 && (handle.test(s) && !reply.test(s) || (x && repost.test(s)) ||
            !x && bareAccount.test(s) && (imagePlaceholders.test(t(next(j))) || platform(t(next(j,-1)))===group))) {a=j;continue;}
        if (a>=0) {
          if (t(a).startsWith("@") && next(a,-1)===j && !prose(s) && s.length<=42 && !/[.!?。]$/.test(s)) first=j;
          break;
        }
      }
      if (a>=0 && first<0) first=a;
      if (first>=0 && platform(t(next(first,-1)))===group) marker=next(first,-1);
      if (marker>=0 && (first<0 || marker<first)) first=marker;
      const bodyStart=first<0 ? (thread>=0 ? thread : next(i,-1)) : Math.max(a,first)+1;
      if (!x && first<0 && !(hashtag.test(t(bodyStart)) || igComments.test(t(next(i))))) {
        offer(group,"좋아요 수",i,i,83,"인스타그램 좋아요 수 표시를 찾았어요.");return;
      }
      if (first>=0) parts.push(part(x?"계정 헤더":"프로필 헤더",".sns-name",first,Math.max(a,first)));
      if (bodyStart>=0 && bodyStart<i && (first>=0 || !prose(t(bodyStart)))) {
        const photo=first>=0 && !x ? next(Math.max(a,first)) : -1;
        const hasPhoto=photo>=0 && photo<i && imagePlaceholders.test(t(photo));
        if (hasPhoto) parts.push(part("사진 영역",".sns-media",bodyStart,photo));
        const content=hasPhoto ? photo+1 : bodyStart;
        if (content<i) parts.push(thread>=0 && first<0 ? part("스레드 글 한 개",".sns-thread-item",content,i-1) : part("게시문",".sns-content",content,i-1));
      }
      parts.push(part(x?"반응 버튼":"좋아요 수",x?".sns-actions":".sns-meta",i,end));
      let k=next(end);
      if (!x && first>=0 && k>=0 && !igComments.test(t(k)) && !reply.test(t(k))) {
        // A feed may put likes before its caption, matching the reference
        // layout. A hashtag line or comment control confirms its boundary.
        let captionEnd=-1;
        for (let j=k;j>=0 && j-k<=32;j=next(j)) {
          if (platform(t(j)) || xFooter.test(t(j)) || instagramLikes.test(t(j)) || reply.test(t(j)) || handle.test(t(j))) break;
          if (igComments.test(t(j))) {if (j!==k) captionEnd=next(j,-1);break;}
          if (socialTagLine.test(t(j))) {captionEnd=j;while(socialTagLine.test(t(next(captionEnd)))) captionEnd=next(captionEnd);break;}
          if (prose(t(j))) break;
        }
        if (captionEnd>=k) {parts.push(part("게시문",".sns-content",k,captionEnd));k=next(captionEnd);}
      }
      if (!x && igComments.test(t(k))) {parts.push(part("댓글 수",".sns-comment-count",k));k=next(k);}
      while (k>=0 && reply.test(t(k))) {
        parts.push(part(x?"답글 한 개":"댓글 한 개",".sns-comment",k));k=next(k);
      }
      sequence(group,"전체형",parts,x?97:94,"계정·게시문에 붙은 플랫폼 고유 반응 표시를 찾았어요.");
    }

    // An explicit platform heading and an account or caption label can identify
    // a post without counts. Only extend to another unambiguous social control.
    function labelledPost(i,group) {
      const j=next(i);
      if (j<0) return;
      const x=group==="X", after=next(j);
      const separate=!handle.test(t(j)) && !prose(t(j)) && t(j).length<=80 && t(after).startsWith("@") && handle.test(t(after));
      const account=separate || handle.test(t(j)) || !x && bareAccount.test(t(j)) || /^(?:계정|작성자|아이디)\s*[:：]\s*\S/.test(t(j));
      const caption=/^(?:게시(?:글|물|문)|캡션|트윗|포스트|본문)\s*[:：]\s*\S/;
      if (!account && !caption.test(t(j))) return;
      const headEnd=separate ? after : account ? j : i;
      const pieces=[part(x?"계정 헤더":"프로필 헤더",".sns-name",i,headEnd)];
      const body=account ? next(headEnd) : j;
      if (body<0 || platform(t(body)) || xFooter.test(t(body)) || instagramLikes.test(t(body)) || prose(t(body))) return;
      pieces.push(part("게시문",".sns-content",body));
      let k=next(body);
      for (let scan=k;scan>=0 && scan-body<=32;scan=next(scan)) {
        if (platform(t(scan)) || handle.test(t(scan)) || xFooter.test(t(scan)) || instagramLikes.test(t(scan)) ||
            igComments.test(t(scan)) || reply.test(t(scan)) || prose(t(scan))) break;
        if (!socialTagLine.test(t(scan))) continue;
        let end=scan;
        while (socialTagLine.test(t(next(end)))) end=next(end);
        pieces.at(-1).end=end;pieces.at(-1).fields[0].end=end;k=next(end);break;
      }
      if (!x && igComments.test(t(k))) pieces.push(part("댓글 수",".sns-comment-count",k));
      sequence(group,"전체형",pieces,86,"플랫폼명과 계정·게시문 표식을 찾았어요.");
    }

    // Instagram captions with no like count can still have a photo carousel
    // and a hashtag footer. Neither an isolated account nor a hashtag suffices.
    function instagramPhotos(i) {
      const identity=next(i,-1);
      if (identity<0 || !(handle.test(t(identity)) || bareAccount.test(t(identity)))) return;
      let first=identity;
      const prev=next(identity,-1);
      if (t(identity).startsWith("@") && prev>=0 && !platform(t(prev)) && !prose(t(prev)) && t(prev).length<=42 && !/[.!?。]$/.test(t(prev))) first=prev;
      const heading=next(first,-1);
      if (platform(t(heading))==="인스타그램") first=heading;
      const body=next(i);
      for (let j=body;j>=0 && j-i<=40;j=next(j)) {
        if (platform(t(j)) || handle.test(t(j)) || xFooter.test(t(j)) || instagramLikes.test(t(j)) || imagePlaceholders.test(t(j))) break;
        if (!socialTagLine.test(t(j))) continue;
        let end=j;
        while (socialTagLine.test(t(next(end)))) end=next(end);
        sequence("인스타그램","전체형",[part("프로필 헤더",".sns-name",first,identity),part("사진 영역",".sns-media",i),
          part("게시문",".sns-content",body,end)],92,"계정 뒤의 사진 영역과 해시태그가 붙은 게시문을 찾았어요.");
        break;
      }
    }

    function videoControl(i) {
      const s=undress(t(i)), previous=next(i,-1);
      if (subscriber.test(s)) {
        const name=previous>=0 && (username.test(t(previous)) || channel.test(t(previous))) && !prose(t(previous));
        const fields=name ? [field(".wcnm",previous,i-1),field(".wcs",i)] : [field(".wcs",i)];
        const j=next(i), button=/^(?:구독(?:\s*중)?|subscribe(?:d)?)$/i.test(t(j));
        if (button) fields.push(field(".wsubscribe",i+1,j));
        offer("유튜브","채널 정보",name?previous:i,button?j:i,90,"채널의 구독자 수 표시를 찾았어요.",{fields});
      } else if (/^[\d.,]+\s*[천만억]?\s*명(?:이)?\s*(?:시청\s*중|시청하고\s*있습니다)[.!]?$/.test(s)) {
        const badge=previous>=0 && /^(?:[●🔴]\s*)?(?:실시간|생방송|라이브|LIVE)$/i.test(undress(t(previous)));
        const fields=badge ? [field(".wbadge",previous,i-1),field(".wm",i)] : [field(".wm",i)];
        offer("유튜브","실시간 영상",badge?previous:i,i,badge?95:82,"실시간 시청 인원 표시를 찾았어요.",{fields});
      } else if (/^(?:\d{1,2}:)?\d{2}:\d{2}[,.]\d{3}\s*-->\s*(?:\d{1,2}:)?\d{2}:\d{2}[,.]\d{3}$/.test(s)) {
        const j=next(i);
        if (j>=0 && !/-->/.test(t(j))) offer("유튜브","자막만",i,j,93,"영상 자막의 시작·종료 타임코드를 찾았어요.",{fields:[field(".ytcaption-line",i,j)]});
      }
    }

    let sourceLines;
    function roomSpacing(a,b) {
      return sourceLines[a]>=0 && sourceLines[b]>=0 ? sourceLines[b]-sourceLines[a] : b-a;
    }
    function chatScreen(i,group) {
      const tpl=messageTemplates[group], parts=group==="문자" ? [] : [part(...tpl.title,i)];
      const room=group==="카톡" && isKakaoRoomHeader(t(i));
      let j=next(i), previous=i, allowMessage=true, hasMessage=false;
      if (room && j>=0) sourceLines ??= window.BookieEffects.sourceLineIndexes(rows,raw);
      const spacing=room && j>=0 ? Math.min(3,roomSpacing(i,j)) : 0;
      while (j>=0 && (room || j-i<=120)) {
        const s=t(j);
        if (platform(s) || guide.test(s) || xFooter.test(s) || views.test(s) || senderField.test(s)) break;
        if (room && (roomSpacing(previous,j)>spacing || /^(?:[“‘「『"]|#\d|[◈◇◆]{1,2}[─━]|[⤷└↳])/.test(s) ||
            handle.test(s) || !speaker.test(s) && window.BookieEffects.isNarration(s))) break;
        const j2=next(j);
        if (group==="인스타 DM" && /^(?:읽음|읽었습니다|seen)(?:\s*·\s*.+)?$/i.test(s)) {
          parts.push(part("읽음 표시",".igdm-seen",j));allowMessage=false;
        } else if (group==="인스타 DM" && /^(?:메시지 보내기|메시지 입력)[. …]*$/.test(s)) {
          parts.push(part("메시지 입력창",".igdm-placeholder",j));break;
        } else if (group==="인스타 DM" && /^(?:♡|♥|❤️)\s*\d+$/u.test(s)) {
          parts.push(part("메시지 반응",".igdm-reaction",j));
        } else if (group==="인스타 DM" && clock.test(s)) {
          parts.push(part("날짜 구분",".igdm-day",j));allowMessage=true;
        } else if (group==="디스코드" && (nameWithClock.test(s) || username.test(s) && clock.test(t(j2)))) {
          const fields=[field(".dn-name",j)];
          if (!nameWithClock.test(s)) {fields.push(field(".dn-time",j+1,j2));}
          parts.push({label:"닉네임과 시각",start:j,end:fields.at(-1).end,fields});
          j=fields.at(-1).end;allowMessage=true;
        } else if (group==="카톡" && /^.{1,30}님이 (?:채팅방을 |대화방을 )?(?:나갔습니다|퇴장했습니다)[.!]?$/.test(s)) {
          parts.push(part("퇴장 알림",".knoce",j));
        } else if (group==="문자" && allowMessage && username.test(s) && !clock.test(s) && j2>=0 &&
            !platform(t(j2)) && !speaker.test(t(j2)) && !prose(t(j2))) {
          const own=/^(?:나|me)$/i.test(s);
          parts.push({label:own ? "내 문자" : "상대 문자",start:j,end:j2,fields:own ?
            [field(".bubble",j,j2)] : [field(".name",j),field(".bubble",j+1,j2)]});
          j=j2;hasMessage=true;allowMessage=false;
        } else if (speaker.test(s) || group==="문자" && /^\[[^\]:：]{1,22}[:：]/u.test(s) || room || allowMessage && !prose(s) && s.length<=350) {
          const outgoing=self.test(s) || group==="버블" && /^(?:팬|\[팬\])\s*[:：]/.test(s);
          parts.push(group==="문자" ? smsPart(rows[j].text,j) : part(...(outgoing && tpl.out || tpl.in),j));
          hasMessage=true;allowMessage=false;
        } else break;
        previous=j;j=next(j);
      }
      if (hasMessage) sequence(group,"대화 전체",parts,room ? 104 : 94,room ? "카톡 대화방 머리말과 이어지는 메시지를 찾았어요." : "대화 화면의 플랫폼명과 메시지 구성을 찾았어요.");
    }
    const mailHeader=/^(?:새(?:로운)?\s*(?:메일|이메일)|받은\s*메일|(?:e-?mail|이메일|메일)\s*(?:수신|내용)?|inbox)$/i;
    const mailEnd=/^(?:보내기|답장(?:하기)?|전달하기|메일\s*끝|끝인사\s*[:：].+|감사합니다[.!]?|.{1,25}\s+(?:드림|올림|배상)[.!]?|best regards[,]?)$/i;
    const mailForward=/^[-–—]+\s*(?:forwarded message|전달된 메시지|원본 메시지)\s*[-–—]+$/i;
    function mail(i) {
      const marked=mailHeader.test(undress(t(i)));
      let start=i, headers=0, j=marked?next(i):i, lastHeader=marked?i:-1;
      if (marked) {
        const unread=/^[﹀⌄∨]$/.test(t(j)) ? next(j) : j;
        if (/^(?:읽지\s*않은|새)\s*(?:이?메일|편지)\s*[:：]?\s*[\d.,]+\s*(?:건|개|통)?$/.test(t(unread))) {
          const subject=next(unread), symbol=next(i,-1);
          if (/^[✉📧📨]\uFE0F?$/u.test(t(symbol))) start=symbol;
          if (/^(?:FW|FWD|RE|제목)\s*[:：]\s*\S/i.test(t(subject))) {
            offer("이메일","목록 한 줄",start,subject,96,"메일함의 읽지 않은 메일 수와 제목을 찾았어요.",{fields:[
              field(".ms-name",start,subject-1),field(".ms-item > p:nth-child(2)",subject)]});
            return subject;
          }
          offer("이메일","제목",start,unread,90,"메일함의 읽지 않은 메일 수를 찾았어요.",{fields:[field(".mail-title",start,unread)]});
          return unread;
        }
      }
      while (j>=0 && j-i<22 && senderField.test(t(j))) {headers++;lastHeader=j;j=next(j);}
      const dateStamp=/^(?:[\dX]{2,4}[./-]\s*){2}[\dX]{2,4}[.]?$/i;
      if (marked && headers===0 && username.test(t(j))) {
        let stamp=next(j);
        if (/^[﹀⌄∨]$/.test(t(stamp))) stamp=next(stamp);
        if (dateStamp.test(t(stamp))) {lastHeader=stamp;headers=1;j=next(stamp);}
      }
      if (headers<(marked?1:2)) return -1;
      if(!marked && !rows.slice(start,lastHeader+1).some(r=>/^(?:From|To|발신|수신|보낸|받는|보내는|받은)/i.test(r.text.trim())))return -1;
      let end=lastHeader;
      // Without an explicit end affordance the reliable range is the observed
      // header. Never claim unknown adjacent paragraphs as the email body.
      for (let k=j;k>=0 && k-i<=65;k=next(k)) {
        if (mailEnd.test(t(k))) {end=k;break;}
        if (mailHeader.test(undress(t(k))) || platform(t(k)) || guide.test(t(k)) || (prose(t(k)) && !mailForward.test(t(k)))) break;
      }
      if (end<start) return -1;
      const fields=[field(".mail_head",start,lastHeader)];
      if (end>lastHeader) fields.push(field(".mail_body",lastHeader+1,end));
      offer("이메일",end>lastHeader?"메일 헤더와 본문":"보낸 사람·받는 사람·제목·날짜",start,end,96,"메일 머리글과 발신·수신 정보를 찾았어요.",{fields});
      return end;
    }
    function telephone(i) {
      const state=undress(t(i)), previous=next(i,-1), following=next(i);
      const caller=j=>j>=0 && (username.test(t(j)) || /^(?:발신자|발신|수신자|연락처)\s*[:：]\s*\S+/.test(t(j))) && !prose(t(j)) && !platform(t(j)) && !callState.test(undress(t(j)));
      const taggedCaller=j=>/^(?:발신자|발신|수신자|연락처)\s*[:：]/.test(t(j));
      if (caller(previous) && (!taggedCaller(following) || taggedCaller(previous))) {
        const ringing=!/연결|발신|calling|connecting/i.test(state), label=ringing?"작은 수신 화면":"연결 중";
        offer("전화·통화",label,previous,i,94,"연락처 이름과 통화 상태가 붙어 있어요.",{fields:[
          field(ringing?".call-name":".calltone-name",previous,i-1),field(ringing?".call-status":".calltone-status",i)]});
      } else if (caller(following)) {
        offer("전화·통화","큰 수신 화면",i,following,94,"수신 표시 뒤의 발신자 이름을 찾았어요.",{fields:[field(".call_status",i,following-1),field(".call_name",following)]});
      } else if (/전화|통화|incoming call/i.test(state)) {
        offer("전화·통화","큰 수신 화면",i,i,82,"독립된 통화 상태 표시를 찾았어요.",{fields:[field(".call_status",i)]});
      }
    }
    let mailThrough=-1;
    for (let i=0;i<rows.length;i++) {
      const s=t(i);if (!s || !usable(i)) continue;
      const normalized=undress(s), kind=platform(s), following=next(i);
      // A repeated account/body sequence establishes a feed. Without a
      // platform-specific clue keep the choice between X and Instagram open.
      if (/^[^@\s][^@]{0,45}\s+@[\w.]{2,35}$/.test(s) && following>=0 && !handle.test(t(following)) && !platform(t(following))) {
        const previous=next(i,-1),ahead=next(following),previousHeader=previous>=0?next(previous,-1):-1;
        const account=k=>k>=0 && /^[^@\s][^@]{0,45}\s+@[\w.]{2,35}$/.test(t(k));
        const context=[previousHeader,previous,ahead,ahead>=0?next(ahead):-1].filter(k=>k>=0);
        const owner=context.map(k=>platform(t(k))).find(g=>g==="X" || g==="인스타그램");
        if(owner || account(ahead) || account(previousHeader)){
          const group=owner || "X";
          const head=part(group==="X"?"계정 헤더":"프로필 헤더",".sns-name",i);
          const body=part("게시문",".sns-content",following);
          offer(group,"전체형",i,following,84,owner?"매체와 계정 뒤의 게시문을 찾았어요.":"SNS 계정과 게시문을 찾았어요. X 또는 인스타그램인지 확인해 주세요.",
            {parts:[head,body],selected:!!owner});
        }
      }
      if (views.test(s)) videoInfo(i);
      // A standalone title with an explicit video heading uses the title
      // layout. Richer video cards still take precedence when views follow.
      if (useTitleOnly && kind==="유튜브" && !/댓글|채널/.test(normalized) && following>=0 && following-i<=2 &&
          (typeof useTitleOnly!=="function" || useTitleOnly(following)) &&
          !views.test(t(next(following))) && t(following).length<=260 && !prose(t(following)) &&
          /^(?:(?:영상\s*)?제목\s*[:：]\s*\S|[\[【](?:공식\s*)?(?:직캠|뮤직비디오|MV|티저|트레일러|OFFICIAL)[\]】]\s*\S)/i.test(t(following))) {
        offer("유튜브","영상 + 제목",following,following,85,"유튜브 표지 다음에 영상 제목이 있어요.",{fields:[field(".wn",following)]});
      }
      videoControl(i);
      if (xFooter.test(s)) socialPost(i,"X",i);
      if (xButtons[0].test(s)) {
        let j=i;
        if (xButtons.slice(1).every(re=>{j=next(j);return re.test(t(j));})) socialPost(i,"X",j);
      }
      if (instagramLikes.test(s)) socialPost(i,"인스타그램",i);
      if (imagePlaceholders.test(s)) instagramPhotos(i);
      if (kind==="X" || kind==="인스타그램") labelledPost(i,kind);
      if (kind && messageTemplates[kind]) chatScreen(i,kind);
      if (i>mailThrough && (mailHeader.test(normalized) || senderField.test(s))) mailThrough=mail(i);
      if (callState.test(normalized)) telephone(i);
      if (/^\[(?:Web|국제|국외)\s*발신\]/i.test(s)) {
        const end=/\]\s*\S/.test(s) || following<0 || prose(t(following)) ? i : following;
        offer("문자","상대 문자",i,end,95,"문자 발신 표식을 찾았어요.",{fields:[field(".bubble",i,end)]});
      }
      if (/^.{1,32}님이 (?:채팅방을 |대화방을 )?(?:나갔습니다|퇴장했습니다)[.!]?$/.test(s)) {
        offer("카톡","퇴장 알림",i,i,90,"채팅방 퇴장 문구를 찾았어요.");
      }
      if (/^(?:이 |해당 )?(?:동영상|영상)(?:은|을|이)?\s*(?:더 이상 (?:볼|시청할) 수 없(?:습니다|어요)|사용할 수 없(?:습니다|어요)|삭제되었습니다|비공개입니다)[.!]?$/.test(normalized)) {
        offer("유튜브","사용할 수 없는 영상",i,i,94,"영상 재생 상태 표시를 찾았어요.",{fields:[field(".wstate",i)]});
      }
    }
    commentScreens();
    return found;
  };
  Object.assign(window.BookieAutoSocial,{smsPart,handle,platform,isKakaoRoomHeader,datedVideoViews,imagePlaceholders,xFooter,xAccountPosts,xReactions,xValue,instagramLikes,igComments,reply});
})();
