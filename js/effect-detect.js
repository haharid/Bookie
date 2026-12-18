// Candidates refer to the converted EPUB's paragraph positions. A partial
// paragraph uses UTF-16 offsets into row.text, so inline markup stays intact.
(function (effects) {
  'use strict';

  const chatCue = /카카오톡|카톡|(?:한테서?|에게서?|에서)\s*톡|톡(?:방|이\s*왔|을\s*(?:보냈|받았))/;
  const systemContext = /(?:퀘스트|던전|보스|늑대|몬스터|임무|레벨|처치|쓰러졌|쓰러졌다|사냥|보상|알림창|상태창|메시지창)/;
  // Match a whole status field. In a novel these nouns and results appear
  // together in dialogue, subordinate clauses and prose without punctuation.
  const systemField = /^(?:퀘스트|던전|보상|경험치|업적|레벨|스킬|아이템|칭호|능력치|포인트|임무|적정\s*조건|접속|재사용\s*대기(?:시간)?|체력|마력)\s*[:：]?\s*/;
  const systemQuantity = '[+＋−-]?\\s*(?:\\d{1,3}(?:,\\d{3})+|\\d+)(?:\\.\\d+)?(?:\\s*(?:%|％|개|점|회|초|분|골드|포인트))?';
  const systemResult = '(?:획득|달성|완료|실패|상승|부족|미달|성공|해제|지급|갱신|클리어|소모|증가|감소|오픈|업)';
  const quantityOrResult = new RegExp('^(?:' + systemQuantity + '(?:\\s*' + systemResult + ')?|' + systemResult + '(?:\\s*[:：]?\\s*' + systemQuantity + ')?)$');
  const ambiguousStatus = /^(?:완료|실패|성공)(?:됐다|되었다)[.!]?$/;
  function compactStatus(line) {
    const value = line.trim().replace(/[.!！]$/, '').trimEnd();
    const label = systemField.exec(value);
    return !!label && quantityOrResult.test(value.slice(label[0].length));
  }
  const proseEnd = /(?:이다|였다|는다|있다|없다|[았었]습니다)[.!?…]?[”」]?$/;
  function isNarration(line) {
    if (proseEnd.test(line)) return true;
    const ending = /([가-힣])다[.!?…]?[”」]?$/.exec(line);
    if (!ending) return false;
    const finalConsonant = (ending[1].charCodeAt(0) - 0xac00) % 28;
    return finalConsonant === 20 || finalConsonant === 4; // -었다, -한다
  }
  const titleMark = /^(?:\[제목\]|제목\s*[:：]|게시글\s*[:：])/;
  const authorMark = /^(?:\[(?:작성자|글쓴이)\]|(?:작성자|글쓴이|닉네임)\s*[:：|｜]\s*(?=\S))/;
  const countMark = /^(?:💬\s*)?댓글(?:\s*[\[(]?\s*[\d,]+\s*(?:개|건)?\s*[\])]?)?\s*[:：]?$/;
  const categoryMark = /^[\[【]?(?:연예|잡담|게시판|커뮤니티|.{1,18}(?:게시판|갤러리|커뮤니티))[\]】]?$/;
  const commentIntro = /댓글\s*반응(?:은|이|도)|댓글(?:들)?(?:은|이)\s*.{0,16}(?:달렸|이어졌|쏟아졌)/;
  const videoGuide = /(?:커뮤니티\s*가이드|가이드라인).{0,40}댓글을?\s*(?:작성|남겨)/;
  const videoReaction = /^👍\s*[\d.,만천]*\s*👎\s*[\d.,만천]*\s*💬(?:\s*[\d.,만천]+)?$/u;
  const socialMetric = /^(?:❐|⇆|♡|⛉|➤|┃)\s*[\d.,천만]*$|^💬\s*[\d.,천만]+\s*🔄|^@\S+$|^[\w.]+_[\w.]+$/;
  const profileFile = /^(?:\[|\()?\s*(?:profile|pf|프로필)(?:[_ -]?\d+)?\.(?:png|jpe?g|webp)\s*(?:\]|\))?$/i;
  const replyMark = /^(?:⤷|↳|└|ㄴ\s)/;
  const commentMark = /^(?:–|—|-(?=\s))/;
  const nameToken = /^[\p{L}\p{N}_♡♥★☆~.-]{1,16}$/u;
  const namedLine = /^\s*(?:\[\s*)?([^:\[\]：]{1,20}?)\s*[:：]\s*/;

  const text = row => (row.text || '').trim();
  const available = row => row && !row.protected && !!text(row);
  const bracket = value => /^\[[^\[\]]+\]$/.test(value);
  const bracketSequence = /^(?:\[[^\[\]]+\]\s*)+$/;
  const sender = value => {
    const match = namedLine.exec(value);
    return match && nameToken.test(match[1].trim()) ? match[1].trim() : '';
  };
  const primaryRole = value => {
    if (titleMark.test(value)) return 'title';
    if (authorMark.test(value)) return 'author';
    if (countMark.test(value)) return 'count';
    if (replyMark.test(value)) return 'reply';
    if (commentMark.test(value)) return 'comment';
    return 'body';
  };
  const candidate = (type,start,end,selected,reason,extra) =>
    Object.assign({type,start,end,selected,reason},extra);

  function rawBoundaries(rows,raw) {
    const occurrences = new Map(), totals = new Map(), used = new Map();
    const lines = typeof raw === 'string' ? raw.split(/\r\n?|\n/).map(line => line.trim()) : [];
    lines.forEach((line,index) => {
      if (!line) return;
      const both = index > 0 && index + 1 < lines.length && !lines[index-1] && !lines[index+1];
      if (!occurrences.has(line)) occurrences.set(line,[]);
      occurrences.get(line).push(both);
    });
    rows.forEach(row => totals.set(text(row),(totals.get(text(row)) || 0) + 1));
    return rows.map(row => {
      const line = text(row), matches = occurrences.get(line);
      if (!matches) return false;
      const index = used.get(line) || 0;
      used.set(line,index+1);
      // A removed/altered duplicate makes the occurrence order unreliable.
      return matches.length === totals.get(line) ? matches[index] : false;
    });
  }

  function contextRow(rows,index,step) {
    let row = rows[index];
    if (row && !row.protected && !text(row)) row = rows[index + step];
    return available(row) ? text(row) : '';
  }

  function parseChat(rows,start,end,before,after) {
    const speakers = {};
    const received = /(?:([\p{L}\p{N}_♡♥]{1,16})(?:한테서?|에게서?|로부터))?[^.]{0,40}(?:왔|도착|보내\s*왔|받았)/u.exec(before);
    const outgoing = /(?:내가|나는|난|내)\s*[^.]{0,16}(?:보낸|보냈|답장)/.test(after);
    const incomingName = received && /([\p{L}\p{N}_♡♥]{1,16})(?:한테서?|에게서?|로부터)/u.exec(before);
    let pending = '';
    const separate = separateNames(rows,start,end);
    for (let i=start;i<=end;i++) {
      const original = rows[i].text;
      const value = original.trim();
      if (!value) continue;
      const named = sender(value);
      if (separate.has(i)) {
        pending = value;
        speakers[i] = {name:value,nameOnly:true};
        continue;
      }
      const lastSent = !named && !pending && outgoing && i === end;
      const name = named || pending || (!lastSent && received && incomingName && incomingName[1]) || '';
      const direction = /^(?:나|내가|본인|me)$/i.test(name) || lastSent ? 'right' : name || received ? 'left' : 'right';
      let bodyStart = original.indexOf(value);
      let bodyEnd = bodyStart + value.length;
      if (bracket(value)) { bodyStart++; bodyEnd--; }
      if (named) bodyStart = original.indexOf(value) + namedLine.exec(value)[0].length;
      speakers[i] = {name,direction,bodyStart,bodyEnd};
      pending = '';
    }
    return speakers;
  }

  // A repeated identifier separated by message lines can be a speaker label.
  // Generic one-word lines alone would also match names, dialogue and prose.
  function separateNames(rows,start,end) {
    const positions = new Set();
    const labels = new Set();
    for (let i=start;i+2<=end;i++) {
      const name = text(rows[i]);
      if (nameToken.test(name) && name === text(rows[i+2]) && name !== text(rows[i+1])) labels.add(name);
    }
    for (let i=start;i<end;i++) if (labels.has(text(rows[i]))) positions.add(i);
    return positions;
  }

  function looksLikeMessage(value) {
    const framed = bracket(value);
    const field = framed ? value.slice(1,-1).trim() : value;
    if (compactStatus(field)) return false;
    const named = sender(value);
    if (named && systemField.exec(field)?.[0].match(/[:：]/)) return false;
    return framed || !!named;
  }
  function messageRuns(rows) {
    const ends = new Int32Array(rows.length);
    for (let i=rows.length-1;i>=0;i--) {
      ends[i] = available(rows[i]) && looksLikeMessage(text(rows[i])) ?
        (i+1 < rows.length && ends[i+1] >= i+1 ? ends[i+1] : i) : -1;
    }
    return ends;
  }

  function chatAt(rows,start,ends,lastChat) {
    const value = text(rows[start]);
    const before = contextRow(rows,start-1,-1);
    const cue = chatCue.test(before);
    const namedPair = available(rows[start+2]) && available(rows[start+1]) &&
      nameToken.test(value) && value === text(rows[start+2]) && value !== text(rows[start+1]);
    if (!looksLikeMessage(value) && !(cue && namedPair)) return null;
    let end = start;
    if (cue && namedPair) {
      while (available(rows[end]) && available(rows[end+1]) && text(rows[end]) === value) end += 2;
      end--;
    } else {
      end = ends[start];
    }
    const after = contextRow(rows,end+1,1);
    // After a confirmed conversation a single intervening narrative paragraph
    // can split the bubbles while still supplying the context for a reply.
    const bridge = lastChat?.selected && lastChat.end + 2 === start &&
      available(rows[start-1]) && !/(?:화면|휴대폰).{0,12}(?:껐|덮|내려놓)|다음 날|다음날|이튿날/.test(before);
    const certain = cue || chatCue.test(after) || bridge;
    if (!certain) {
      const name = sender(value);
      if (!name || /^(?:FW|RE|POV|From|To|Title|Subject|Date|진행|분류|합계|데뷔일|본명|직업|소속|생년월일|장르|출신|담당|활동기간|[A-Z]상)$/i.test(name)) return null;
      const nearby = rows.slice(Math.max(0,start-8),end+5).map(text).join('\n');
      if (/인터뷰|방송\s*사고|개인\s*프로필|\[Q[.：:]|(?:앨범|데뷔일|뮤직비디오)\s*[:：]/i.test(nearby)) return null;
      const speakers = new Set(rows.slice(start,end+1).map(r=>sender(text(r))).filter(Boolean));
      const isolatedQuestion = bracket(value) && /^[가-힣]{2,4}$/.test(name) && /[?？]\]$/.test(value);
      if (speakers.size < 2 && !isolatedQuestion) return null;
      if (!bracket(value) && ![...speakers].some(s=>/^(?:나|내가|me)$/i.test(s))) return null;
    }
    const aliasNeedsReview = namedPair && !/(?:한테서?|에게서?|로부터|내가\s*보낸)/.test(before);
    if (aliasNeedsReview) return candidate('chat',start,end,false,'별명이 누구인지 화자를 확인해 주세요.',
      {speakers:parseChat(rows,start,end,before,after)});
    return candidate('chat',start,end,!!certain,bridge?'카톡 사이의 서술 다음에 메시지가 이어져요.':certain?'앞뒤 지문에 카톡 단서가 있어요.':'화자 표시는 있지만 카톡인지 확인해 주세요.',
      {speakers:parseChat(rows,start,end,before,after)});
  }

  // The profile labels identify the conversation, not the author of every line.
  function profileChat(rows,start) {
    if (!profileFile.test(text(rows[start])) || !available(rows[start+1])) return null;
    const contact = text(rows[start+1]);
    if (contact.length>70 || profileFile.test(contact) || isNarration(contact)) return null;
    let first=start+2;
    if (rows[first]?.blank) first++;
    if (!available(rows[first])) return null;
    let end=first-1;
    for (let i=first;available(rows[i]);i++) {
      const line=text(rows[i]);
      if (profileFile.test(line) || countMark.test(line) || socialMetric.test(line) ||
          /^(?:[“‘「―]|(?:\*\s*){3}$)/.test(line) || isNarration(line) ||
          /(?:이었다|였다|같아 보였다|에 불과했다)[.!?…](?:\s|$)/.test(line)) break;
      end=i;
    }
    if (end<first) return null;
    const before=contextRow(rows,start-1,-1), after=contextRow(rows,end+1,1);
    const incoming=/(?:DM|쪽지|답장|문자|메시지|톡).{0,18}(?:알림|도착|왔|받았)|답장을?\s*기다리/.test(before);
    const outgoing=/(?:1\s*:\s*1|직접|DM|쪽지|메시지|문자|톡).{0,22}(?:보내|보냈|물어|찔러|연락)/.test(before);
    const replyReceived=end>first && /(?:위와\s*같은|이런|그런|짧은|이러한)\s*답장을?\s*받/.test(after);
    const speakers = {[start]:{header:'profile'},[start+1]:{header:'contact'}};
    for (let i=first;i<=end;i++) {
      const left=replyReceived ? i===end : incoming;
      speakers[i]={name:left?contact:'',direction:left?'left':'right',bodyStart:0,bodyEnd:rows[i].text.length};
    }
    const selected=!!(incoming || outgoing || replyReceived);
    return candidate('chat',start,end,selected,selected?'대화 프로필과 앞뒤의 발신·수신 단서가 있어요.':
      '대화 프로필은 확인됐어요. 메시지를 보낸 쪽을 확인해 주세요.',{speakers});
  }

  function boardRoles(rows,start,end) {
    const roles = {};
    let inComments=commentIntro.test(contextRow(rows,start-1,-1));
    for (let i=start;i<=end;i++) {
      if (!available(rows[i])) continue;
      const value=text(rows[i]);
      if (categoryMark.test(value) && i===start) {roles[i]='category';continue;}
      if (countMark.test(value) || videoGuide.test(value)) inComments=true;
      const role=primaryRole(value);
      if (videoReaction.test(value)) roles[i]='reactions';
      else if (videoGuide.test(value)) roles[i]='count';
      else if (role==='body' && inComments) roles[i]='comment';
      else if (role==='body' && (i===start || roles[i-1]==='category')) roles[i]='title';
      else roles[i]=role;
    }
    return roles;
  }

  function sourceLineIndexes(rows,raw) {
    // EPUB cleanup removes spacing and rewrites reply markers. Consult the
    // original line adjacency only when an occurrence can be aligned.
    const key=s=>s.replace(/[\s\u200b-\u200f\u2060-\u206f\ufeff]/g,'').replace(/^[└↳ㄴ]/,'⤷');
    const lines=(typeof raw==='string'?raw:'').split(/\r\n?|\n/);
    const groups=new Map(), used=new Map();
    for (let i=0;i<lines.length;i++) {
      const value=key(lines[i]);
      if (!value) continue;
      if (!groups.has(value)) groups.set(value,[]);
      groups.get(value).push(i);
    }
    let last=-1;
    return rows.map(row=>{
      const value=key(text(row)), hits=groups.get(value);
      if (!hits) return -1;
      let pos=used.get(value)||0;
      while (pos<hits.length && hits[pos]<=last) pos++;
      // Do not jump ahead to a duplicate from a much later, unrelated passage.
      if (pos===hits.length || (last>=0 && hits.length>1 && hits[pos]-last>24)) return -1;
      used.set(value,pos+1);last=hits[pos];return last;
    });
  }

  function anchoredBoards(rows,source) {
    const headers=[], introductions=[];
    rows.forEach((r,i)=>{
      const value=text(r);
      if (available(r) && value.startsWith('💬') && countMark.test(value)) headers.push(i);
      if (available(r) && commentIntro.test(value)) introductions.push(i);
    });
    const byStart=new Map();
    if (!headers.length && !introductions.length) return byStart;
    const gap=(left,right)=>source[left]>=0 && source[right]>=0 && source[right]-source[left]>1;
    const structuralBreak=value=>profileFile.test(value) || socialMetric.test(value) ||
      /^(?:#{1,3}\s*\d+화|(?:\*\s*){3}|―.+|[“‘「].*)$/.test(value);
    function startOfPost(header,previous) {
      // An explicit category at the top of a continuous post also covers
      // first-person forum writing that happens to end like narrative prose.
      for (let j=header-1;j>previous && available(rows[j]);j--) {
        const line=text(rows[j]);
        if (gap(j,j+1) || structuralBreak(line) || countMark.test(line) || replyMark.test(line)) break;
        if (categoryMark.test(line)) return j;
        if (source[j]<0 && header-j>=3) break;
      }
      let start=header;
      for (let j=header-1;j>previous && available(rows[j]);j--) {
        const line=text(rows[j]);
        if (gap(j,j+1) || structuralBreak(line) || countMark.test(line) || replyMark.test(line) ||
            videoReaction.test(line) || isNarration(line) && !categoryMark.test(line)) break;
        start=j;
        if (titleMark.test(line) || categoryMark.test(line)) break;
        if (source[j]<0 && header-j>=3) break;
      }
      return start;
    }
    const starts=headers.map((h,k)=>startOfPost(h,k ? headers[k-1] : -1));
    for (let k=0;k<headers.length;k++) {
      const header=headers[k], start=starts[k];
      const limit=k+1<headers.length?starts[k+1]:rows.length;
      let end=header, uncertain=false;
      for (let i=header+1;i<limit;i++) {
        if (rows[i].protected) break;
        const line=text(rows[i]);
        if (!line) {
          const next=rows[i+1];
          if (available(next) && (replyMark.test(text(next)) || commentMark.test(text(next)))) continue;
          break;
        }
        if (categoryMark.test(line) || titleMark.test(line) || structuralBreak(line) || countMark.test(line)) break;
        const marked=replyMark.test(line) || commentMark.test(line) || /^\(글쓴이\)/.test(line) || videoReaction.test(line);
        if (!marked) {
          const next=text(rows[i+1] || {});
          if (gap(i-1,i) && !replyMark.test(next)) break;
          if (isNarration(line) && !replyMark.test(next) && !/[ㅋㅎㅠㅜ]{2}/.test(line)) {
            uncertain=!gap(i,i+1) && !isNarration(next);
            break;
          }
        }
        end=i;
      }
      const orphan=start===header && !rows.slice(header+1,end+1).some(r=>/^\(글쓴이\)/.test(text(r)) || commentMark.test(text(r)));
      byStart.set(start,candidate('board',start,end,!uncertain && !orphan,
        orphan?'댓글 개수만으로 게시판을 구분하기 어려워요.':uncertain?'댓글과 다음 지문 사이의 경계를 확인해 주세요.':'댓글 머리표와 이어지는 본문·답글을 찾았어요.',
        {roles:boardRoles(rows,start,end)}));
    }
    // A narrator may introduce a comment feed without printing a count.
    // Only take a continuous run with an actual reply, starting after the
    // introduction and ending before the novel's voice resumes.
    for (const intro of introductions) {
      let start=intro+1;
      while (rows[start]?.blank && !rows[start].protected) start++;
      if (!available(rows[start]) || byStart.has(start)) continue;
      const roles={}; let end=start-1, replies=0;
      for (let i=start;available(rows[i]);i++) {
        const value=text(rows[i]), reply=replyMark.test(value);
        if (byStart.has(i) || structuralBreak(value) || categoryMark.test(value) ||
            countMark.test(value) || titleMark.test(value) || (i>start && gap(i-1,i)) ||
            (!reply && isNarration(value))) break;
        roles[i]=reply?'reply':'comment';
        if (reply) replies++;
        end=i;
      }
      if (replies && end>start) byStart.set(start,candidate('board',start,end,true,
        '댓글을 소개하는 지문 다음에 일반 댓글과 답글이 이어져요.',{roles}));
    }
    return byStart;
  }

  function boardAt(rows,start,source) {
    const first = text(rows[start]);
    if (replyMark.test(first)) {
      let end=start;
      while (available(rows[end+1]) && replyMark.test(text(rows[end+1])) &&
          !(source[end]>=0 && source[end+1]>source[end]+1)) end++;
      return end>start ? candidate('board',start,end,false,'답글만 이어져요. 게시글의 범위를 확인해 주세요.',
        {roles:boardRoles(rows,start,end)}) : null;
    }
    const category = categoryMark.test(first);
    const explicit = titleMark.test(first) || category;
    const header = available(rows[start+1]) && authorMark.test(text(rows[start+1]));
    if (!explicit && !header && (primaryRole(first) !== 'body' || first.length > 65 || isNarration(first) || chatCue.test(first) ||
        /^(?:[“‘―「]|[.·…]+$|[ㅤ\s]*⤷)/.test(first) || socialMetric.test(first) || profileFile.test(first))) return null;
    let end = start, comments = 0, seenMeta = false, uncertain = false, gap = false;
    for (let i=start+1;i<rows.length;i++) {
      if (rows[i].protected) break;
      const line = text(rows[i]);
      if (!line) { if (gap) break; gap = true; continue; }
      const role = primaryRole(line);
      if (!explicit && !header && !comments && !seenMeta && source[i-1]>=0 && source[i]>source[i-1]+1) break;
      if (categoryMark.test(line) || (role === 'title' && !(category && i===start+1)) ||
          (role === 'author' && i!==start+1 && !(category && i===start+2))) break;
      const reaction=videoReaction.test(line);
      if (reaction && !(explicit || header || seenMeta || comments)) break;
      const paired=(explicit || header || seenMeta) && (videoReaction.test(text(rows[i+1] || {})) ||
        /^\(글쓴이\)/.test(line) || !isNarration(line) && replyMark.test(text(rows[i+1] || {})));
      if (role === 'body' && !reaction && !paired) {
        if (comments || seenMeta || (gap && !explicit && !header) ||
            ((explicit || header) && i > start+1 && isNarration(line) && (!header || i > start+2))) {
          const scene = /(?:화면|휴대폰|핸드폰|게시판|게시글|브라우저|노트북).{0,24}(?:껐|끄|덮|닫|내려놓|꺼졌|꺼진)/.test(line);
          uncertain = (comments > 0 || seenMeta) && !scene && !chatCue.test(line) && !titleMark.test(line);
          break;
        }
        // An implicit title needs nearby, positive board evidence. Don't pull a
        // chapter's opening prose into a post found much further down the page.
        if ((!explicit && !header && i > start+1) || chatCue.test(line)) break;
      }
      if (role === 'comment' || role === 'reply' || paired) comments++;
      if (role === 'count') seenMeta = true;
      gap = false;
      end = i;
    }
    if (!(explicit || header || seenMeta || comments >= 2)) return null;
    if (category && !seenMeta && !comments && !titleMark.test(text(rows[start+1] || {}))) return null;
    if (end === start) return null;
    const roles = boardRoles(rows,start,end);
    const dashList = !explicit && !header && !seenMeta && !Object.values(roles).includes('reply');
    return candidate('board',start,end,!uncertain && !dashList,uncertain?'마지막 댓글 뒤 문단의 경계를 확인해 주세요.':
      dashList?'대시가 댓글인지 일반 목록인지 확인해 주세요.':'제목·본문 또는 댓글의 배열이 이어져요.',{roles});
  }

  function systemAt(rows,i,boundaries) {
    const value = text(rows[i]);
    if (value.length > 190 || /[“「]/.test(value)) return [];
    const allBrackets = bracketSequence.test(value);
    const near = systemContext.test(contextRow(rows,i-1,-1)) || /알림창|상태창|알림\s*메시지|시스템\s*(?:창|메시지)/.test(contextRow(rows,i+1,1));
    const realBlank = boundaries[i] || (rows[i-1] && rows[i+1] &&
      !rows[i-1].protected && !rows[i+1].protected && !text(rows[i-1]) && !text(rows[i+1]));
    const parts = allBrackets ? Array.from(rows[i].text.matchAll(/\[([^\[\]]+)\]/g)) : [];
    const repeated = parts.length > 1;
    function test(str,range) {
      const strong = compactStatus(str);
      if (!strong && !(ambiguousStatus.test(str.trim()) && (near || realBlank))) return null;
      const selected = strong && (near || realBlank || allBrackets || !/[.!?]$/.test(str));
      return candidate('system',i,i,!!selected, selected?'알림 문구와 형식이 일치해요.':'앞뒤 문맥에서 시스템 알림인지 확인해 주세요.',range);
    }
    if (!allBrackets) return [test(value)].filter(Boolean);
    return parts.map(p => test(p[1],repeated?{from:p.index,to:p.index+p[0].length}:undefined)).filter(Boolean);
  }

  function detect(rows,raw) {
    const bounds = rawBoundaries(rows,raw);
    const ends = messageRuns(rows);
    const source = sourceLineIndexes(rows,raw);
    const boards = anchoredBoards(rows,source);
    const starts = [...boards.keys()].sort((a,b)=>a-b);
    let nextBoard=0;
    const found = [];
    let lastChat = null;
    for (let i=0;i<rows.length;i++) {
      if (!available(rows[i])) continue;
      while (nextBoard<starts.length && starts[nextBoard]<i) nextBoard++;
      const profile = profileChat(rows,i);
      if (profile) { found.push(profile); i=profile.end; lastChat=null; continue; }
      let board = boards.get(i);
      if (!board) {
        board=boardAt(rows,i,source);
        if (board && nextBoard<starts.length && board.end>=starts[nextBoard]) board=null;
      }
      if (board) { found.push(board); i = board.end; lastChat = null; continue; }
      const system = systemAt(rows,i,bounds);
      if (system.length) {
        const before = contextRow(rows,i-1,-1), after = contextRow(rows,i+1,1);
        if (bracket(text(rows[i])) && (chatCue.test(before) || chatCue.test(after))) {
          const reason = '카톡 지문과 시스템 알림 문구가 겹쳐요. 효과를 골라 주세요.';
          system.forEach(entry=>{ entry.selected=false; entry.reason=reason; });
          found.push(candidate('chat',i,i,false,reason,{speakers:parseChat(rows,i,i,before,after)}));
        }
        found.push(...system); lastChat = null; continue;
      }
      const chat = chatAt(rows,i,ends,lastChat);
      if (chat) { found.push(chat); i = chat.end; lastChat = chat; }
    }
    return found;
  }

  function shape(value) {
    if (profileFile.test(value)) return 'profile';
    const role = primaryRole(value);
    if (role !== 'body') return role;
    if (sender(value)) return bracket(value) ? 'named-bracket' : 'named';
    if (bracket(value)) return 'bracket';
    if (/^(?:\[[^\[\]]+\]\s*){2,}$/.test(value)) return 'brackets';
    if (!value) return 'blank';
    return 'plain';
  }

  function signature(rows,entry) {
    return fragment(rows,entry).map(row => shape(text(row)));
  }

  function fragment(rows,entry) {
    return rows.slice(entry.start,entry.end+1).map((row,k) => {
      const start = k === 0 ? entry.from : undefined;
      const end = k === entry.end-entry.start ? entry.to : undefined;
      return start == null && end == null ? row : {...row,text:row.text.slice(start || 0,end)};
    });
  }

  const normalized = value => value.replace(/\d+(?:[.,]\d+)*/g,'#').replace(/\s+/g,' ').trim();

  // Learn manual layouts from the selected source. A counter bar can be a
  // separate paragraph or a suffix of the preceding message in another book.
  const icon = String.raw`(?:\p{Extended_Pictographic}|[♡♥☆★⇆❐⛉┃])(?:[\uFE0E\uFE0F]|\p{Emoji_Modifier}|\u200D\p{Extended_Pictographic})*`;
  const amount = String.raw`[+＋−-]?\p{Nd}+(?:[.,，．]\p{Nd}+)*(?:\s*(?:[kmb천만억]|개|회|건|명|점|%))?\+?`;
  const counter = new RegExp("("+icon+")\\s*(?:"+amount+")?","giu");
  const namedCounter = new RegExp("([\\p{L}][\\p{L}_-]{0,19})\\s*[:：]?\\s*"+amount,"giu");
  const bar = new RegExp("(?:"+icon+")\\s*(?:"+amount+")?(?:[\\s|｜·•/,]*(?:"+icon+")\\s*(?:"+amount+")?)*\\s*$","iu");
  const clock = "(?:(?:오[전후]|[AP]M)\\s*)?(?:[01]?\\d|2[0-3])[:：][0-5]\\d(?:[:：][0-5]\\d)?(?:\\s*[AP]M)?";
  const stamp = "(?:\\["+clock+"\\]|\\("+clock+"\\)|"+clock+"(?=$|[\\s:：]))";
  const speakerLabel = "(?:\\[[^\\[\\]:：\\n]{1,24}\\]|@[\\p{L}\\p{N}_.-]{1,20}|[\\p{L}_][\\p{L}\\p{N}_.-]{0,19})";
  const messagePatterns=[
    [new RegExp("^(\\s*"+speakerLabel+"(?=[\\s(\\[:：])\\s*[:：]?\\s*)("+stamp+"\\s*[:：]?\\s*)(\\S[\\s\\S]*)$","iu"),["name","time","body"]],
    [new RegExp("^(\\s*"+stamp+"\\s*)("+speakerLabel+"\\s*[:：]\\s*)(\\S[\\s\\S]*)$","iu"),["time","name","body"]],
    [new RegExp("^(\\s*"+speakerLabel+"\\s*[:：]\\s*)(\\S[\\s\\S]*?)(\\s+"+stamp+"\\s*)$","iu"),["name","body","time"]],
    [/^(\s*\[[\p{L}\p{N}_.-]{1,20}\s*[:：]\s*)(\S[\s\S]*?)(\]\s*)$/u,["name","body","frame"]]
  ];
  const timeOnly = new RegExp("^"+stamp+"$","iu");
  function messageParts(value) {
    for (const [regex,roles] of messagePatterns) {
      const match=regex.exec(value);
      if (!match) continue;
      let pos=0;
      return roles.map((role,i)=>{
        const from=pos; pos+=match[i+1].length;
        return {from,to:pos,role};
      });
    }
    return null;
  }
  function layoutParts(value) {
    const reactions=window.BookieAutoSocial?.xReactions(value);
    if (reactions) return [{from:0,to:value.length,key:"counts x:"+reactions.map(r=>r.label.replace(/\s/g,"")).join("|")}];
    if (timeOnly.test(value.trim())) return [{from:0,to:value.length,key:"time"}];
    const message=messageParts(value);
    if (message) return [{from:0,to:value.length,key:"message "+message.map(p=>p.role).join(" ")}];
    const hit = bar.exec(value);
    if (hit) {
      const icons = [...hit[0].matchAll(counter)].map(m=>m[1].replace(/[\uFE0E\uFE0F]|\p{Emoji_Modifier}/gu,""));
      const standalone=!value.slice(0,hit.index).trim(), counted=/\p{Nd}/u.test(hit[0]);
      // A decorative emoji at the end of a sentence is not a footer.
      if (new Set(icons).size>=2 && (counted || standalone || /[\s|｜·•/,]/u.test(hit[0].trim())) || standalone && counted) {
        const footer = {from:hit.index,to:value.length,key:"icons "+icons.join(" ")};
        if (value.slice(0,hit.index).trim()) return [{from:0,to:hit.index,key:""},footer];
        footer.from=0;
        return [footer];
      }
    }
    const t = value.trim();
    const fields = t.match(/^[\p{L}][\p{L}\p{N} _.-]{0,24}?(?=\s*[:：]\s*\S)/u);
    const label = /^\[([^\[\]:：]{1,24})\]\s*(?=\S)/u.exec(t);
    const namedCounts = [...t.matchAll(namedCounter)];
    let key = "";
    if (namedCounts.length > 1 && !t.replace(namedCounter,"").replace(/[\s|｜·•/,]/gu,"")) {
      key = "counts "+namedCounts.map(m=>m[1].toLowerCase()).join("|");
    } else if (fields && !(/\s\d{1,2}$/.test(fields[0]) && /^\s*[:：]\d{2}(?!\d)/.test(t.slice(fields[0].length)))) {
      key = "field "+fields[0].trim().replace(/\s+/g," ").toLowerCase();
    }
    else if (label) key = "label "+label[1].trim();
    else if (/^@[\p{L}\p{N}_.-]+$/u.test(t)) key = "handle";
    else if (replyMark.test(t)) key = "reply";
    else if (commentMark.test(t)) key = "comment";
    else if (/^[•●○▪▸▶※]\s*\S/u.test(t)) key = "bullet "+Array.from(t)[0];
    else if (/^[\[【][\p{L}\p{N}_ -]{1,24}[\]】]$/u.test(t)) key = "heading "+t;
    return [{from:0,to:value.length,key}];
  }

  // When an author styled the label or each counter separately, keep those
  // smaller slots as well. Their text (including punctuation) comes from the target.
  function inlineParts(value,key) {
    if (key.startsWith("message ")) return messageParts(value);
    let cuts=[];
    if (key.startsWith("counts x:")) cuts=window.BookieAutoSocial.xReactions(value).slice(1).map(r=>r.start);
    else if (key.startsWith("field ")) cuts=[value.search(/[:：]/)+1];
    else if (key.startsWith("label ")) cuts=[value.indexOf("]")+1];
    else if (key.startsWith("icons ") || key.startsWith("counts ")) {
      const tokens=[...value.matchAll(key.startsWith("icons ") ? counter : namedCounter)];
      cuts=tokens.slice(1).map(m=>m.index);
    }
    const edges=[0,...cuts.filter(i=>i>0 && i<value.length),value.length];
    return edges.slice(1).map((end,i)=>({from:edges[i],to:end}));
  }

  const classTokens = row => (row.className || '').trim().split(/\s+/).sort().join(' ');
  function layoutUnits(rows,base=0) {
    const units = [];
    rows.forEach((row,i)=>{
      if (!text(row) && row.blank && !row.protected) return;
      for (const part of layoutParts(row.text)) {
        units.push({...part,index:base+i,classes:classTokens(row),protected:row.protected || !text(row)});
      }
    });
    return units;
  }

  function fullTextSelected(rows,example) {
    return !rows[example.start].text.slice(0,example.from ?? 0).trim() &&
      !rows[example.end].text.slice(example.to ?? rows[example.end].text.length).trim();
  }

  // Only vary the number of free paragraphs when both ends have an explicit
  // marker. At an open boundary, taking extra prose could consume narration.
  function alignLayout(pattern,units,start) {
    const groups=[];
    let pos=start;
    function fits(k,other) {
      const unit=pattern[k];
      if (!other || other.protected || unit.classes!==other.classes) return false;
      if (unit.key===other.key) return true;
      // A caption may begin with "Q:" or "관전 포인트:" and still belong
      // to its counter bar. Metadata headers cannot stand in for a comment.
      return !unit.key && /^(?:icons|counts) /.test(pattern[k+1]?.key || "") && other.key.startsWith("field ") &&
        !/^(?:field )(?:작성자|닉네임|이름|제목|댓글|시간|author|subject|date|time)$/i.test(other.key);
    }
    for (let k=0;k<pattern.length;k++) {
      const unit=pattern[k], first=pos;
      if (!fits(k,units[pos])) return null;
      pos++;
      if (!unit.key && pattern[k-1]?.key && pattern[k+1]?.key) {
        while (fits(k,units[pos])) pos++;
      }
      groups.push([first,pos]);
    }
    return groups;
  }

  function manualLayout(rows,source,sourceRows,example,add) {
    if (!fullTextSelected(sourceRows,example) || source.some(row=>row.protected)) return false;
    const original = layoutUnits(source);
    if (!original.length || original.some(unit=>unit.protected)) return false;
    // One or several plain paragraphs between two marked fields describe
    // the same variable run. Keep every original row for HTML transfer.
    const pattern=[];
    for(let i=0;i<original.length;i++){
      const unit=original[i];
      pattern.push(unit);
      if(unit.key || !original[i-1]?.key)continue;
      let next=i+1;
      while(next<original.length && !original[next].key && original[next].classes===unit.classes)next++;
      if(original[next]?.key)i=next-1;
    }
    // Common body classes are not an identifying feature. A distinctive
    // class inside a chapter with other paragraph classes can identify a slot.
    let literal=false;
    if (!pattern.some(unit=>unit.key)) {
      const classes = new Set(pattern.map(unit=>unit.classes));
      const usable=sourceRows.filter(available);
      const distinctive=classes.size>1 || pattern[0].classes &&
        usable.filter(row=>classTokens(row)===pattern[0].classes).length<=usable.length/2;
      literal=!distinctive;
    }
    const units = layoutUnits(rows);
    for (let i=0; i+pattern.length<=units.length; i++) {
      const head=units[i];
      if (units[i-1]?.index === head.index) continue;
      const groups=alignLayout(pattern,units,i);
      if (!groups) continue;
      const last=groups.at(-1)[1]-1, tail=units[last];
      if (units[last+1]?.index === tail.index) continue;
      if (literal && !pattern.every((part,k)=>normalized(text(source[part.index]))===normalized(text(rows[units[i+k].index])))) continue;
      add(candidate("original",head.index,tail.index,true,literal ? "원문의 문구와 숫자 형식이 같아요." : "예시와 표식·문단 순서가 같아요."));
      i=last;
    }
    return !literal; // Keep the existing named-dialogue matcher for unmarked samples.
  }
  function matchWindow(source,target) {
    const sourceShapes = source.map(row => shape(text(row)));
    const exactShape = target.every((row,i) => row && !row.protected && shape(text(row)) === sourceShapes[i]);
    if (!exactShape) return false;
    if (source.every((row,i) => normalized(text(row)) === normalized(text(target[i])))) return true;
    if (sourceShapes.some(s => !['plain','blank','bracket','comment','reply'].includes(s))) return true;
    if (sourceShapes.includes('comment') && sourceShapes.includes('reply') &&
        sourceShapes.some(s=>s==='plain' || s==='title')) return true;
    const names = separateNames(source,0,source.length-1);
    if (names.size && Array.from(names).every(i => separateNames(target,0,target.length-1).has(i))) return true;
    // Enable work-specific recurring status lines such as "마력 +10" while
    // rejecting a generic handpicked paragraph or an isolated pair of brackets.
    return source.every((row,i) => {
      const a = normalized(text(row)), b = normalized(text(target[i]));
      const key = /^\[?([^:\]：]{2,24})[:：]/.exec(a);
      return a === b || (key && b.startsWith(key[0]));
    });
  }

  function sameSystem(source,target) {
    if (source.length !== target.length) return false;
    return source.every((row,index) => {
      const left = text(row), right = text(target[index]);
      if (bracket(left) !== bracket(right)) return false;
      const original = bracket(left) ? left.slice(1,-1) : left;
      const targetValue = bracket(right) ? right.slice(1,-1) : right;
      const a = normalized(original), b = normalized(targetValue);
      if (a === b) return true;
      if (compactStatus(original) || compactStatus(targetValue)) return false;
      // An example may define its own field, but sharing only "보상:" is
      // insufficient. A free-form sentence cannot replace a short label value.
      const field = /^([\p{L}][\p{L}\d ]{0,23}?)\s*[:：]\s*([\p{L}\d#]+(?: [\p{L}\d#]+){0,2})$/u;
      const leftField = field.exec(a), rightField = field.exec(b);
      if (!leftField || !rightField || leftField[1] !== rightField[1]) return false;
      const lhs = leftField[2].split(' '), rhs = rightField[2].split(' ');
      if (lhs.length !== rhs.length || /(?:다|고|며|면서|는데|지만|려고|기를|거나|기에|해서|도록|하는|하던|기로)$/.test(rhs[rhs.length-1])) return false;
      return lhs.length === 1 || lhs[lhs.length-1] === rhs[rhs.length-1];
    });
  }

  // A hand-selected fragment may sit inside a larger prose paragraph. Match
  // its literal wording with variable numeric fields, preserving both margins.
  function literalPattern(value,flags,atStart,atEnd) {
    if (!value.trim()) return null;
    const pattern = value.split(/(\d+(?:[.,]\d+)*|\s+)/).filter(Boolean).map(part => {
      if (/^\d/.test(part)) return '\\d+(?:[.,]\\d+)*';
      if (/^\s/.test(part)) return '\\s+';
      return Array.from(part, char => '\\^$.*+?()[]{}|'.includes(char) ? '\\' + char : char).join('');
    }).join('');
    return new RegExp((atStart?'^':'')+pattern+(atEnd?'$':''),flags);
  }

  const separator = value => /^(?:[◈◇◆✦✧※*＊━─═┌└┐┘=―—–\-·•]\s*){4,}$/u.test(value);
  const frameShape = value => value.replace(/\s/g,"").replace(/(.)\1+/gu,"$1");
  const postTitle = value => titleMark.test(value) || /^(?:\[[^\[\]]{1,30}\]\s*\S|\[(?:제목|게시글)\s*[:：].+\]|\[[^\[\]]{4,140}\])$/u.test(value) || /^\[[^\[\]]{1,30}\]\s+\S/u.test(value);
  const postCount = value => /^(?:💬\s*)?[\[【(]?\s*댓글(?:\s*수)?\s*[:：]?\s*[\[(]?\s*[\d,.천만]+\s*(?:개|건)?\s*[\])]?\s*[\]】)]?$/u.test(value) || countMark.test(value);
  function postRole(value) {
    if (replyMark.test(value)) return "reply";
    if (commentMark.test(value)) return "comment";
    if (postCount(value)) return "count";
    if (/^[([]?\s*(?:조회\s*수?|추천\s*수?|작성일|등록일)\s*[:：]?\s*\d/u.test(value)) return "meta";
    if (authorMark.test(value) || /^\[(?:작성자|글쓴이)\s*[:：]/u.test(value)) return "author";
    if (/^[\[(](?:사진|이미지|영상(?:재생)?|동영상|파일|첨부)(?:\s*(?:링크|첨부|재생))?(?:\s*[:：].*)?[\])]$/u.test(value)) return "attachment";
    if (/^(?:\[내용\s*[:：]?\s*\]|내용\s*[:：])$/u.test(value)) return "body";
    return "body";
  }
  const postCache=new WeakMap();
  const screenCache=new WeakMap();
  function screens(rows,raw) {
    if (screenCache.has(rows)) return screenCache.get(rows);
    const list=[];
    const value=i=>text(rows[i] || {});
    for(let i=0;i<rows.length;i++){
      if (!available(rows[i])) continue;
      const platform=window.BookieAutoSocial?.platform(value(i));
      const status=/^[\[【](?:상태창|스테이터스|상태 정보)[\]】]$/.test(value(i));
      // Menu-headed rooms use the social detector's full message boundaries below.
      if (platform==="카톡" && window.BookieAutoSocial.isKakaoRoomHeader(value(i))) continue;
      if(!status && !["인스타 DM","카톡","문자","디스코드","버블"].includes(platform))continue;
      let end=i;const roles={[i]:"header"};
      for(let j=i+1;j<rows.length&&!rows[j].protected;j++){
        if(rows[j].blank)continue;
        const s=value(j);
        if(status ? !/^\[[^\[\]:：]{1,32}\s*[:：].+\]$/.test(s) :
            !/^(?:[\p{L}\d_@. -]{1,23}\s*[:：]\s*\S|\[[^\]]{1,24}\]\s+\S)/u.test(s))break;
        end=j;roles[j]=status?"field":/^(?:나|me)\s*[:：]/i.test(s)?"out":"in";
      }
      if(end>i)list.push({start:i,end,roles,group:status?"시스템·상태창":platform,variant:"header-list"});
    }
    for (const c of effects.detectAll?.(rows,raw,{},null) || []) {
      if(!c.selected || c.start===c.end || list.some(p=>p.start===c.start&&p.end===c.end)) continue;
      const group=c.autoGroup || c.preset?.group || c.type;
      // Board and X have their own grammar for whole posts and selected subparts.
      if(["게시판","board","X"].includes(group))continue;
      const roles={};
      let tree;
      if(c.autoRows?.length && c.html)tree=[...effects.fragment(c.html).querySelectorAll("*")];
      for (const [n,i] of c.autoRows || []) {
        const node=tree?.[n];
        if(node)roles[i]=node.className || node.parentElement?.className || node.localName;
      }
      for(let i=c.start;i<=c.end;i++) if(!rows[i].blank && !roles[i]){
        roles[i]=c.speakers?.[i]?.direction || effects.layoutParts(rows[i].text)[0]?.key || "body";
      }
      const room=group==="카톡" && window.BookieAutoSocial?.isKakaoRoomHeader(value(c.start));
      list.push({start:c.start,end:c.end,group,variant:room ? "kakao-room-menu" : c.preset?.label || c.type,roles});
    }
    screenCache.set(rows,list);return list;
  }
  const commentName=/^(?:익명(?:\s*[\d,]+)?|작성자|글쓴이|글쓴이입니다)$/u;
  const omission=/^(?:[.·…⋯]\s*)+$/u;
  function namedComment(value) {
    return commentName.test(value.replace(replyMark,"").trim());
  }
  function sourcePosts(rows) {
    if (postCache.has(rows)) return postCache.get(rows);
    const posts=[], live=[];
    rows.forEach((r,i)=>{if (r.protected || !r.blank && text(r)) live.push(i);});
    const val=k=>text(rows[live[k]] || {});
    const ok=k=>k>=0 && k<live.length && !rows[live[k]].protected;
    const isTitle=k=>ok(k) && postRole(val(k))==="body" && !namedComment(val(k)) && (postTitle(val(k)) ||
      ok(k+1) && authorMark.test(val(k+1)) ||
      (ok(k+1) && /^(?:author|meta|attachment)$/.test(postRole(val(k+1))) || ok(k-1) && (separator(val(k-1)) || /(?:게시판|게시글|커뮤니티).{0,20}(?:열었|클릭|접속)/.test(val(k-1)))) && val(k).length<=100 && !isNarration(val(k)));
    for(let k=0;k<live.length;k++) {
      if (!isTitle(k)) continue;
      let title=k,category=-1;
      if (/^(?:\[.*(?:베스트|게시판|갤러리|커뮤니티|핫글).*\]|연예|잡담)$/.test(val(k)) && isTitle(k+1)) {category=k;title++;}
      const roles={}, first=category===k?k:title;
      if(category>=0) roles[live[category]]="category";
      roles[live[title]]="title";
      let j=title+1, end=title, feedback=false, meta=false,marked=false, named=false;
      const units=[];
      for(;ok(j);j++){
        const s=val(j),role=postRole(s);
        // A name and its following message are one comment, even when the
        // manuscript uses two paragraphs. Stop before the next post or screen.
        if (feedback && namedComment(s) && ok(j+1) && !namedComment(val(j+1)) &&
            !isTitle(j+1) && !window.BookieAutoSocial?.handle.test(val(j+1))) {
          const kind=replyMark.test(s)?"reply":"comment";
          roles[live[j]]=kind;roles[live[j+1]]=kind;
          units.push({start:live[j],end:live[j+1],role:kind});
          end=++j;named=true;marked=true;continue;
        }
        if (named && omission.test(s)) {
          let next=j+1;
          while(ok(next) && omission.test(val(next))) next++;
          if (!ok(next) || !namedComment(val(next))) break;
          while(j<next){roles[live[j]]="omission";end=j++;}
          j--;continue;
        }
        if (named) break;
        const newTitle=isTitle(j) && (postTitle(s) || /^(?:author|meta)$/.test(postRole(val(j+1))));
        if(separator(s) || /^(?:[“‘"「『]|(?:\*\s*){3})/u.test(s) || newTitle && role==="body" && !/^\[내용\s*[:：]?\s*\]$/u.test(s)) break;
        if(!feedback && role==="body" && !meta && !marked && j-title>1 && isNarration(s)) break;
        if(feedback && role==="body" && (!postCount(val(j-1)) && !replyMark.test(val(j+1)) || isNarration(s))) break;
        if(/(?:게시글|댓글|화면).{0,30}(?:달리기 시작|쏟아지기 시작|올라오자마자|닫았다|내려놓았다)/.test(s))break;
        if(role==="author"||role==="meta"||role==="attachment")meta=true;
        if(/^(?:count|comment|reply)$/.test(role)) feedback=true;
        if(role==="comment"||role==="reply")marked=true;
        roles[live[j]]=feedback && role==="body"?"comment":role;end=j;
        if(!meta&&!feedback&&j-title>30)break;
      }
      if(!marked && !(meta && (feedback || Object.values(roles).includes("attachment")))) continue;
      // A standalone bracket label before prose is ambiguous without post evidence.
      if(!meta&&!feedback || !meta&&!Object.values(roles).includes("count") && !titleMark.test(val(title)) && !(ok(first-1) && separator(val(first-1))) &&
          !/^\[[^\]]+\]\s+\S/u.test(val(title)) && !/\]$/.test(val(title))) continue;
      const left=ok(first-1) && separator(val(first-1)) ? live[first-1] : null;
      const right=ok(end+1) && separator(val(end+1)) ? live[end+1] : null;
      posts.push({start:live[first],end:live[end],left,right,roles,units});k=end;
    }
    postCache.set(rows,posts);return posts;
  }

  // Read whole, ordered X control rows. Keep original offsets for styles, links
  // and punctuation, even when the next post uses different labels or units.
  const reactionToken=/(💬|답글|🔄|🔁|⇆|↻|리트윗|재게시|재포스트|인용(?:\s*(?:게시물|트윗))?|🤍|♡|♥|❤|마음(?:\s*에\s*들어\s*요)?|좋아요|조회(?:\s*수)?|노출)\uFE0F?\s*[:：]?\s*(\p{Nd}+(?:[,，]\p{Nd}{3})*(?:[.．]\p{Nd}+)?(?:\s*[천만억kmb])?)(?:\s*(?:회|개))?/diuy;
  const reactionGap=/[\s·•|｜/／,，\u200B\u2060]*/uy;
  function postReactions(value) {
    const parts=[];
    let index=value.search(/\S/u);
    while (index>=0 && index<value.length && parts.length<5) {
      reactionToken.lastIndex=index;
      const match=reactionToken.exec(value);
      if (!match) return null;
      const [,label,number]=match;
      const role=/^(?:💬|답글)/u.test(label)?"reply":/^(?:🔄|🔁|⇆|↻|리트윗|재게시|재포스트)/u.test(label)?"repost":
        label.startsWith("인용")?"quote":/^(?:조회|노출)/u.test(label)?"view":"like";
      parts.push({label,start:index,value:number,offset:match.indices[2][0],role});
      reactionGap.lastIndex=reactionToken.lastIndex;
      reactionGap.exec(value);
      index=reactionGap.lastIndex;
    }
    const roles=new Set(parts.map(p=>p.role));
    if(index!==value.length || roles.size!==parts.length || !roles.has("repost") || !roles.has("like"))return null;
    return parts;
  }

  // A footer belongs to the account above it. A selection can also include
  // the account/body pairs after that footer, up to the next metered account.
  const xRunCache=new WeakMap();
  function xRuns(rows,social) {
    if(xRunCache.has(rows))return xRunCache.get(rows);
    const runs=[];let run=[], blanks=0;
    const controls=/^(?:(?:재게시|재포스트|리트윗|인용(?:\s*(?:게시물|트윗))?|마음(?:에\s*들어요)?|좋아요|답글|🔄|🔁|⇆|↻|♡|♥|❤️?|💬)\s*\d+(?:[.,]\d+)*(?:\s*[천만억kmb])?(?:\s*(?:회|개))?\s*[·|]?\s*)+$/iu;
    function finish(){
      if(run.length)runs.push(run);
      run=[];
    }
    for(let i=0;i<rows.length;i++){
      const row=rows[i],s=text(row);
      if(row.protected){finish();blanks=0;continue;}
      if(!s){if(++blanks>3)finish();continue;}
      const account=run.at(-1);
      if(s.includes("@") && social.handle.test(s) && !/(?:^|\s)[\w.+-]+@[\w-]+(?:\.[\w-]+)+$/.test(s)){
        if(account && account.bodyEnd===account.start)finish();
        run.push({start:i,bodyEnd:i,end:i,footer:null});
      }else if(account){
        if(social.xFooter.test(s) || controls.test(s) || postReactions(s)){
          if(account.bodyEnd===account.start)finish();
          else {account.footer??=i;account.end=i;}
        }else if(account.footer!=null || social.platform(s) || social.instagramLikes.test(s) ||
            social.igComments.test(s) || social.reply.test(s) || authorMark.test(s) || postCount(s) ||
            separator(s) || videoGuide.test(s) || videoReaction.test(s) || titleMark.test(s) ||
            authorMark.test(text(rows[i+1]||{})) || isNarration(s) && (blanks || /^(?:그는|나는|그녀는|그러자|그때|혹시나|화면을|휴대폰을|스마트폰을)\s/.test(s))){
          finish();
        }else{account.bodyEnd=i;account.end=i;}
      }
      blanks=0;
    }
    finish();xRunCache.set(rows,runs);return runs;
  }
  function xContinuation(rows,example,sourceRows,social) {
    if(!social?.handle.test(text(sourceRows[example.start])) || social.xFooter.test(text(sourceRows[example.end])) ||
        postReactions(text(sourceRows[example.end])))return null;
    let sourceAccounts;
    for(const run of xRuns(sourceRows,social)){
      const first=run.findIndex(a=>a.start===example.start && a.footer!=null);
      if(first<0)continue;
      const last=run.findIndex(a=>a.end===example.end && a.footer==null && a.bodyEnd>a.start);
      if(last<=first)return null;
      sourceAccounts=run.slice(first,last+1);
      if(sourceAccounts.slice(1).some(a=>a.footer!=null || a.start===a.bodyEnd))return null;
      break;
    }
    if(!sourceAccounts)return null;
    const roles=(items,list)=>{
      const result={};
      for(const [n,a] of list.entries()){
        result[a.start]=n?"tail-account":"lead-account";
        for(let i=a.start+1;i<=a.end;i++)if(!items[i].blank)
          result[i]=a.footer!=null && i>=a.footer?"reactions":n?"tail-body":"lead-body";
      }
      return result;
    };
    const sourceRoles=roles(sourceRows,sourceAccounts),found=[];
    for(const run of xRuns(rows,social)){
      for(let i=0;i<run.length;i++){
        if(run[i].footer==null)continue;
        let j=i+1;
        while(j<run.length && run[j].footer==null && run[j].bodyEnd>run[j].start)j++;
        if(j===i+1)continue;
        const targetAccounts=run.slice(i,j);
        found.push({start:run[i].start,end:run[j-1].end,sourceGroup:"X 이어지는 계정",sourceAccounts,targetAccounts,
          sourceRoles,targetRoles:roles(rows,targetAccounts)});
        i=j-1;
      }
    }
    return found;
  }

  // Only an explicitly nested two-card example is anchored at the final
  // reaction line. Earlier accounts may belong to the preceding conversation.
  function nestedXPair(items,example) {
    const social=window.BookieAutoSocial,code=example.html ?? example.customHtml;
    if(!code || !social || !fullTextSelected(items,example))return null;
    const last=text(items[example.end]);
    if(!social.xFooter.test(last) && !postReactions(last))return null;
    const post=social.xAccountPosts(items,true).find(p=>p.end===example.end && p.accounts.at(-2)===example.start);
    if(!post)return null;
    try{
      const boxes=effects.fragment(code).querySelectorAll(".snsbox.sns-x");
      if(boxes.length===2 && boxes[0].contains(boxes[1]))return post;
    }catch{ /* Keep the usual matcher for unfinished HTML. */ }
    return null;
  }

  function sourceMatches(rows,example,sourceRows,raw,sourceRaw) {
    if (!fullTextSelected(sourceRows,example)) return null;
    const {start,end}=example, value=text(sourceRows[start]);
    const social=window.BookieAutoSocial;
    const continuation=xContinuation(rows,example,sourceRows,social);
    if(continuation)return continuation;
    if (social && (social.xFooter.test(text(sourceRows[end])) || postReactions(text(sourceRows[end])))) {
      const pair=nestedXPair(sourceRows,example);
      const seed=pair || social.xAccountPosts(sourceRows,true).find(post=>post.start===start && post.end===end);
      if (seed) {
        const accounts=post=>pair ? post.accounts.slice(-2) : post.accounts;
        const roles=(items,post)=>{
          const result={},headers=accounts(post);
          for (const [n,header] of headers.entries()) {
            result[header]="account-"+n;
            for (let j=header+1;j<(headers[n+1] ?? post.end);j++) if (!items[j].blank) result[j]="post-body-"+n;
          }
          result[post.end]="reactions";return result;
        };
        const sourceRoles=roles(sourceRows,seed);
        return social.xAccountPosts(rows,true).filter(post=>pair ? post.accounts.length>=2 : post.accounts.length===seed.accounts.length)
          .map(post=>({start:accounts(post)[0],end:post.end,sourceGroup:"X",sourceRoles,targetRoles:roles(rows,post)}));
      }
    }
    if(start===end && (bracket(value) || separator(value))) {
      const targets=[];
      rows.forEach((r,i)=>{
        if(!available(r) || classTokens(r)!==classTokens(sourceRows[start]))return;
        if(bracket(value) ? bracket(text(r)) : separator(text(r)) && frameShape(text(r))===frameShape(value)) targets.push({start:i,end:i});
      });
      return targets;
    }
    const seed=sourcePosts(sourceRows).find(p=>(p.left??p.start)<=start && (p.right??p.end)>=end);
    if(!seed){
      if(start===end)return null;
      const screen=screens(sourceRows,sourceRaw).find(p=>p.start===start&&p.end===end);
      if(!screen)return null;
      return screens(rows,raw).filter(p=>p.group===screen.group && p.variant===screen.variant)
        .map(p=>({start:p.start,end:p.end,sourceGroup:screen.group,sourceRoles:screen.roles,targetRoles:p.roles}));
    }
    const framed=start===seed.left&&end===seed.right;
    const full=start===seed.start&&end===seed.end;
    const roleGroup=r=>r==="reply"?"comment":r;
    const keys=Object.keys(seed.roles).map(Number).filter(i=>i>=start&&i<=end);
    if(!keys.length)return null;
    const group=roleGroup(seed.roles[keys[0]]);
    const siblings=Object.keys(seed.roles).map(Number).filter(i=>roleGroup(seed.roles[i])===group);
    const commentUnit=seed.units.find(u=>u.start===start && u.end===end);
    const run=!framed&&!full&&keys.every(i=>roleGroup(seed.roles[i])===group) && keys.length===siblings.length;
    const singleRole=!framed && !full && !run && start===end && !!seed.roles[start];
    if(!framed&&!full&&!run&&!singleRole&&!commentUnit)return null;
    const targets=[];
    for(const p of sourcePosts(rows)){
      let a=p.start,b=p.end;
      const layout={sourceRoles:seed.roles,targetRoles:p.roles,sourceUnits:seed.units,targetUnits:p.units,sourceGroup:"게시판"};
      if(commentUnit && !full){
        for(const u of p.units) if(u.role===commentUnit.role)targets.push({...layout,start:u.start,end:u.end});
        continue;
      }
      if(singleRole){
        for(const [index,role] of Object.entries(p.roles))if(role===seed.roles[start]){
          const i=Number(index);targets.push({start:i,end:i,sourceRoles:seed.roles,targetRoles:p.roles});
        }
        continue;
      }
      if(framed){
        if(p.left==null||p.right==null||frameShape(text(rows[p.left]))!==frameShape(value)||frameShape(text(rows[p.right]))!==frameShape(text(sourceRows[end])))continue;
        a=p.left;b=p.right;
      }else if(full && seed.roles[start]==="title" && p.roles[a]==="category"){
        a=Number(Object.keys(p.roles).find(k=>p.roles[k]==="title"));
      }else if(run){
        const indices=Object.keys(p.roles).map(Number).filter(i=>roleGroup(p.roles[i])===group);
        if(!indices.length)continue;
        a=indices[0];b=indices.at(-1);
        if(Object.keys(p.roles).some(i=>i>=a&&i<=b&&roleGroup(p.roles[i])!==group))continue;
      }
      targets.push({start:a,end:b,...layout,...(framed&&{sharedFrame:true})});
    }
    return targets;
  }


  // Compute a fresh source range before transferring the template. Reusing
  // the old HTML here would put text from beyond the boundary into the EPUB.
  function beforeEffect(rows,c,barrier){
    let end=barrier.start,to=barrier.from || 0;
    if(end<c.start || end===c.start && to<=(c.from??0))return null;
    if(!to || !rows[end].text.slice(end===c.start ? c.from??0 : 0,to).trim()){
      end--;to=undefined;
    }
    while(end>=c.start && rows[end].blank)end--;
    // A clipped account must still contain some of its message.
    if(c.targetAccounts?.some(a=>a.start===end)){
      end--;to=undefined;
      while(end>=c.start && rows[end].blank)end--;
    }
    if(end<c.start)return null;
    const clipped={...c,end,to,selected:true,stoppedAtEffect:true};
    for(const key of ["html","customHtml","transferIssue","blockedReason","sharedFrame"])delete clipped[key];
    if(c.targetAccounts)clipped.targetAccounts=c.targetAccounts.filter(a=>a.start<=end).map(a=>({...a,end:Math.min(a.end,end),
      bodyEnd:Math.min(a.bodyEnd,end),footer:a.footer!=null && a.footer<=end?a.footer:null}));
    if(c.targetRoles)clipped.targetRoles=Object.fromEntries(Object.entries(c.targetRoles).filter(([i])=>Number(i)<=end));
    if(c.targetUnits)clipped.targetUnits=c.targetUnits.filter(u=>u.start<=end).map(u=>({...u,end:Math.min(u.end,end)}));
    return clipped;
  }

  function similar(rows,example,sourceRows,raw,sourceMatch) {
    sourceRows = sourceRows || rows;
    if (!example || !sourceRows[example.start] || !sourceRows[example.end]) return [];
    const source = fragment(sourceRows,example);
    const original = example.type === 'original';
    if (original && source.every(row => row.blank || !text(row))) return [];
    const classes = original ? source.map(classTokens) : null;
    const sameSourceClasses = window => !original || window.every((row,i) => classTokens(row) === classes[i]);
    const found = [], occupied = new Set();
    const weakSystem = example.type === 'system' && source.length === 1 &&
      ambiguousStatus.test(text(source[0]).replace(/^\[|\]$/g,''));
    const sourceSignature = signature(sourceRows,example).filter(s => s !== 'blank');
    const originalSpeakers = example.type === 'chat' && example.speakers ?
      describe(sourceRows,example.start,example.end,'chat').speakers : null;
    const originalRoles = example.type === 'board' ? boardRoles(sourceRows,example.start,example.end) : null;
    // Adjacent messages, replies and body paragraphs may repeat a different
    // number of times in another occurrence.
    const condensed = sig => sig.filter((s,i) => s !== sig[i-1]).join('|');
    const boardStructure = roles => condensed(Object.values(roles).filter(role => !['author','count','category','reactions'].includes(role)));
    function applyBoardRoles(entry) {
      if (!originalRoles || !example.roles || !entry.roles) return;
      const corrections = new Map();
      for (const [i,role] of Object.entries(originalRoles)) {
        if (!corrections.has(role)) corrections.set(role,[]);
        corrections.get(role).push(example.roles[i] || role);
      }
      const targetRoles = Object.entries(entry.roles);
      for (const [role,revised] of corrections) {
        if (revised.every(r => r === role)) continue;
        const dest = targetRoles.filter(([,r])=>r === role);
        const uniform = revised.every(r => r === revised[0]);
        if (!uniform && dest.length !== revised.length) {
          entry.blockedReason = '예시와 문단 수가 달라 직접 바꾼 게시판 역할을 구분할 수 없어요.';
          entry.selected = false; return;
        }
        dest.forEach(([index],k)=>{entry.roles[index] = uniform ? revised[0] : revised[k];});
      }
    }
    function add(entry) {
      if(effects.sameRegion && !effects.sameRegion(rows,entry.start,entry.end))return;
      if (example.preserveText || sourceMatch) entry.preserveText=true;
      applyBoardRoles(entry);
      if (originalSpeakers && entry.speakers) {
        for (const [i,speaker] of Object.entries(entry.speakers)) {
          const j = example.start + Number(i) - entry.start;
          const correction = example.speakers[j];
          if (correction?.direction && !speaker.nameOnly && correction.direction !== originalSpeakers[j]?.direction &&
              (correction.name === speaker.name || entry.end-entry.start === example.end-example.start)) {
            speaker.direction = correction.direction;
          }
        }
      }
      if ((example.html ?? example.customHtml) != null && effects.transfer) {
        const html = effects.transfer(sourceRows,example,rows,entry);
        if (html) {
          entry.html=html;
          if (example.preset) entry.preset={...example.preset};
        }
        else {
          entry.selected = false;
          entry.transferIssue = '구성은 같지만 수정한 HTML의 본문과 대상 문단을 일대일로 연결할 수 없어요.';
        }
      }
      found.push(entry);
      for (let i=entry.start;i<=entry.end;i++) occupied.add(i);
    }
    if (original || sourceMatch) {
      const structural=sourceMatches(rows,example,sourceRows,raw,sourceMatch?.raw ?? (sourceRows===rows?raw:undefined));
      if (structural) {
        for (const data of structural) {
          const roleData=describe(rows,data.start,data.end,example.type);
          if(example.type==="board" && data.targetRoles && data.sourceGroup!=="X") roleData.roles={...data.targetRoles};
          add({...candidate(example.type,data.start,data.end,true,"선택한 원문의 역할과 경계가 같아요.",roleData),...data});
        }
        return found;
      }
    }
    if (sourceMatch) {
      // An entire detected conversation or post can have optional or repeated
      // roles. Keep that existing source matcher for full examples only.
      if (sourceMatch.sourceType && sourceMatch.sourceType!=="original") {
        const {start,end,from,to}=example;
        for (const span of similar(rows,{type:sourceMatch.sourceType,start,end,from,to},sourceRows,raw)) {
          add({...span,type:example.type,...describe(rows,span.start,span.end,example.type)});
        }
      }
      const {start,end,from,to}=example;
      const spans=similar(rows,{type:"original",start,end,from,to},sourceRows,raw);
      const detected=found.slice();
      for (const span of spans) {
        if (detected.some(entry=>entry.start<=span.end && span.start<=entry.end &&
          !(entry.end===span.start && (entry.to ?? Infinity)<=(span.from ?? 0)) &&
          !(span.end===entry.start && (span.to ?? Infinity)<=(entry.from ?? 0)))) continue;
        add({...span,type:example.type,...describe(rows,span.start,span.end,example.type)});
      }
      return found.sort((a,b)=>a.start-b.start || (a.from||0)-(b.from||0));
    }
    // A hand-picked source fragment can also lie in an automatic candidate.
    // The editor checks applied and excluded ranges when presenting each hit.
    for (const entry of original ? [] : detect(rows,raw)) {
      if (entry.type !== example.type) {
        if (entry.selected) for(let i=entry.start;i<=entry.end;i++) occupied.add(i);
        continue;
      }
      if (originalRoles && entry.roles) {
        if (boardStructure(entry.roles) !== boardStructure(originalRoles)) continue;
      } else if (condensed(signature(rows,entry).filter(s=>s!=='blank')) !== condensed(sourceSignature)) continue;
      if (example.type === 'system' && !sameSystem(source,fragment(rows,entry))) continue;
      if (example.type === 'board' && !entry.selected && entry.reason.includes('일반 목록')) continue;
      if (!weakSystem) entry.selected = true;
      add(entry);
    }
    if (weakSystem) return found;
    if (original && manualLayout(rows,source,sourceRows,example,add)) return found;
    if ((example.from != null || example.to != null) && !(original && fullTextSelected(sourceRows,example))) {
      const one = source.length === 1;
      const isolatedAlerts = example.type === 'system' && one &&
        bracketSequence.test(text(sourceRows[example.start]));
      const first = literalPattern(source[0].text,'g',false,!one);
      const last = !one && literalPattern(source[source.length-1].text,'',true,false);
      if (!first || (!one && !last)) return found;
      for (let start=0;start+source.length<=rows.length;start++) {
        const end = start+source.length-1;
        const window = rows.slice(start,end+1);
        if (!sameSourceClasses(window) || window.some((r,k)=>r.protected || occupied.has(start+k))) continue;
        if (isolatedAlerts && !bracketSequence.test(text(rows[start]))) continue;
        if (!one && !source.slice(1,-1).every((r,k)=>normalized(text(r))===normalized(text(window[k+1])))) continue;
        const ending = !one && last.exec(rows[end].text);
        if (!one && !ending) continue;
        for (const match of rows[start].text.matchAll(first)) {
          const from = match.index, to = one ? from+match[0].length : ending[0].length;
          add(candidate(example.type,start,end,true,'선택한 구간의 문구와 숫자 형식이 같아요.',
            {...describe(rows,start,end,example.type),from,to}));
        }
      }
      return found.sort((a,b)=>a.start-b.start || (a.from||0)-(b.from||0));
    }
    for (let start=0; start+source.length<=rows.length; start++) {
      const end = start+source.length-1;
      if (occupied.has(start) || occupied.has(end)) continue;
      const window = rows.slice(start,end+1);
      if (!sameSourceClasses(window) || window.some((row,k) => row.protected || occupied.has(start+k))) continue;
      if (original && source.length === 1 && !bracket(text(source[0])) && sender(text(source[0])) &&
          sender(text(source[0])) !== sender(text(window[0]))) continue;
      if (!(example.type === 'system' ? sameSystem(source,window) : matchWindow(source,window))) continue;
      const extra = describe(rows,start,end,example.type);
      add(candidate(example.type,start,end,true,'선택한 예시와 문단 구성이 같아요.',extra));
    }
    return found.sort((a,b)=>a.start-b.start || (a.from||0)-(b.from||0));
  }

  function describe(rows,start,end,type) {
    if (type === 'chat') {
      const profile=available(rows[start]) && profileChat(rows,start);
      if (profile && profile.end===end) return {speakers:profile.speakers};
      return {speakers:parseChat(rows,start,end,contextRow(rows,start-1,-1),contextRow(rows,end+1,1))};
    }
    if (type === 'board') return {roles:boardRoles(rows,start,end)};
    return {};
  }

  Object.assign(effects,{detect,similar,postReactions,nestedXPair,beforeEffect,sourcePosts,postRole,separator,describe,layoutParts,inlineParts,alignLayout,sourceLineIndexes,isNarration});
})(window.BookieEffects = window.BookieEffects || {});
