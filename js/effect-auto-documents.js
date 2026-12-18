// Recognize document screens from manuscript text. Each index returned by
// a rule still names an original paragraph, including any intervening blanks.
(function () {
  "use strict";
  const line = row => row.text.replace(/[\u200b-\u200f\u2060-\u206f\ufeff]/g,"").trim();
  const bare = value => value.replace(/^[【［[]\s*(.*?)\s*[\]】］]$/u,"$1").trim();
  const heading = (value,re) => re.test(bare(value));
  const dialogue = /^[“‘「『"']|^(?:\*[\s*]*){3,}$/;
  const prose = /(?:[했봤왔갔받줬됐였않있없였]다|[었았였겠]다|이었다|였다|했다|한다|는다|인가|일까)[.!?…]?[”’」]?$/u;
  const shortTitle = value => value && value.length<=85 && !dialogue.test(value) && !prose.test(value);
  const phone = /(?:^|[^\d])(?:\+82[- ]?|0)(?:\d{1,3})[- )]+[\dXx*]{3,4}[- ][\dXx*]{4}(?:\s|$)/;
  const date = /(?:20[\dXx]{2}[.\/-]\s*\d{1,2}[.\/-]\s*\d{1,2}|\d{1,2}월\s*\d{1,2}일)/;
  const clock = /(?:^|\s)(?:(?:오전|오후|AM|PM)\s*)?\d{1,2}:\d{2}(?:$|\s)/i;
  const listItem = /^(?:[-–•●▪☑☐✓✔]|\d+[.)])\s*\S/;
  const memberField = /^(?:본명|출생|생년월일|나이|신체|국적|가족|학력|종교|등급|계통|분류|장르|리더|소속(?:사| 그룹)?|유통사|팬덤|링크|데뷔(?:일| 음반)?|포지션|상징색|별명|MBTI|특기|취미|서명|팬\s*사인|직업|병역|활동\s*기간|그룹\s*경력)$/i;
  const wikiHeading = /^(?:[∨▼▾▷▸]\s*)?\d+(?:\.\d+)*\.\s*\S.{0,65}$/;
  const wikiHeader = /^(?:(?:나무|풀잎|리브레|위키백과|[A-Za-z가-힣]{1,12})\s*위키|위키백과|(?:[a-z]+\s+)?wikipedia)(?:\s*[:：|│]\s*.{1,40})?$/i;
  const byline = /^(?:(?:[\[【(][^\]】)]{2,45}[\]】)]\s*)?[\p{L}]{2,12}(?:\s+[\p{L}]{2,12})?\s*(?:기자|특파원|기고(?=\s*(?:$|[·|(])))(?:$|[\s·|(][^。]{0,85}$)|(?:입력|수정)\s*(?:20[\dXx]{2}[.\/-]|\d{1,2}월)|[\[(][^\])]{1,35}(?:기자|특파원)[\])])/u;
  const newsHeadline = /^(?:\[(?:단독|속보|종합|특종|포토|인터뷰|뉴스|사설|기획)\]|(?:단독|속보|헤드라인)\s*[:：])\s*\S/;
  const field = (selector,start,end=start) => ({selector,start,end});
  const part = (label,start,end=start,fields) => ({label,start,end,...(fields && {fields})});

  function scan(texts,originals,indices) {
    const proposals=[];
    const v = n => texts[n] || "";
    function run(i,test) {
      let j=i;
      while (j<texts.length && test(texts[j],j)) j++;
      return j-1;
    }
    function at(group,label,start,end,priority,reason,extra) {
      if (end>=start && end<texts.length) proposals.push({group,label,start,end,priority,reason,...extra});
      return end;
    }
    // Each capture owns its following delimiter so the cells concatenate to
    // the exact input. Offsets use the untrimmed paragraph's UTF-16 indices.
    function columns(row,pattern,selectors) {
      const match=pattern.exec(originals[row]);
      if (!match || match[0].length!==originals[row].length) return null;
      let from=0;
      return selectors.map((selector,n)=>{
        const to=from+match[n+1].length, cell={selector,start:row,end:row,from,to};
        from=to;
        return cell;
      });
    }
    // An explicit end mark lets document paragraphs contain ordinary prose.
    // Without one accept the first payload paragraph and distinctive fields.
    const endTag = /^(?:\[\/[^\]]+\]|【\/[^】]+】|\[(?:끝|(?:기사|메모|편지|일기|블로그|방송|본문|박스)\s*끝)\])$/;
    const documentMark = /^(?:\[|【)(?:뉴스|기사|블로그|일기|메모|편지|일반\s*박스|승차권|출입증|속보|부재중\s*전화|퀘스트|상태창|시스템|긴급재난문자|전화\s*수신|메일|이메일|카톡|문자|TV)(?:\]|】|[:：])/i;
    function payloadEnd(i, extra) {
      if (!v(i+1) || endTag.test(v(i+1)) || documentMark.test(v(i+1)) || dialogue.test(v(i+1))) return i;
      for (let n=i+2;n<texts.length;n++) {
        if (endTag.test(v(n))) return n;
        if (documentMark.test(v(n)) || dialogue.test(v(n)) || /^#{1,3}\s/.test(v(n))) break;
      }
      return run(i+2,(s,n)=>!!extra && extra(s,n));
    }

    function wiki(i) {
      if (!heading(v(i),wikiHeader)) return;
      const sections=[];
      let j=i+1;
      // An infobox may begin with a category, member names or navigation
      // labels before the first key/value pair.
      while (j<texts.length && !memberField.test(v(j)) && !wikiHeading.test(v(j)) &&
        !dialogue.test(v(j)) && !prose.test(v(j)) && !heading(v(j),wikiHeader) && !documentMark.test(v(j)) &&
        (v(j).length<=90 || /^(?:분류|카테고리)\s*[:：]/.test(v(j)))) j++;
      sections.push(part("문서 전체",i,j-1,[field(".sjw-title",i),...(j>i+1 ? [field(".sjw-text",i+1,j-1)] : [])]));
      const firstKey=j,info=[];
      while (memberField.test(v(j)) && v(j+1) && !dialogue.test(v(j+1)) && !memberField.test(v(j+1)) && !wikiHeading.test(v(j+1))) {
        info.push(field("tr th",j),field("tr td",j+1));
        j+=2;
      }
      if (info.length) sections.push(part("프로필 정보표",firstKey,j-1,info));
      while (wikiHeading.test(v(j))) {
        sections.push(part("항목 제목",j++));
        const first=j;
        // First descriptive paragraph belongs to the section. Further rows
        // need visible wiki/list layout, such as a member field or reference.
        if (v(j) && !wikiHeading.test(v(j)) && !dialogue.test(v(j)) && !heading(v(j),wikiHeader) && !documentMark.test(v(j))) {
          j++;
          while (v(j) && !wikiHeading.test(v(j)) && !dialogue.test(v(j)) && !heading(v(j),wikiHeader) &&
            (/^(?:[\s.…]+|[-•]\s.*)$/.test(v(j)) || /[│|]|문서를 참고|항목을 참고/.test(v(j)))) j++;
        }
        if (first<j) sections.push(part("본문 문단",first,j-1));
      }
      at("나무위키","문서 전체",i,j-1,96,"위키 문서 표제와 프로필·항목 구성이에요.",{parts:sections});
    }

    function news(i) {
      const value=v(i);
      if (heading(value,/^(?:주요\s*뉴스|오늘의\s*(?:주요\s*)?뉴스|헤드라인\s*(?:목록|뉴스))$/)) {
        const end=run(i+1,s=>newsHeadline.test(s) || listItem.test(s));
        if (end>i) at("뉴스","헤드라인 목록",i,end,88,"뉴스 목록 표제 뒤에 기사 제목이 이어져요.",
          {parts:[part("헤드라인 목록",i,i,[field(".news-list-head",i)]),...texts.slice(i+1,end+1).map((s,n)=>part("헤드라인 한 줄",i+n+1))]});
        return;
      }
      const marker=heading(value,/^(?:뉴스|신문\s*기사|기사|NEWS|뉴스\s*기사)$/i), ownTitle=(newsHeadline.test(value) || /^\[\[/.test(value) && newsHeadline.test(bare(value)) ||
        /^\[[^\]]{1,18}\]\s+\S/.test(value) && [v(i-2),v(i-1),v(i+1)].some(s=>newsHeadline.test(s))) &&
        !/^\[[^\]]+\]\s*(?:타이틀|표시|표식|제목|이라는|이라는\s*말|이라는\s*표현)(?:을|가|이|로|으로|\s)/.test(value);
      if(ownTitle && texts.slice(Math.max(0,i-3),i).some(s=>/커뮤니티\s*게시판|\[.*(?:실시간\s*베스트|게시판|갤러리)\]/.test(s)))return;
      if (!marker && !ownTitle && !(shortTitle(value) && byline.test(v(i+1)))) return;
      const title=marker && shortTitle(v(i+1)) && !documentMark.test(v(i+1)) && !byline.test(v(i+1)) ? i+1 : i;
      let last=title;
      const fields=[];
      if (title>i) fields.push(field(".news-brand",i));
      fields.push(field(".news-title",title));
      if (byline.test(v(last+1))) {
        const meta=last+1;
        last=run(meta,s=>byline.test(s));
        fields.push(field(".news-meta",meta,last));
      }
      const body=last+1;
      if (v(body) && (!dialogue.test(v(body)) || /^(?:[“"]).{2,90}[”"]\s*[-—]/.test(v(body))) &&
          !newsHeadline.test(v(body)) && !documentMark.test(v(body)) &&
          !/^(?:💬\s*)?(?:(?:기사|전체)\s*)?댓글(?:\s|[(\d]|$)|^(?:⤷|↳|└|–\s)/u.test(v(body)) &&
          (marker || /^(?:[\[【(].{1,32}(?:기자|뉴스|신문)|사진\s*[:=]|▲|【.{1,16}=|(?:서울|부산|인천|대전)=|\(끝\))/.test(v(body)) ||
            (byline.test(v(body-1)) && /(?:밝혔다|전했다|보도했다|발표했다|예정이다|전망이다)[.。]$/.test(v(body))))) {
        last=payloadEnd(body-1,s=>/^(?:▲|사진\s*[=:]|ⓒ|무단\s*전재|\(끝\))/.test(s));
        fields.push(field(".news-body",body,last));
      }
      at("뉴스",fields.length===1 ? "기사 제목" : "기사 전체형",i,last,ownTitle || marker ? 94 : 90,"기사 표제 또는 기자·입력 시각이 있는 구간이에요.",{fields});
    }

    const blogMeta=/^(?:(?:작성자|글쓴이|블로거)\s*[:：].{1,45}(?:\||·|\d{4}[./-])|(?:posted by|글·사진)\s+\S)/i;
    function blog(i) {
      const explicit=heading(v(i),/^(?:(?:네이버|Naver|티스토리)\s*)?(?:블로그|blog)(?:\s*[:：|]\s*.{1,60})?$/i);
      if (!explicit && !(shortTitle(v(i)) && blogMeta.test(v(i+1)) && date.test(v(i+1)))) return;
      const endTitle=explicit && shortTitle(v(i+1)) && !blogMeta.test(v(i+1)) && !documentMark.test(v(i+1)) ? i+1 : i;
      const fields=[field(".blog-title",i,endTitle)];
      let last=endTitle;
      if (blogMeta.test(v(last+1)) || explicit && /^(?:작성자|글쓴이|닉네임)\s*[:：]/.test(v(last+1))) fields.push(field(".blog-meta",++last));
      const end=payloadEnd(last,s=>/^#\S|^(?:태그|공감|이웃)\s*[:：]/.test(s));
      if (end>last) fields.push(field(".blog-content",last+1,end));
      at("블로그",end>last ? "글 전체" : "제목과 작성 정보",i,end,93,"블로그 표제·작성 정보가 있는 글이에요.",{fields});
    }

    function search(i) {
      const g=heading(v(i),/^(?:Google|구글|구글\s*검색|검색\s*결과)(?:\s*[:：|]\s*.{1,75})?$/i);
      const q=/^(?:⌕|🔍|🔎|검색어\s*[:：])\s*\S/.test(v(i));
      if (!g && !q) return;
      const query=g && v(i+1) && shortTitle(v(i+1)) && !documentMark.test(v(i+1)) && !/^(추천|연관|인기)\s*검색어/.test(v(i+1)) ? i+1 : i;
      let j=query+1;
      if (heading(v(j),/^(?:추천|연관|자동\s*완성|인기)\s*검색어$/)) j++;
      const inSuggestions=j>query+1, term=v(query).replace(/^(?:⌕|🔍|🔎|검색어\s*[:：])\s*/,"").split(/\s/)[0];
      const end=run(j,s=>!!shortTitle(s) && !documentMark.test(s) && s.length<=55 &&
        (/^[🔍⌕↖•]|↖$/.test(s) || term.length>=2 && s.startsWith(term+" ") || inSuggestions && /^\d+[.)]\s/.test(s)));
      const parts=[part("검색창",i,query)];
      if (end>query) parts.push(part("추천 검색어 목록",query+1,end));
      at("구글 검색",end>query ? "검색 화면" : "검색창",i,Math.max(query,end),87,"검색창 표식과 검색어 구성이에요.",{parts});
    }

    function note(i) {
      const s=v(i), title=bare(s);
      const journalDate=date.test(title) && title.length<65 && /(?:날씨\s*[:：]|오늘의 일기)/.test(title);
      const memo=/^(?:📝\s*)?(?:(?:휴대폰|스마트폰|오늘의|비밀)\s*)?(?:메모(?:장)?|일기(?:장)?|일지)(?:\s*[:：]\s*.+)?$/u.test(title) ||
        /^(?:\[(?:일기|메모|일지)\]|【(?:일기|메모|일지)】)\s*\S/.test(s) || journalDate;
      const letter=/^(?:편지|손편지|서신|양피지\s*편지)(?:\s*[:：]\s*.+)?$/.test(title) ||
        /^(?:To\.|Dear\s)\s*[\p{L}][\p{L} .·-]{0,35}[,.]?$/iu.test(s) ||
        /^(?:사랑하는|그리운|보고 싶은|존경하는)\s*[\p{L} ]{1,18}(?:에게|께)[,.]?$/.test(s);
      if (!memo && !letter) return;
      const inlineMemo=/^(?:\[(?:일기|메모|일지)\]|【(?:일기|메모|일지)】|(?:일기|메모|일지)\s*[:：])\s*\S/.test(s);
      let end=inlineMemo ? run(i+1,t=>listItem.test(t)) : payloadEnd(i,(t,n)=>listItem.test(t) || date.test(v(i+1)) && n===i+2 ||
        letter && /^(?:From\.|보낸\s*이|[\p{L}]{2,12}\s*(?:올림|드림))\s*.{0,20}$/iu.test(t));
      if (letter) {
        for (let j=i+1;j<texts.length;j++) {
          if (dialogue.test(v(j)) || documentMark.test(v(j)) || endTag.test(v(j))) break;
          if (/^(?:From\.|보낸\s*이\s*[:：]|[\p{L}]{2,12}\s*(?:올림|드림))\s*.{0,20}$/iu.test(v(j))) {end=j;break;}
        }
      }
      const list=memo && end>i && texts.slice(i+1,end+1).some(t=>listItem.test(t));
      at("메모·편지",letter ? "양피지 편지" : list ? "휴대폰 메모 · 목록" : "줄노트",i,end,90,
        letter ? "서신 표제·인사말이 있는 구간이에요." : "메모·일기 표제가 있는 기록이에요.",
        list ? {fields:[field(".qh",i),field(".qb",i+1,end)]} : undefined);
    }

    const stats=/^(?:이름|등급|직업|레벨|Lv\.?|체력|마력|경험치|생명력|HP|MP|EXP|근력|민첩|지능|행운|특성|STR|AGI|INT|LUK|신체 상태|마력 흐름|동기화율)\s*[:：]\s*\S/i;
    const questField=/^(?:목표|내용|제한\s*시간|수락|조건|완료 조건|실패 조건|보상|페널티|패널티|난이도)\s*[:：]\s*\S/;
    function system(i) {
      const title=bare(v(i)), value=v(i);
      // The existing inline detector gives each adjacent system notice its own
      // editable character range, including when both occur in one paragraph.
      if (/^(?:\[[^\[\]]+\]\s*){2,}$/.test(value)) return;
      if (/^(?:상태창|상태 정보|스테이터스|캐릭터 정보)(?:\s*[:：]\s*.{1,45})?$/.test(title) ||
        stats.test(value) && stats.test(v(i+1)) && stats.test(v(i+2)) && /^(?:레벨|Lv|HP|MP|체력|마력|근력|민첩|STR|AGI|INT|LUK)/i.test(value)) {
        const end=run(i+1,s=>stats.test(s));
        const pile=texts.slice(i,end+1);
        const names=[["name",/^(?:이름|캐릭터명)\s*[:：]/],["level",/^(?:레벨|Lv\.?)\s*[:：]/i],["hp",/^(?:생명력|체력|HP)\s*[:：]/i],
          ["mp",/^(?:마력|MP)\s*[:：]/i],["exp",/^(?:경험치|EXP)\s*[:：]/i],["str",/^(?:근력|STR)\s*[:：]/i],["agi",/^(?:민첩|AGI)\s*[:：]/i],
          ["int",/^(?:지능|INT)\s*[:：]/i],["luk",/^(?:행운|LUK)\s*[:：]/i],["trait",/^(?:특성)\s*[:：]/]];
        const slots=pile.map((s,j)=>{const which=names.findIndex(([,rx])=>rx.test(s));return !j && which<0 ? 0 : which;});
        const ordered=slots.length>=3 && slots[0]>=0 && slots.slice(1).every((n,j)=>n>slots[j]);
        const fields=ordered ? slots.map((n,j)=>field(".rdsys-"+names[n][0],i+j)) : [field(".ffl-i > p",i,end)];
        at("시스템·상태창",ordered ? "상세 상태창 · 레벨과 능력치" : "상태 알림",i,end,91,"상태창 표제 또는 연속된 능력치 항목이 있어요.",{fields});return;
      }
      if (/^(?:\[(?:메인 |서브 |히든 )?퀘스트(?:[^\]]{0,36})\]|(?:메인 |서브 |히든 )?퀘스트\s*[:：])/.test(value) || /^(?:(?:메인|서브|히든)\s*)?퀘스트(?:창| 안내| 알림)?$/.test(title)) {
        const body=run(i+1,s=>questField.test(s));
        if (body>i) {
          const lastReward=texts.slice(i+1,body+1).findIndex(s=>/^보상\s*[:：]/.test(s));
          const reward=lastReward<0 ? body+1 : i+1+lastReward;
          const fields=[field(".rdsys-text",i),...(reward>i+1 ? [field(".rdsys-condition",i+1,reward-1)]:[]),
            ...(reward<=body ? [field(".rdsys-reward",reward,body)]:[])];
          at("시스템·상태창","퀘스트창",i,body,95,"퀘스트와 조건·보상 항목이 이어져요.",{fields});return;
        }
        at("시스템·상태창","퀘스트 안내",i,i,88,"퀘스트 표식이에요.");return;
      }
      if (/^(?:\[호감도(?:\s*(?:상승|변동|알림))?\]|호감도\s*[:：]|호감도\s*[+\-＋−]\s*\d|호감도\s*(?:상승|하락)$)/.test(value)) {
        at("시스템·상태창","호감도 알림",i,i,91,"호감도 수치·알림 형식이에요.");return;
      }
      if (/^(?:\[경고\]|【경고】|경고창\s*[:：])\s*\S/.test(value)) {
        at("시스템·상태창","경고창",i,i,88,"경고 표식 뒤에 메시지가 있어요.");return;
      }
      if (/^(?:\[\s*(?:SYSTEM|시스템)\s*\]|【(?:SYSTEM|시스템)】|시스템\s*(?:알림|메시지)\s*[:：])\s*\S/i.test(value)) {
        const reward=/^(?:보상|획득 아이템|스킬 포인트)\s*[:：+＋]/.test(v(i+1));
        at("시스템·상태창",reward ? "시스템 메시지와 보상" : "한 줄 시스템 메시지",i,i+Number(reward),94,"명시된 시스템 메시지예요.",
          reward ? {fields:[field(".rdsys-text",i),field(".rdsys-reward",i+1)]} : undefined);
      }
    }

    function board(i) {
      const s=v(i);
      // Post detection with optional author, replies and no comment count is
      // already supplied by the original board detector. Add explicit lists.
      if (!heading(s,/^(?:게시글\s*목록|게시판\s*목록|제목\s*(?:[│|]\s*)?조회수)$/)) return;
      const labels=columns(i,/^(\s*제목[\s│|]+)(조회수\s*)$/,[".zx-h .zx-t",".zx-h .zx-v"]);
      const parts=[part("게시글 목록",i,i,labels || [field(".zx-h .zx-t",i)])];
      let j=i+1;
      if (v(j)==="제목" && v(j+1)==="조회수") {
        parts.push(part("게시글 목록",j,j+1,[field(".zx-h .zx-t",j),field(".zx-h .zx-v",j+1)]));j+=2;
      }
      const first=j;
      while (shortTitle(v(j))) {
        const cells=columns(j,/^(\s*.{1,85}?[\s│|]+)([\d,]+\s*)$/,[".zx-t",".zx-v"]);
        if (cells) {parts.push(part("목록 한 줄 · 제목과 조회수",j,j,cells));j++;continue;}
        if (/^[\d,]+$/.test(v(j+1))) {
          parts.push(part("목록 한 줄 · 제목과 조회수",j,j+1,[field(".zx-t",j),field(".zx-v",j+1)]));j+=2;continue;
        }
        break;
      }
      if (j>first) at("게시판","게시글 목록",i,j-1,89,"게시글 목록 표제와 조회수 행이 이어져요.",{parts});
    }

    function game(i) {
      if (/^(플레이어|닉네임|소환사|player|선수)$/i.test(v(i)) && /^(KILL|킬)$/i.test(v(i+1)) &&
        /^(DEATH|데스)$/i.test(v(i+2)) && /^(ASSIST|어시(?:스트)?)$/i.test(v(i+3))) {
        const fields=texts.slice(i,i+4).map((s,n)=>field("thead th",i+n));
        let j=i+4;
        while (shortTitle(v(j)) && [1,2,3].every(n=>/^\d+$/.test(v(j+n)))) {
          for (let n=0;n<4;n++) fields.push(field("tbody td",j+n));
          j+=4;
        }
        if (j>i+4) at("게임","플레이어 전적표",i,j-1,99,"킬·데스·어시스트 열과 플레이어별 수치가 있는 표예요.",{fields});
        return;
      }
      if (!/^(?:(?:플레이어|닉네임|소환사|player|선수)\s*[│|\t ]+\s*(?:Kill|킬)\s*[│|\t ]+\s*(?:Death|데스)\s*[│|\t ]+\s*(?:Assist|어시(?:스트)?)|(?:전적표|경기 전적|스코어보드)\s*[:：]?\s*(?:K\s*\/\s*D\s*\/\s*A)?)$/i.test(bare(v(i)))) return;
      const end=run(i+1,s=>/^.{1,60}[\s|│]\d+(?:\s*[/│|]\s*|\s+)\d+(?:\s*[/│|]\s*|\s+)\d+$/.test(s));
      if (end<=i) return;
      const header=columns(i,/^(\s*(?:플레이어|닉네임|소환사|player|선수)[\s│|]+)((?:킬|Kill)[\s│|]+)((?:데스|Death)[\s│|]+)((?:어시(?:스트)?|Assist)\s*)$/i,Array(4).fill("thead th"));
      const fields=header || [field("thead th",i)];
      for (let j=i+1;j<=end;j++) {
        const cells=columns(j,/^(\s*.+?[\s|│]+)(\d+(?:\s*[/|│]\s*|\s+))(\d+(?:\s*[/|│]\s*|\s+))(\d+\s*)$/,Array(4).fill("tbody td"));
        if (!cells) return;
        fields.push(...cells);
      }
      at("게임","플레이어 전적표",i,end,98,"전적표 표제 뒤에 K/D/A 수치가 이어져요.",{fields});
    }
    function contact(i) {
      const title=bare(v(i)), business=/^(?:명함|BUSINESS CARD)$/i.test(title);
      if (business || shortTitle(v(i)) && /(?:협회|회사|위원회|법인|그룹|주식회사)$/.test(v(i)) && phone.test(v(i+3))) {
        let j=i+1;
        while (v(j) && j<=i+5 && !phone.test(v(j)) && shortTitle(v(j)) && !documentMark.test(v(j))) j++;
        if (!phone.test(v(j))) return;
        const fields=[];
        if (j-i>=3) fields.push(field(".bcv-org",i,j-3),field(".bcv-role",j-2),field(".bcv-name",j-1));
        else if (j-i===2) fields.push(field(".bcv-org",i),field(".bcv-name",i+1));
        else fields.push(field(".bcv-name",i));
        fields.push(field(".bcv-phone",j));
        at("연락처·명함","명함",i,j,95,"명함이나 기관명 뒤에 직함·이름·전화번호가 있어요.",{fields});return;
      }
      if (!/^(?:📒\s*)?(?:부서별\s*)?(?:연락처|전화번호부|주소록)$/.test(title)) return;
      const parts=[part("휴대폰 연락처",i,i,[field(".ctz-title",i)])];
      let j=i+1;
      while (v(j)) {
        const s=v(j);
        if (/^[ㄱ-ㅎA-Z]$/.test(s)) parts.push(part("초성별 연락처 묶음",j,j,[field(".ctz-letter",j++)]));
        else if (/^.{1,12}(?:부서|팀|본부)$/.test(s)) parts.push(part("부서 묶음",j,j,[field(".letter",j++)]));
        else if (phone.test(s)) parts.push(part("전화번호 한 줄",j,j,[field(".number",j++)]));
        else if (shortTitle(s) && s.length<=25 && phone.test(v(j+1))) {
          parts.push(part("전화번호 한 줄",j,j+1,[field(".name",j),field(".number",j+1)]));j+=2;
        } else break;
      }
      if (j>i+1) at("연락처·명함",/부서/.test(title) ? "부서별 전화번호부" : "휴대폰 연락처",i,j-1,95,"연락처 표제와 번호·부서 항목이 있어요.",{parts});
    }

    const bankName=/^(?:🏦|💰)?\s*(?:[\[【]?(?:[A-Za-z가-힣]{1,18}(?:은행|뱅크|금고)|농협|신협|우체국)(?:[\]】]|\s|$))(?:\s*(?:알림|알리미|거래 알림|입출금 알림))?$/;
    const amount=/^(?:\[(?:입금|출금|송금|이체)\]|(?:입금|출금|송금|이체)(?: 완료)?)\s*[:：]?\s*(?:[₩￦]\s*)?[\d,]+\s*원/;
    const disaster=/^(?:\[(?:긴급재난문자|안전안내문자|위급재난문자|재난문자)\]\s*.*|(?:긴급재난문자|안전안내문자|위급재난문자|재난문자)(?:\s*[:：].*)?)$/;
    const noticeHeading=/^(?:새\s*(?:알림|메시지)|(?:푸시|앱|메시지)\s*알림|알림\s*(?:미리보기|센터)|🔔\s*알림|알림)$/;
    const inlineNotice=/^(?:🔔\uFE0F?|【알림】|\[알림\]|(?:푸시|앱|메시지)\s*알림\s*[:：])\s*\S/u;
    const itemIcon=/^(?:📅|🗓|💰|📩|🔔|💬|📞|☎|✉)\uFE0F?\s*\S/u;
    const missedItem=/^(?:[📞☎💬]\uFE0F?\s*)?부재중\s*(?:전화|통화|메시지|문자)(?:\s*[:：(]?\s*[\d,]+\s*(?:통|건|회|개)?\s*\)?)?$/u;
    const near=(a,b)=>a>=0 && b<indices.length && indices[b]-indices[a]<=3;
    let lastNotice=-1;
    function notice(i) {
      if (i<=lastNotice) return;
      const s=v(i),title=bare(s),missedTitle=/^부재중\s*알림$/.test(title),missed=missedItem.test(title);
      if (missed || missedTitle && near(i,i+1) && missedItem.test(bare(v(i+1)))) {
        let end=i;
        while (near(end,end+1) && missedItem.test(bare(v(end+1)))) end++;
        const sender=missedTitle && near(i-1,i) && /^(?:[가-힣]{2,5}|@[A-Za-z0-9_.-]{1,32})$/u.test(v(i-1)) && !noticeHeading.test(v(i-1));
        const start=sender ? i-1 : i;
        const label=missedTitle || end>i ? "부재중 알림 전체" : /메시지|문자/.test(title) ? "메시지 알림 한 줄" : "부재중 전화 한 줄";
        // A complete notification group owns its rows before a single-call rule can claim one.
        at("전화·통화",label,start,end,end>i ? 102 : 94,"부재중 전화·메시지 알림 표시를 찾았어요.",sender ? {fields:[field(".notice-name",start)]} : undefined);
        lastNotice=end;return;
      }
      if (!noticeHeading.test(title) && !inlineNotice.test(s)) return;
      let end=i;
      if (noticeHeading.test(title) && near(i,i+1)) {
        const first=v(i+1);
        if (!noticeHeading.test(bare(first)) && !documentMark.test(first) && !dialogue.test(first) &&
            (itemIcon.test(first) || !prose.test(first) && first.length<=220)) {
          end++;
          while (near(end,end+1) && itemIcon.test(v(end+1)) && !noticeHeading.test(bare(v(end+1)))) end++;
        }
      }
      at("알림 미리보기",end>i ? "두 줄 알림" : "아이콘과 본문",i,end,85,"알림 표지와 이어지는 알림 내용을 찾았어요.");
      lastNotice=end;
    }
    function alerts(i) {
      const s=v(i), ownBank=bankName.test(s);
      const inlineBank=/^[\[【][A-Za-z가-힣 ]{1,24}(?:은행|뱅크|농협|신협)[\]】]\s*(?:입금|출금|이체)\s*[:：]?\s*[\d,]+\s*원/.test(s);
      if (amount.test(s) || inlineBank || ownBank && amount.test(v(i+1))) {
        const trans=i+Number(ownBank);
        const end=run(trans+1,t=>/^(?:거래 일시|일시|입금자|출금자|보낸\s*(?:분|이)|계좌|거래 후 잔액|잔액)\s*[:：]?\s*[\d가-힣]|^\d{1,2}\/\d{1,2}\s+\d{1,2}:\d{2}/.test(t));
        at("생활 알림","입금 알림",i,end,96,"은행명·입출금 금액 또는 거래 금액 표식이에요.",
          {fields:[...(ownBank ? [field(".bank-header",i)] : []),field(".bank-body",trans,end)]});return;
      }
      if (disaster.test(s) || clock.test(s) && disaster.test(v(i+1))) {
        const subject=disaster.test(s) ? i : i+1;
        const agency=/^[【[][^【[\]】]{2,25}[\]】]|^(?:오늘|금일|현재|내일|긴급).{3,120}(?:바랍니다|바람|주의|대피|통제)/;
        const end=subject+(agency.test(v(subject+1)) || v(subject+1) && !documentMark.test(v(subject+1)) && !dialogue.test(v(subject+1)) &&
          /(?:바랍니다|주세요|대피|통제|주의)[.!]?$/.test(v(subject+1)) ? 1 : 0);
        at("생활 알림","재난문자 한 건",i,end,96,"재난문자 표제와 발신 기관·안내 구성이에요.",{fields:[
          ...(i<subject ? [field(".rdem-date",i)] : []),field(".rdem-subject",subject),...(end>subject ? [field(".rdem-message",end)] : [])]});return;
      }
      const lock=heading(s,/^(?:휴대폰\s*)?잠금\s*화면$|^🔒$/);
      if ((lock || /^\d{1,2}:\d{2}$/.test(s)) && /^\d{1,2}:\d{2}$/.test(v(i+Number(lock))) && date.test(v(i+Number(lock)+1)) &&
        (lock || /요일/.test(v(i+1)))) {
        const time=i+Number(lock);
        at("생활 알림",lock ? "휴대폰 잠금 화면" : "날짜와 시계",i,time+1,90,"잠금 화면의 시각과 날짜가 함께 있어요.",
          {fields:[...(lock ? [field(".glock",i)] : []),field(".gtime",time),field(".gdate",time+1)]});return;
      }
      notice(i);
    }

    function ticket(i) {
      const h=bare(v(i));
      if (/^(?:승차권|열차 승차권|기차표|탑승권|(?:KTX|SRT|ITX)(?:\s+(?:EXPRESS|승차권|탑승권))?)$/i.test(h)) {
        let last=i;
        const fields=[field(".ticket-logo",i)];
        if (date.test(v(last+1))) fields.push(field(".ticket-date",++last));
        let stations=0;
        while (stations<2 && v(last+1)) {
          const selector=".station:nth-of-type("+(stations ? 3 : 1)+")";
          if (/^(?:출발(?:역|지)?|도착(?:역|지)?)\s*[:：]/.test(v(last+1)) || /^.{1,26}\s+(?:→|➜|->)\s+.{1,26}$/.test(v(last+1))) {
            fields.push(field(selector+" .name",++last));
            if (/^\d{1,2}:\d{2}/.test(v(last+1))) fields.push(field(selector+" .time",++last));
          } else if (shortTitle(v(last+1)) && /^.{1,16}$/.test(v(last+1)) && /^\d{1,2}:\d{2}(?:\s*(?:출발|도착))?$/.test(v(last+2))) {
            fields.push(field(selector+" .name",++last),field(selector+" .time",++last));
          } else break;
          stations++;
          if (/^(?:→|➜|->)$/.test(v(last+1))) fields.push(field(".arrow",++last));
        }
        const end=run(last+1,s=>/^(?:열차\s*번호|좌석|호차|운임|승차일)\s*[:：]/.test(s));
        if (end>last) fields.push(field(".ticket-footer",last+1,end));
        if (end>i) at("승차권·출입증","승차권",i,end,96,"승차권 표제와 역·시각 또는 좌석 항목이 있어요.",{fields});return;
      }
      if (/^(?:(?:방문자|방문객)\s*)?출입증$|^VISITOR\s+PASS$/i.test(h) && v(i+1) && shortTitle(v(i+1)) && v(i+1).length<=28) {
        at("승차권·출입증","방문자 출입증",i,i+1,95,"출입증 표제와 소지자 이름이 있어요.",{fields:[field(".vp-label",i),field(".vp-name",i+1)]});
      }
    }
    function boxed(i) {
      const s=v(i);
      if (heading(s,/^(?:일반\s*박스|안내\s*박스|텍스트\s*박스|정보\s*상자|안내\s*상자|인용\s*상자|BOX)$/i) ||
        /^(?:\[(?:일반\s*박스|안내\s*박스|BOX)\]|【(?:일반\s*박스|BOX)】)\s*\S/i.test(s)) {
        at("일반 박스","기본 박스",i,payloadEnd(i,t=>listItem.test(t)),86,"원문에서 상자로 표시한 구간이에요.");return;
      }
      const explicit=heading(s,/^(?:TV|텔레비전|TV\s*(?:화면|방송)|생방송\s*화면)$/i);
      if (explicit || /^(?:\[(?:TV|TV 화면|방송 화면)\]|【TV】)\s*\S/i.test(s)) {
        const end=explicit ? run(i+1,(t,n)=>/^(?:―|앵커\s*[:：]|진행자\s*[:：]|MC\s*[:：]|자막\s*[:：]|(?:\[(?:속보|자막)\]))/.test(t) ||
          n===i+1 && !documentMark.test(t) && !dialogue.test(t) && !prose.test(t)) : i;
        at("TV","TV 화면",i,end,88,"방송 화면 표식과 화면 속 문구예요.",{fields:[field(".tv-content",i,end)]});
      }
    }
    const oneBracket=s=>/^\[[^\[\]]+\]$/u.test(s);
    const stateField=/^(?:(?:현재|잔여|기본|최대|잠재|특수)\s*)?(?:능력치|잠재력|성장률|이름|나이|직업|능력|레벨|등급|칭호|효과|지속\s*시간|사용\s*횟수|등록된\s*플레이어|상태|마력|체력|진행도|매칭률|대상|제한\s*시간|성공\s*시\s*보상|실패\s*시\s*(?:패널티|페널티)|목표|보상|판매자|판매\s*물품)\s*[:：]/u;
    const stateAction=/(?:등록되었|충족했|활성화(?:되|됩)|해금(?:되|됩)|상태\s*이상\s*(?:발생|부여)|자격을?\s*(?:확인|획득)|편입(?:되|됩)|조건.{0,10}충족|경험치.{0,12}획득|기도.{0,12}(?:%|진행)|획득(?:했|하였|합)|접속(?:했|합)|발동(?:되|됩))/u;
    const stateDisplay=/(?:시스템|상태\s*창|정보\s*창|메시지\s*창|반투명한\s*창|알림\s*창|알림음|퀘스트\s*창)/u;
    const statePrompt=t=>oneBracket(t) && /^[^:：?？]{0,80}(?:활성화|해제|수락|발동|장착|사용|강화|선택|진행)\s*(?:하시겠습니까|하겠습니까|하시겠어요|할까요)\s*[?？]$/u.test(bare(t));
    const measurementTitle=/^(?:(?:임시|최종|예비|정밀|능력치?|등급|마력|각성|재)\s*)*(?:측정|검사|감별|감정|판정|평가)\s*결과(?:지|표|서)?$/u;
    function measurementField(text) {
      const value=bare(text), key=/^([가-힣A-Za-z0-9· ]{1,24}?)\s*[:：]\s*\S/u.exec(value)?.[1].trim();
      if (!key) return false;
      // A report can qualify a metric, for example "기존 등급" or "재측정 등급".
      // Keep this broader label vocabulary local to the report it belongs to.
      return stateField.test(value) || /(?:등급|랭크|점수|수치|측정값|적합도|안정도|[률율]|판정|결과)$/u.test(key) ||
        /^(?:성명|대상자|측정자|검사자|측정\s*일시|검사\s*일시|특이\s*사항|비고)$/u.test(key);
    }


    const fieldNote=(group,label,selector,i,end,priority,reason)=>at(group,label,i,end,priority,reason,{fields:[field(selector,i,end)]});
    let contextThrough=-1;
    function contextScreen(i) {
      if(i<=contextThrough)return;
      const s=v(i),val=bare(s),next=v(i+1);
      const ended=re=>run(i+1,re);
      const before=()=>texts.slice(Math.max(0,i-4),i).join(" ");
      const after=end=>texts.slice(end+1,end+4).join(" ");
      function take(group,label,selector,end,reason,priority=101){
        if(group==="시스템·상태창" && label==="상태 알림" && statePrompt(v(end+1))) end++;
        fieldNote(group,label,selector,i,end,priority,reason);contextThrough=end;
      }
      // A colon inside a bracket can separate a field from its value.
      // Require adjoining fields of the same screen before assigning a style.
      const fieldHeading=t=>/^\[\s*([^\[\]:：]{1,14})\s*[:：][^\[\]]+\]$/u.exec(t)?.[1].trim()||"";
      const statusKey=/^(?:\d+\s*단계|특성|제약|조건|대가|치료\s*성공\s*시|예상\s*등급|성공률|주의|대상)$/u;
      const planKey=/^(?:\d+\s*(?:안|종목)|예상\s*변수|대응|철수\s*기준)$/u;
      if(measurementTitle.test(val) && measurementField(next)){
        take("시스템·상태창","상태 알림",".ffl-i > p",ended(measurementField),"측정 결과지의 표제와 이어지는 측정 항목을 묶었어요.",104);return;
      }
      if((statusKey.test(fieldHeading(s)) || stateField.test(val)) && statePrompt(next)){
        take("시스템·상태창","상태 알림",".ffl-i > p",i,"상태 항목 다음에 실행 여부를 묻는 문구가 이어져요.",98);return;
      }
      if(/^\[[^\]]*(?:의뢰서|임무서)[^\]]*\]$/u.test(s) && /^[-–―].+\(\d+\s*\/\s*\d+\)/u.test(next)){
        take("시스템·상태창","상태 알림",".ffl-i > p",ended(t=>/^[-–―].+\(\d+\s*\/\s*\d+\)/u.test(t)),"의뢰 표제 뒤에 각 목표와 진행 수치가 있어요.");return;
      }
      if(/^\[.{0,26}발령.{0,16}\]$/u.test(s) && /메일|잠금\s*화면|팝업/.test(before()) && /^[-–―]\s*발령/.test(next)){
        take("알림 미리보기","아이콘과 본문",".notice-text",ended(t=>/^[-–―]\s*(?:발령\s*(?:사항|내용)|비고)\s*[:：]/.test(t)),"잠금 화면의 발령 안내와 세부 항목이에요.");return;
      }
      const gameNotice=t=>/^[-–―]\s*.+(?:숙련도|[A-S]랭크|동화율|스킬의\s*성장|해금됩니다)/u.test(t);
      if(gameNotice(s) && gameNotice(next)){
        take("시스템·상태창","상태 알림",".ffl-i > p",ended(gameNotice),"성장 결과와 수치를 알리는 게임 메시지가 이어져요.");return;
      }
      if(/^[-–―]\s+\S/.test(s) && !/^[-–―]\s+\S/.test(v(i-1)) && !/^[-–―]\s*[^:：]{1,20}[:：]/.test(s)){
        const end=ended(t=>/^[-–―]\s+\S/.test(t) && !/^[-–―]\s*[^:：]{1,20}[:：]/.test(t));
        if(end>i){
          const near=before()+" "+after(end);
          if(/톡\s*(?:말투|주시면|으로\s*얘기)|카톡|단톡방/.test(near) && !/게시판|댓글|뉴스|유튜브/.test(near)){
            const parts=texts.slice(i,end+1).map((t,n)=>part("상대 말풍선 · 이름과 시간",i+n,i+n,[field(".kbubble",i+n)]));
            at("카톡","대화 전체",i,end,97,"톡으로 주고받았다는 지문 사이의 대화예요.",{parts});contextThrough=end;return;
          }
        }
      }
      if(s.startsWith("[")){
        const key=fieldHeading(s);
        const category=statusKey.test(key)?statusKey:planKey.test(key)?planKey:null;
        if(category){
          const extra=t=>category===statusKey && /^\[(?:열람\s*불가|[^\[\]]{1,22}에게\s*치료\s*요청)\]$/u.test(t);
          const end=ended(t=>category.test(fieldHeading(t)) || extra(t));
          if(end>i && (key!==fieldHeading(next) || /^\d/.test(key)) &&
              (category===planKey || key!=="주의" || category.test(fieldHeading(next)))){
            if(category===planKey)take("메모·편지","줄노트",".linememo",end,"계획안이나 행사 종목이 항목별로 이어져요.",103);
            else take("시스템·상태창","상태 알림",".ffl-i > p",end,"연속된 단계·제약·성공 조건 또는 열람 상태가 있어요.",103);
            return;
          }
        }
      }
      if(/^(?:[\[【<〈])?(?:메인|서브|히든)?\s*퀘스트[】\]>〉]$/u.test(s) && next && /^(?:성공\s*시|목표|실패\s*시|제한\s*시간)\s*[:：]/.test(bare(v(i+2)))){
        const end=run(i+2,t=>/^(?:성공\s*시|목표|실패\s*시|제한\s*시간|보상)\s*[:：]/.test(bare(t)));
        take("시스템·상태창","상태 알림",".ffl-i > p",end,"퀘스트 표제부터 목표·성공·실패·제한 시간까지 이어져요.");return;
      }
      if(/^[\[<〈【].{1,75}[\]>〉】]$/u.test(s) && /^[-–―]/u.test(next) &&
          (/\d+\s*\/\s*\d+|레벨|Lv[.\s]*\d|\d+\s*단계|특성|능력/.test(s) || /아이템|플레이어|능력치|효과\s*[:：]/.test(next))){
        let end=ended(t=>/^[-–―]\s*\S/u.test(t));
        if(/^\[\d+\s*단계/.test(s))while(/^\[\d+\s*단계/.test(v(end+1)) && /^[-–―]/u.test(v(end+2)))end=run(end+2,t=>/^[-–―]\s*\S/u.test(t));
        if(end>i){take("시스템·상태창","상태 알림",".ffl-i > p",end,"단계·아이템에 속한 항목을 원래 순서로 묶었어요.");return;}
      }
      const formal=t=>/(?:습니다|입니다|십시오|세요|됩니다|합니다|립니다)[.!]?(?:\s*\([\d,]+\s*\/\s*[\d,]+\))?$/.test(t);
      if((formal(s)||/^(?:훌륭|축하|경고|성공|실패).{0,18}[!！]$/.test(s)) &&
          (stateDisplay.test(v(i-1)) && !/^[“‘"]/.test(s) && (formal(next)||stateAction.test(s)||/자격|접촉|시나리오/.test(s)) ||
           /\(\d+\s*\/\s*\d+\)$/.test(s) && stateDisplay.test(after(i)))){
        const end=ended(t=>formal(t) && !/^[“‘"【\[]/.test(t) || /^(?:[.…·]{1,6}|검색\s*결과\s*[:：].+)$/u.test(t));
        take("시스템·상태창","상태 알림",".ffl-i > p",end,"시스템 창을 여는 지문과 이어지는 안내 문체를 확인했어요.");return;
      }
      if(/^[\[(](?:부재중\s*(?:전화|통화)).*\d.*[\])]$/u.test(s) && /^\[.{1,35}[-–]\s*[\d,]+건\]$/u.test(next)){
        const end=ended(t=>/^\[.{1,35}[-–]\s*[\d,]+건\]$/u.test(t));
        take("전화·통화","부재중 알림 전체",".notice-text",end,"부재중 통수와 발신자별 통화 기록이에요.");return;
      }
      if(/^\[.{1,24}(?:은행|뱅크)\s*[/|]/u.test(s) && /입금|출금|이체/.test(s)){
        take("생활 알림","입금 알림",".bank-body",i,"은행명과 거래 금액이 한 알림에 표시돼요.");return;
      }
      if(/^[^\s]{1,22}(?:은행|뱅크)$/.test(s) && /^(?:입금|출금|이체)$/.test(next) && /^[\d,]+\s*원$/.test(v(i+2))){
        const end=run(i+3,t=>/^(?:\d{1,2}\/\d{1,2}\s+\d{1,2}:\s*\d{2}|(?:입금|출금|이체|잔액)\s*[\d,]+\s*원)$/.test(t) || /^.{1,35}[→➜].{1,35}$/.test(t));
        take("생활 알림","입금 알림",".bank-body",end,"은행명·거래 금액과 이어지는 일시·계좌·잔액이에요.",105);return;
      }
      if(/^[\[(]?[^\s]{1,22}(?:은행|뱅크)\s*$/.test(s) && /^(?:입금|출금|이체).*\d/.test(next)){
        take("생활 알림","입금 알림",".bank-body",i+1,"은행명 다음 줄에 거래 금액이 이어져요.");return;
      }
      if(/^\[(?:속보|단독|분석|제보|이슈)\]\s*\S/.test(s) && /커뮤니티|게시판/.test(v(i-1)) && /댓글|답글/.test(next)){
        take("게시판","글 제목",".bb-t",i,"게시판을 연 뒤 실제로 표시된 글 제목이에요.",110);return;
      }
      if(oneBracket(s) && /커뮤니티.{0,20}핫글|게시판.{0,18}반응/.test(before())){
        const end=ended(t=>oneBracket(t));if(end>i && /윗댓|ㅋㅋ|랭킹|댓글|ㄹㅇ/.test(texts.slice(i,end+1).join(" "))){
          at("게시판","댓글 묶음",i,end,103,"읽고 있는 커뮤니티 글의 연속된 반응이에요.",{legacy:true,parts:texts.slice(i,end+1).map((t,n)=>part("댓글 한 개",i+n,i+n,[field(".bb-m",i+n)]))});contextThrough=end;return;
        }
      }
      if(oneBracket(s) && /^\[[^\]:：]{1,16}[:：]/u.test(s)){
        const end=ended(t=>/^\[[^\]:：]{1,16}[:：]/u.test(t));
        if(end>i && /(?:문자|메신저).{0,14}(?:보고|읽|확인|도착)|(?:담긴|가득한|가득 담긴)\s*문자/.test(after(end)) && !stateField.test(val)){
          at("문자","대화 전체",i,end,101,"주고받은 발화를 뒤에서 문자로 확인했어요.",{parts:texts.slice(i,end+1).map((t,n)=>window.BookieAutoSocial.smsPart(originals[i+n],i+n))});contextThrough=end;return;
        }
      }


if(oneBracket(s) && /기사가\s*(?:떴|올라)|연관\s*기사.{0,16}(?:떴|나왔|보였)/.test(v(i-1))){
        const end=ended(t=>oneBracket(t));
        // A sponsor notice amongst the links stays visible as its own line.
        for(let j=i;j<=end;j++){
          if(/안과|문의\s*[:：]|광고|협찬/.test(v(j)) && /[!！]\]$/.test(v(j)))continue;
          fieldNote("뉴스","기사 제목",".news-title",j,j,101,"연관 기사 도입 뒤에 표시된 제목이에요.");
        }
        contextThrough=end;return;
      }
      if(/^(?:\[(?:공지|투표)\])\s*.+/.test(s) && /투표/.test(s) && /^[=─━―–-]{6,}$/.test(v(i-1))){
        let end=i+1;while(v(end) && end-i<=100 && !/^[=─━―–-]{6,}$/.test(v(end)))end++;
        if(v(end) && end-i<=100 && texts.slice(i+1,end).filter(t=>/^\d+[.)]\s+\S/.test(t)).length>=2){
          at("게시판","게시글 전체 · 작성자 없음",i,end-1,105,"팬카페 투표 공지와 선택 항목이에요.",{legacy:true,parts:[part("글 제목",i,i,[field(".bb-t",i)]),part("글 본문",i+1,end-1,[field(".bb-c",i+1,end-1)])]});contextThrough=end-1;return;
        }
      }
      if(/^[〈<]?\s*댓글\s*\d+\s+\S/.test(s) && /(?:커뮤니티|댓글|게시글)/.test(before())){
        const marker=t=>/^[〈<]?\s*댓글\s*\d+\s+\S|^(?:⌞|⤷|↳|└|ㄴ\s)|^.{0,4}삭제된\s*댓글/.test(t);
        const end=ended(marker);
        if(end>i){
          at("게시판","댓글 묶음",i,end,105,"번호가 붙은 원댓글과 단계별 답글이에요.",{legacy:true,parts:texts.slice(i,end+1).map((t,n)=>part("댓글 한 개",i+n,i+n,[field(".bb-m",i+n)]))});contextThrough=end;return;
        }
      }
      if(/^댓글\s*[\d,]+\s*개$/.test(val) && !/기사|뉴스|유[튜큐]브|YouCube/i.test(before()) && /[ㅋㅎㅠㅜ]{2,}|ㄹㅇ/.test(next)){
        let end=i;while(v(end+1) && end-i<70 && !/^[〈<【\[“‘"']/.test(v(end+1)) &&
            (!prose.test(v(end+1)) || /^[⌞⤷↳└–]/.test(v(end+1))))end++;
        if(end>i && texts.slice(i+1,end+1).some(t=>/^[⌞⤷↳└]/.test(t))){
          at("게시판","댓글 묶음",i,end,99,"댓글 수 뒤에서 원댓글과 답글이 이어져요.",{legacy:true,parts:[part("댓글 수",i,i,[field(".bb-count",i)]),...texts.slice(i+1,end+1).map((t,n)=>part("댓글 한 개",i+1+n,i+1+n,[field(".bb-m",i+1+n)]))]});contextThrough=end;return;
        }
      }
      if(/^(?:[「\[]\s*)?(?:.{1,24}\s+)?부재중\s*(?:전화|연락)\s*[-–:]?\s*\d+(?:통|건)(?:\s*\([^()]+\))?[」\]]?$/.test(s) && /연락|[-–]\d|부재중.*\(/.test(s)){
        take("전화·통화","부재중 전화 한 줄",".notice-text",i,"발신자와 부재중 건수가 적힌 통화 기록이에요.");return;
      }
      if(/^\[.*(?:입장|접속)하셨습니다[.!]?\]$/.test(s) && /채팅|채널/.test(before()+" "+texts.slice(i+1,i+12).join(" "))){
        take("시스템·상태창","한 줄 시스템 메시지",".atext",i,"게임 채널의 입장 알림이에요.");return;
      }
      if(/^\[[^\]:：]{1,32}[:：]\s*\S/.test(s) && /채팅\s*채널|채널.{0,10}(?:오픈|입장)/.test(before())){
        const end=ended(t=>/^\[[^\]:：]{1,32}[:：]\s*\S/.test(t));
        if(end>i){take("일반 박스","기본 박스",".box1",end,"채널 입장 후 이어진 게임 대화예요.");return;}
      }
      if(/^(?:실시간\s*)?(?:검색어|급상승\s*검색어)\s*(?:순위|랭킹)$/.test(val)){
        const end=ended(t=>/^(?:[.…·]+|\d{1,3}위[.:\s].+)$/u.test(t));
        if(end>i){take("구글 검색","추천 검색어 목록",".ggs-list",end,"순위 머리말과 실제로 표시된 검색어예요.");return;}
      }
      if(/^\[\s*\d+위\s*[:：]/.test(s) && /[\d]+\s*[WL]\b|\d+\s*승/.test(s)){
        const end=s.endsWith("]")?i:ended(t=>/^(?:\d+위\s*[:：]|[/│|])/.test(t));
        take("일반 박스","기본 박스",".box1",end,"등수와 팀별 성적이 반복돼요.");return;
      }
      if(/^[\[【].{1,90}(?:방|채널|방송)$/.test(s) && /^시청자\s*수\s*[:：]\s*[\d,]+/.test(next)){
        take("TV","TV 화면",".tv-content",i+1,"방송 제목과 시청자 수가 이어져요.");return;
      }
      const timed=t=>/^[\p{L}\p{N}♡♥ ]{1,24}\s*[:：]\s*\S.*?(?:오전|오후)\s*\d{1,2}:\s*\d{2}\)?$/u.test(bare(t));
      if(timed(s)){
        const end=ended((t,j)=>timed(t) || /^\d{4}년\s*\d+월\s*\d+일/.test(t)&&timed(v(j+1)));
        if(end>i && (/(?:메시지|메신저|톡|문자)/.test(before()+" "+after(end)) || texts.slice(i,end+1).some(t=>/^나\s*[:：]|\[나\s*[:：]/.test(t)))){
          const parts=texts.slice(i,end+1).map((t,n)=>{const own=/^(?:\[)?나\s*[:：]/.test(t),date=/^\d{4}년/.test(t);
            return part(date?"시스템 문구":own?"내 말풍선 · 시간":"상대 말풍선 · 이름과 시간",i+n,i+n,[field(date?".ksystem":".kbubble",i+n)]);});
          at("카톡","대화 전체",i,end,97,"화자·본문·시각이 반복돼요. 대화 앱을 확인해 주세요.",{parts,selected:/카톡|단톡|톡방/.test(before()+" "+after(end))});contextThrough=end;return;
        }
      }
      const conversationEvent=t=>/^(?:\(|[-–―]).{1,45}(?:(?:대화방|채팅방)[을를]?\s*나(?:갔|가셨)|님[을를]\s*초대)/u.test(t);
      if(/^[-–―]\s*[^:：]{1,20}\s*[:：]/.test(s) && (/단톡방|카톡|단체\s*채팅방/.test(v(i-1)) ||
          texts.slice(i+1,i+10).some(conversationEvent))){
        const end=ended(t=>/^[-–―]\s*[^:：]{1,20}\s*[:：]/.test(t) || conversationEvent(t));
        at("카톡","대화 전체",i,end,109,"단톡방 지문 뒤의 화자별 메시지예요.",{parts:texts.slice(i,end+1).map((t,n)=>{
          if(!/[:：]/.test(t))return part("시스템 문구",i+n,i+n,[field(".ksystem",i+n)]);
          const cut=originals[i+n].search(/[:：]/)+1;
          return part("이름과 말풍선",i+n,i+n,[{...field(".name",i+n),to:cut},{...field(".kbubble",i+n),from:cut}]);
        })});contextThrough=end;return;
      }
      const standaloneTime=t=>/^(?:오전|오후)\s*\d{1,2}:\d{2}$/.test(t);
      if(standaloneTime(v(i+1)) && v(i+2) && standaloneTime(v(i+3)) && v(i-1) && /^[가-힣]{2,5}$/.test(v(i-1))){
        let end=i+1;
        while(v(end+1) && (standaloneTime(v(end+2)) || standaloneTime(v(end+1))))end+=standaloneTime(v(end+1))?1:2;
        const start=i-1,parts=[part("상대 말풍선 · 이름과 시간",start,i+1,[field(".name",start),field(".kbubble",i),field(".time",i+1)])];
        for(let j=i+2;j<=end;j++){
          if(standaloneTime(v(j)))parts.push(part("시스템 문구",j,j,[field(".ksystem",j)]));
          else {parts.push(part("상대 말풍선 · 이름과 시간",j,j+1,[field(".kbubble",j),field(".time",j+1)]));j++;}
        }
        at("카톡","대화 전체",start,end,93,"발신자 아래에 메시지와 시각이 반복돼요. 대화 앱을 확인해 주세요.",{parts,selected:/카톡|단톡|톡방/.test(before()+" "+after(end))});contextThrough=end;return;
      }


      if(/^(?:[「『〔【\[-]\s*)?부재중\s*(?:전화|통화)\s*[\d,]+\s*(?:통|회|건)[.」』〕】\]]*$/.test(s) && !/^\[.*\]$/.test(s) ||
         /^[「『〔【[]?\s*(?:확인하지\s*않은|미확인|읽지\s*않은)\s*(?:메시지|메세지|문자)\s*[\d,]+\s*(?:통|건|개)[」』〕】\]]*$/.test(s)){
        take("전화·통화",/부재중/.test(s)?"부재중 전화 한 줄":"메시지 알림 한 줄",".notice-text",i,"휴대폰 알림의 종류와 건수가 한 줄에 표시돼요.");return;
      }
      if(/^\[(?:입금|출금|이체|송금)\s*[:：]?\s*[\d,]+\s*원?\]$/.test(s) && /거래|송금|입금|계좌/.test(before()+" "+after(i))){
        const end=oneBracket(next) && /입금자|송금자|보낸\s*사람/.test(before()+" "+after(i+1))?i+1:i;
        take("생활 알림","입금 알림",".bank-body",end,"거래 금액과 바로 뒤에 표시된 송금 정보를 찾았어요.");return;
      }
      if(/^(?:\[|【)?.{1,48}님[이가]\s*[\d,]+\s*(?:원|개|코인|별풍선).{0,12}(?:후원|기부)(?:하셨|했|했습)/.test(s)){
        const end=oneBracket(next) && !stateAction.test(next)?i+1:i;
        take("알림 미리보기","아이콘과 본문",".notice-text",end,"후원자·금액과 이어지는 후원 메시지예요.");return;
      }
      if(/^.{1,30}(?:께|에게)\s+(?:삼가|안녕|알리|전하)/.test(s) && /편지|서신|양피지/.test(before()) ||
         oneBracket(s) && /(?:편지|종이|서신)(?:지|를|가|의|에| 한|가방).{0,45}(?:펼|읽|적|열|발견|내용)/.test(before()) && !stateField.test(val)){
        take("메모·편지","양피지 편지",".letterbox",oneBracket(s)?ended(t=>oneBracket(t)&&!stateField.test(bare(t))):i,"편지를 읽는 장면에서 표시된 본문이에요.");return;
      }
      const rank=/^\d{1,3}위[.)\s].{1,90}(?:\d+\s*승|\d+\s*점|승점|득점)/;
      if(rank.test(s) && rank.test(next)){
        take("일반 박스","기본 박스",".box1",ended(t=>rank.test(t)),"순위·팀·경기 성적이 반복되는 결과표예요.");return;
      }
      if(/^[「『【\[\s]*(?:기밀\s*보고|.{1,20}\s공문)/.test(s) && /^(?:발신(?:처)?|수신(?:처)?|제목|작성자)\s*[:：]/.test(bare(next))){
        let end=ended(t=>/^(?:발신(?:처)?|수신(?:처)?|제목|작성자|검토자|(?:보안\s*)?등급|날짜|일시|개요)\s*[:：]/.test(bare(t)));
        if(/^개요\s*[:：]?\s*$/.test(bare(v(end))) && v(end+1))end++;
        if(/^[「『]/.test(s) && /[」』]$/.test(v(end+1)))end++;
        take("메모·편지","줄노트",".linememo",end,"공문 표제와 문서 항목이 순서대로 이어져요.");return;
      }
      if(/^\[발신자\s*[:：]/.test(s) && /^\[내용\s*[:：]/.test(next) && /메시지\s*창|게임|시스템/.test(before())){
        take("시스템·상태창","상태 알림",".ffl-i > p",i+1,"게임 메시지 창의 발신자와 내용이에요.");return;
      }
      if(/^(?:\[?긴급재난문자|\[?안전안내문자).{1,55}\d{1,2}:\d{2}/.test(s) && /대피|통제|방문|위험|바랍니다/.test(next)){
        at("생활 알림","재난문자 한 건",i,i+1,103,"재난문자의 기관·시각과 안내문이에요.",{fields:[field(".rdem-subject",i),field(".rdem-message",i+1)]});contextThrough=i+1;return;
      }
      if(/^(?:[\[〔【(]\s*)?(?:매칭률|매칭율|적합도)\s*[:：]?\s*[\d.]+%[\]〕】).]?$/.test(s) ||
         /^\d+(?:\.\d+)?%\.$/.test(s) && /검사|보고서|종이|수치/.test(before()+" "+after(i))){
        take("시스템·상태창","한 줄 시스템 메시지",".atext",i,"독립된 측정 수치가 표시돼요.");return;
      }
      if(/^[\[【<〈].{0,85}$/.test(s) && !oneBracket(s) && /^\[[^\]]{1,60}$/.test(s) &&
          (stateDisplay.test(before()) || /상태\s*이상|Lv\.\s*\d|능력치/u.test(s))){
        const quotedEffect=t=>/상태\s*이상/.test(s) && /^‘[^’]+’(?:과|와|의|을|를|이|가)/.test(t);
        let j=i+1;
        while(j<texts.length && j-i<=60 && (!/^[“‘"]|^\[[^\]]/.test(v(j)) || quotedEffect(v(j))) && !v(j).includes("]"))j++;
        if(v(j).endsWith("]")){take("시스템·상태창","상태 알림",".ffl-i > p",j,"여러 문단에 걸쳐 닫히는 상태창이에요.");return;}
      }
      if(oneBracket(s) && /상태\s*이상/.test(s) && stateAction.test(val) && /^\[상태\s*이상\s*[:：]/.test(next)){
        take("시스템·상태창","한 줄 시스템 메시지",".atext",i,"상태 이상 발동 뒤에 같은 상태의 상세 창이 열려요.");return;
      }
      const begins=stateField.test(val),follows=stateField.test(bare(next));
      if((begins && follows || follows && /^[\[<〈【].{1,90}[\]>〉】]$/u.test(s)) ||
         oneBracket(s) && (stateAction.test(val) || /(?:상태|진행|기도).{0,22}\d+\s*%/.test(val))){
        let end=ended(t=>stateField.test(bare(t)) || oneBracket(t) && stateAction.test(bare(t)));
        if(begins&&follows || follows&&end>=i+2 || stateDisplay.test(before()+" "+after(end)) || end>i){
          if(/노래|가사|노랫소리|간판/.test(before()+" "+after(end)) && !begins&&!follows)return;
          take("시스템·상태창","상태 알림",".ffl-i > p",end,"상태 표시의 연속 항목이나 창이 나타나는 지문을 확인했어요.",98);return;
        }
      }
      if(!oneBracket(s))return;
      if(/메신저|문자|메시지|메세지/.test(before()) && /(?:문자|메시지|메세지).{0,30}(?:보냈|보내|도착|수신|받았|전송|세\s*통)|(?:보내|받은|확인한)\s*(?:문자|메시지)/.test(before()) &&
         !/카톡|단톡|인스타|DM|게임|시스템/.test(before()) && !stateField.test(val) && !/[:：]|^\[.{1,20}(?:공문|기사|퀘스트)/.test(s)){
        take("문자",/(?:문자|메시지|메세지)(?:를|을)?\s*(?:보냈|보내|전송)/.test(v(i-1)) ? "내 문자" : "상대 문자",".bubble",ended(t=>oneBracket(t)&&!stateField.test(bare(t))&&!/[:：]/.test(t)),"전송·수신 지문에 이어지는 메시지 본문이에요.");return;
      }
    }


    for (let i=0;i<texts.length;i++) {
      contextScreen(i);
      wiki(i);news(i);blog(i);search(i);note(i);system(i);board(i);game(i);contact(i);alerts(i);ticket(i);boxed(i);
    }
    return proposals;
  }

  window.BookieAutoDocuments = function (rows) {
    const result=[];
    let indices=[],texts=[];
    function flush() {
      if (!texts.length) return;
      function original(span) {
        const item={...span,start:indices[span.start],end:indices[span.end]};
        if (span.fields) item.fields=span.fields.map(original);
        if (span.parts) item.parts=span.parts.map(original);
        return item;
      }
      result.push(...scan(texts,indices.map(n=>rows[n].text),indices).map(original));
      indices=[];texts=[];
    }
    rows.forEach((row,i)=>{
      const value=line(row);
      if (row.protected || /^(?:[.。]\s*){3,}$|^(?:[*＊※]\s*){3,}$/.test(value)) {flush();return;}
      if (value) {indices.push(i);texts.push(value);}
    });
    flush();
    return result;
  };
})();
