// The editor works with the final XHTML. Paragraph indexes are stable across previews.
(() => {
  "use strict";
  const XHTML = "http://www.w3.org/1999/xhtml";
  const EPUB = "http://www.idpf.org/2007/ops";
  const fail = message => { throw new Error(message); };
  const rowDocuments = new WeakMap();

  // Keep source offsets in UTF-16, the units used by textarea selections.
  // An unfinished token stays opaque to commands operating on manuscript text.
  function* markupTokens(source) {
    const namePattern=/^<(\/?)([\p{L}_:][\p{L}\p{N}\p{M}_:.-]*)(?=[\s/>]|$)/u;
    for (let start=source.indexOf("<");start>=0;){
      let end=start+1, kind="invalid", name="", selfClosing=false, complete=false;
      let delimiter;
      if (source.startsWith("<!--",start)) {kind="comment";delimiter="-->";end=start+4;}
      else if (source.startsWith("<![CDATA[",start)) {kind="cdata";delimiter="]]>";end=start+9;}
      else if (source.startsWith("<?",start)) {kind="instruction";delimiter="?>";end=start+2;}
      if (delimiter) {
        const stop=source.indexOf(delimiter,end);
        complete=stop>=0;
        end=complete ? stop+delimiter.length : source.length;
      } else {
        const declaration=source.startsWith("<!",start);
        let quote="", brackets=0;
        while (end<source.length) {
          const ch=source[end];
          if (quote) { if (ch===quote) quote=""; }
          else if (ch==='"' || ch==="'") quote=ch;
          else if (declaration && ch==="[") brackets++;
          else if (declaration && ch==="]" && brackets) brackets--;
          else if (ch===">" && !brackets) {end++;complete=true;break;}
          else if (ch==="<" && !brackets) break;
          end++;
        }
        const raw=source.slice(start,end), match=namePattern.exec(raw);
        if (declaration) kind="declaration";
        else if (match) {
          name=match[2];
          if (!match[1]) {
            kind="open"; selfClosing=/\/\s*>$/.test(raw);
          } else if (!complete || /^\s*>$/.test(raw.slice(match[0].length))) kind="close";
        }
      }
      yield {start,end,kind,name,selfClosing,complete};
      start=source.indexOf("<",end);
    }
  }

  // The code editor holds body fragments. Their two standard bindings are
  // inherited from the chapter, but a standalone XMLSerializer cannot see it.
  // Work on real attributes while retaining the exact spelling of all other
  // source, including deliberately unfinished manual fragments.
  function cleanNamespaces(source, inChapter=true) {
    if (!source.includes("xmlns")) return source;
    // An ordinary chapter has each binding just once on its root, even
    // when it contains thousands of paragraphs.
    if (!inChapter && source.indexOf(XHTML)===source.lastIndexOf(XHTML) &&
        source.indexOf(EPUB)===source.lastIndexOf(EPUB)) return source;
    const stack=[{name:"",xmlns:inChapter ? XHTML : null,"xmlns:epub":inChapter ? EPUB : null}];
    const parts=[];
    let copied=0;
    for (const {kind,name,start,end,complete,selfClosing} of markupTokens(source)) {
      if (!complete || kind==="invalid") break;
      if (kind==="close") {
        if (stack.length>1 && stack.pop().name!==name) break;
        continue;
      }
      if (kind!=="open") continue;
      const parent=stack.at(-1), scope={...parent,name};
      const tag=source.slice(start,end);
      if (tag.includes("xmlns")) {
        const attrs=/\s+([^\s"'<>/=]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/gy;
        let pos=name.length+1, m;
        const declared=new Set(), redundant=[];
        attrs.lastIndex=pos;
        while ((m=attrs.exec(tag))) {
          pos=attrs.lastIndex;
          const key=m[1];
          if (key!=="xmlns" && key!=="xmlns:epub") continue;
          if (declared.has(key)) return source;
          declared.add(key);
          const uri=m[2] ?? m[3];
          if (uri===parent[key] && uri===(key==="xmlns" ? XHTML : EPUB)) {
            redundant.push([start+m.index,start+pos]);
          }
          scope[key]=uri;
        }
        if (!/^\s*\/?>$/.test(tag.slice(pos))) break;
        for (const [from,to] of redundant) {parts.push(source.slice(copied,from));copied=to;}
      }
      if (!selfClosing) stack.push(scope);
    }
    return copied ? parts.join("")+source.slice(copied) : source;
  }

  let chapterRoot;
  function serializeFragment(node) {
    if (node.nodeType!==1) return new XMLSerializer().serializeToString(node);
    chapterRoot ??= fragment("");
    chapterRoot.replaceChildren(node.cloneNode(true));
    const whole=new XMLSerializer().serializeToString(chapterRoot);
    return cleanNamespaces(whole.slice(whole.indexOf(">")+1,-6));
  }
  const serializeDocument=doc=>cleanNamespaces(new XMLSerializer().serializeToString(doc),false);

  function parse(source,fragmentPrefix = 0) {
    const doc = new DOMParser().parseFromString(source, "application/xml");
    const error = doc.getElementsByTagNameNS("*", "parsererror")[0];
    if (error) {
      const detail = error.textContent.trim();
      const position = /line\s+(\d+)\s+at column\s+(\d+)/i.exec(detail);
      if (fragmentPrefix && position) {
        const line = Number(position[1]);
        const column = Math.max(1,Number(position[2]) - (line === 1 ? fragmentPrefix : 0));
        const issue = new Error(`효과 HTML ${line}행 ${column}열의 태그와 속성을 확인해 주세요.`);
        issue.line = line; issue.column = column; throw issue;
      }
      fail("XHTML 형식을 확인해 주세요. " + detail.slice(0, 220));
    }
    return doc;
  }

  function fragment(html) {
    const wrapper = '<div xmlns="' + XHTML + '" xmlns:epub="' + EPUB + '">';
    return parse(wrapper + html + "</div>",wrapper.length).documentElement;
  }

  // These processing instructions exist only in the working XML tree. They
  // mark exact tag boundaries without adding elements to the user's fragment.
  const boundaryTag = "bookie-edge-" + Math.random().toString(36).slice(2);
  const partialBlocks = new WeakSet();
  function codeError(html, offset, message) {
    const prefix=html.slice(0,offset);
    const error=Error(message);
    error.line=prefix.split("\n").length;
    error.column=offset-prefix.lastIndexOf("\n");
    return error;
  }
  function boundaryFragment(html, recordId=0) {
    const stack=[], close=[];
    const tokens=/<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<\?[\s\S]*?\?>|<\/?[\w:.-]+(?:[^<>"']|"[^"]*"|'[^']*')*>/g;
    for (const match of html.matchAll(tokens)) {
      const tag=match[0], m=/^<(\/?)([\w:.-]+)/.exec(tag);
      if (!m || tag.endsWith("/>")) continue;
      const name=m[2], offset=match.index;
      if (!m[1]) stack.push({name,offset,length:tag.length});
      else if (stack.length) {
        if (stack.pop().name!==name) {
          throw codeError(html,offset,"</"+name+">와 짝이 맞는 여는 태그를 확인해 주세요.");
        }
      } else {
        if (!/^<\/[\w:.-]+\s*>$/.test(tag) || !safeTags.has(name)) {
          throw codeError(html,offset,"닫는 태그 </"+name+">를 확인해 주세요.");
        }
        close.push({name,offset,length:tag.length});
      }
    }
    if (!stack.length && !close.length) return {root:fragment(html),open:[],close:[]};
    const edge=(kind,item)=>"<?"+boundaryTag+" "+kind+" "+item.name+" "+item.offset+" "+recordId+"?>";
    let balanced="", at=0;
    for (const item of close) {
      balanced+=html.slice(at,item.offset)+edge("close",item);
      at=item.offset+item.length;
    }
    balanced+=html.slice(at);
    for (let i=stack.length-1;i>=0;i--) balanced+=edge("end",stack[i])+"</"+stack[i].name+">";
    const root=fragment(balanced);
    partialBlocks.add(root);
    // Typing just an opening or closing tag adds a boundary around the
    // selected source. Whitespace between nested tags is permitted.
    const oneSide=stack.length && !close.length ? stack : !stack.length && close.length ? close : null;
    let sourceAt=null;
    if (oneSide) {
      let cursor=0;
      const onlyTags=oneSide.every(item=>{
        const whitespace=!html.slice(cursor,item.offset).trim();
        cursor=item.offset+item.length;
        return whitespace;
      });
      if (onlyTags && !html.slice(cursor).trim()) sourceAt=stack.length ? "open" : "close";
    }
    return {root,open:stack.map(e=>e.name),close:close.map(e=>e.name),sourceAt};
  }

  function restoreBoundaryCode(html) {
    const end=new RegExp("<\\?"+boundaryTag+" end ([\\w:.-]+) \\d+ \\d+\\?></\\1>","g");
    const close=new RegExp("<\\?"+boundaryTag+" close ([\\w:.-]+) \\d+ \\d+\\?>","g");
    return html.replace(end,"").replace(close,"</$1>");
  }

  function rows(xhtml) {
    const doc = parse(xhtml);
    const body = doc.getElementsByTagNameNS("*", "body")[0];
    if (!body) fail("회차 본문을 찾을 수 없어요.");
    const elements = Array.from(body.querySelectorAll("p,h1,h2,h3,h4,h5,h6"));
    const firstInGame = new Map();
    const items = elements.map((el, index) => {
      const text = el.textContent;
      const className = el.getAttribute("class") || "";
      const gameBox = el.closest(".pre1");
      const game = el.localName === "p" && !el.closest("aside,nav,table,figure,ol,ul") &&
        (gameBox ? el.parentElement === gameBox : /(?:^|\s)chat(?:_\w+)?(?:\s|$)/.test(className));
      if (gameBox && !firstInGame.has(gameBox)) firstInGame.set(gameBox, index);
      const protectedRow = el.localName !== "p" || !!el.closest("aside,nav,table,figure,ol,ul,.pre1,.bb,.kchat,.chat-box") ||
        /(?:^|\s)(?:chat(?:_\w+)?|fb|flashback)(?:\s|$)/.test(className) ||
        /^(?:\s*[*＊※]\s*){3,}$/.test(text);
      return { index, text, className, blank: !text.trim() && !el.querySelector("img,svg"),
        protected: protectedRow, game, gameGroup: gameBox ? firstInGame.get(gameBox) : index, html: serializeFragment(el) };
    });
    rowDocuments.set(items, { doc, elements });
    return items;
  }

  function elementFor(items, i) {
    return rowDocuments.get(items)?.elements[i] || fragment(items[i].html).firstElementChild;
  }
  function sameRegion(items,start,end) {
    const elements=rowDocuments.get(items)?.elements;
    if (!elements || start===end) return true;
    let next=start+1;
    for (let el=elements[start].nextSibling;el;el=el.nextSibling) {
      if (el===elements[next]) { if (next++===end) return true; }
      else if (el.nodeType===1 || el.nodeType===3 && el.textContent.trim()) return false;
    }
    return false;
  }

  function limits(items, c) {
    if (!Number.isInteger(c.start) || !Number.isInteger(c.end) || c.start < 0 || c.end < c.start || c.end >= items.length) {
      fail("효과를 넣을 시작·끝 문단을 확인해 주세요.");
    }
    if (!["original", "chat", "system", "board"].includes(c.type)) fail("효과 종류를 확인해 주세요.");
    const selected = items.slice(c.start, c.end + 1);
    if (selected.some(row => row.protected)) {
      const group = selected[0].gameGroup;
      if (!c.replaceGame || !selected.every(row => row.game && row.gameGroup === group) ||
          items[c.start - 1]?.gameGroup === group || items[c.end + 1]?.gameGroup === group ||
          (c.from ?? 0) !== 0 || (c.to ?? items[c.end].text.length) !== items[c.end].text.length) {
        fail("제목·각주는 보호돼요. 게임 효과 교체는 한 게임 묶음 전체를 선택해 주세요.");
      }
    }
    const from = c.from ?? 0;
    const to = c.to ?? items[c.end].text.length;
    if (!Number.isInteger(from) || !Number.isInteger(to) || from < 0 || from > items[c.start].text.length ||
        to < 0 || to > items[c.end].text.length || (c.start === c.end && from >= to)) {
      fail("선택한 글자 범위를 확인해 주세요.");
    }
    return { from, to };
  }

  // Clone the selected characters with their inline markup. An anchor or ID-bearing
  // inline element cannot be divided across two output paragraphs.
  function piece(el, lo, hi) {
    const length = el.textContent.length;
    if (lo === 0 && hi === length) return el.cloneNode(true);
    const shell = el.cloneNode(false);
    if (lo !== 0) shell.removeAttribute("id");
    let cursor = 0;
    function visit(node, parent) {
      const start = cursor;
      const end = start + (node.textContent || "").length;
      if (node.nodeType === 3 || node.nodeType === 4) {
        cursor = end;
        if (lo < end && hi > start) parent.appendChild(el.ownerDocument.createTextNode(node.data.slice(Math.max(0, lo - start), hi - start)));
        return;
      }
      if (node.nodeType !== 1) return;
      if (start === end) {
        if (lo <= start && (start < hi || (hi === length && start === hi))) parent.appendChild(node.cloneNode(true));
      } else if (lo <= start && end <= hi) {
        parent.appendChild(node.cloneNode(true));
        cursor = end;
      } else if (lo < end && hi > start) {
        if (node.hasAttribute("id") || node.localName === "a") fail("링크나 책갈피 안에서 범위를 나눌 수 없어요.");
        const part = node.cloneNode(false);
        parent.appendChild(part);
        Array.from(node.childNodes).forEach(child => visit(child, part));
      } else cursor = end;
    }
    Array.from(el.childNodes).forEach(node => visit(node, shell));
    return shell;
  }

  function block(doc, tag, cls) {
    const el = doc.createElementNS(XHTML, tag);
    if (cls) el.setAttribute("class", cls);
    return el;
  }

  function sourceParts(items, c) {
    const { from, to } = limits(items, c);
    return items.slice(c.start, c.end + 1).map((row, offset) => {
      const i = c.start + offset;
      const lo = i === c.start ? from : 0;
      const hi = i === c.end ? to : row.text.length;
      const node = piece(elementFor(items, i), lo, hi);
      if (c.replaceGame && c.type !== "original" && row.game) {
        for (const cls of Array.from(node.classList)) if (/^chat(?:_\w+)?$/.test(cls)) node.classList.remove(cls);
      }
      return { i, lo, hi, node };
    });
  }

  const boardClasses = {category:"bb-n", title:"bb-t", author:"bb-a", body:"bb-c",
      comment:"bb-m", reply:"bb-m", count:"bb-count", reactions:"bb-count"};
  function boardRole(row, idx, candidate) {
    if (candidate.roles?.[idx]) return candidate.roles[idx];
    if (/^\s*⤷/.test(row)) return "reply";
    if (/^\s*–/.test(row)) return "comment";
    return idx === candidate.start ? "title" : "body";
  }

  function mark(el, index, enabled) {
    if (enabled) el.setAttribute("data-effect-row", String(index));
  }

  function defaultBlock(items, c, annotated) {
    const parts = sourceParts(items, c);
    const doc = parts[0].node.ownerDocument;
    const wrapper = block(doc, "div", {chat:"kchat", board:"bb", system:"box1"}[c.type]);
    let previous = "";
    let pending = null;
    let contact = "";
    for (const { i, lo, hi, node } of parts) {
      mark(node, i, annotated);
      if (c.type !== "chat" || items[i].blank) {
        if (c.type === "board" && !items[i].blank) {
          node.classList.add(boardClasses[boardRole(node.textContent, i, c)] || "bb-c");
        }
        wrapper.appendChild(node);
        previous = "";
        continue;
      }
      const speaker = c.speakers?.[i] || c.messages?.find(item => item.row === i) || {};
      if (speaker.header === "profile" || speaker.header === "contact") {
        // The name at the top of a DM identifies the contact, including in outgoing messages.
        if (speaker.header === "contact") {
          node.classList.add("name1");
          contact = node.textContent.trim();
        } else contact = "";
        wrapper.appendChild(node);
        previous = "";
        continue;
      }
      if (c.preserveText) {
        if (speaker.nameOnly) {
          node.classList.add("name1");
          wrapper.appendChild(node);
        } else {
          const line=block(doc,"div",speaker.direction === "left" ? "kleft" : "kright");
          node.classList.add("kbubble"); line.appendChild(node); wrapper.appendChild(line);
        }
        continue;
      }
      if (speaker.nameOnly) {
        pending = node;
        continue;
      }
      const side = speaker.direction === "left" ? "left" : "right";
      const name = speaker.name || pending?.textContent.trim() || "";
      const key = name ? side + "/" + name : "";
      const showName = name && key !== previous && (pending || name !== contact);
      if (showName) {
        const label = pending || block(doc, "p", "");
        if (!pending) label.textContent = name;
        label.classList.add("name1");
        if (side === "right") label.style.textAlign = "right";
        mark(label, pending ? i - 1 : i, annotated);
        wrapper.appendChild(label);
      } else if (pending && (pending.id || pending.querySelector("[id],a,img"))) {
        // Preserve a reference on repeated source labels, even when the name is hidden.
        const anchor = pending.cloneNode(true);
        anchor.setAttribute("hidden", "hidden");
        wrapper.appendChild(anchor);
      }
      previous = key;
      pending = null;
      const line = block(doc, "div", side === "left" ? "kleft" : "kright");
      const start = Math.max(lo, speaker.bodyStart ?? speaker.start ?? lo);
      const end = Math.min(hi, speaker.bodyEnd ?? speaker.end ?? hi);
      if (start > end) fail("화자와 메시지 경계를 확인해 주세요.");
      const bubble = piece(node, start - lo, end - lo);
      if (node.hasAttribute("id")) bubble.setAttribute("id", node.getAttribute("id"));
      bubble.classList.add("kbubble");
      mark(bubble, i, annotated);
      line.appendChild(bubble);
      wrapper.appendChild(line);
    }
    if (pending) wrapper.appendChild(pending);
    return wrapper;
  }

  // Keep ordinary EPUB text markup available even when no preset uses it.
  // The same allowlist validates both complete and unfinished manual blocks.
  const inlineTags = new Set("span br wbr b strong i em u del ins s sub sup small a ruby rt rp code img mark q cite abbr dfn kbd samp var time bdi bdo".split(" "));
  const safeTags = new Set([...inlineTags, ..."div section article aside header footer figure figcaption p pre hr blockquote ul ol li dl dt dd h1 h2 h3 h4 h5 h6 table caption colgroup col thead tbody tfoot tr th td".split(" ")]);
  const localAttributes = new Map([["time",["datetime"]],["ol",["start","reversed","type"]],["li",["value"]],
    ["col",["span"]],["colgroup",["span"]],["th",["scope","abbr"]]]);
  function checkCustom(root) {
    for (const el of root.querySelectorAll("*")) {
      if (el.namespaceURI !== XHTML || !safeTags.has(el.localName)) fail("지원하지 않는 효과 태그 <" + el.localName + ">예요.");
      for (const attr of el.attributes) {
        if (attr.name === "xmlns" || attr.name === "xmlns:epub") continue;
        if (!/^(class|id|style|title|lang|dir|xml:lang|epub:type|role|aria-label|hidden|href|src|alt|width|height|rowspan|colspan)$/.test(attr.name) &&
            !localAttributes.get(el.localName)?.includes(attr.name)) {
          fail("효과에 사용할 수 없는 속성이에요. " + attr.name);
        }
        if (/^(href|src)$/.test(attr.name) && /[:\\]|^\s*\/\/|[\u0000-\u0020]/.test(attr.value)) fail("EPUB 내부 링크만 사용할 수 있어요.");
        if (attr.name === "style" && /url|@|\\|expression|\/\*|behavior|-moz-binding/i.test(attr.value)) fail("외부 리소스를 사용하는 효과 스타일이에요.");
      }
    }
  }

  function identities(els) {
    const attrs = ["id", "href", "src", "epub:type"];
    return els.flatMap(el => [el, ...el.querySelectorAll("*")]).flatMap(el =>
      attrs.filter(key => el.hasAttribute(key)).map(key => key + "=" + el.getAttribute(key))).sort().join("\n");
  }

  function outputBlock(items, c, annotated, edits, contexts) {
    try { return makeOutputBlock(items,c,annotated,edits,contexts); }
    catch(error) { error.candidate ||= c; throw error; }
  }
  function mappedPreset(root, c, items, edits, annotated, contexts) {
    const nodes=Array.from(root.querySelectorAll("*")), spans=new Map(), mapped=[];
    for (const [index,row] of c.autoRows) {
      const el=nodes[index];
      if (!el) fail("자동 서식의 원문 위치를 확인해 주세요.");
      mark(el,row,annotated);
      if (!edits?.length) continue;
      mapped.push({el,row});
      for (let ancestor=el; ancestor && ancestor!==root; ancestor=ancestor.parentElement) {
        const range=spans.get(ancestor);
        if (range) {range[0]=Math.min(range[0],row);range[1]=Math.max(range[1],row);}
        else spans.set(ancestor,[row,row]);
      }
    }
    for (const edit of edits || []) {
      const targets=mapped.filter(({row})=>row>=edit.start && row<=edit.end);
      if (!targets.length) fail("자동 서식 안에서 수정할 원문을 찾을 수 없어요.");
      function outer(el) {
        while (el.parentElement!==root) {
          const span=spans.get(el.parentElement);
          if (!span || span[0]<edit.start || span[1]>edit.end) break;
          el=el.parentElement;
        }
        return el;
      }
      const first=outer(targets[0].el), last=outer(targets.at(-1).el);
      const revision=outputBlock(items,edit,annotated,null,contexts);
      const from=root.ownerDocument.createComment(""),to=from.cloneNode();
      first.before(from);last.after(to);
      const shell=root.ownerDocument.createElementNS(XHTML,"div");
      enclose(from,to,shell);
      if (edit.type==="original" || partialBlocks.has(revision)) shell.replaceWith(...Array.from(revision.childNodes));
      else shell.replaceWith(revision);
    }
  }
  function makeOutputBlock(items, c, annotated, edits, contexts) {
    const custom = c.html ?? c.customHtml;
    let baseline = null;
    const mapped=!c.manual && c.autoGroup && Array.isArray(c.autoRows) && custom!=null;
    if (edits?.length && !mapped) {
      const wrapper = block(elementFor(items,c.start).ownerDocument,"div",{board:"bb",chat:"kchat",system:"box1"}[c.type]);
      let next = c.start;
      const appendOriginalEffect = end => {
        if (next>end) return;
        const part = defaultBlock(items,{...c,start:next,end,from:undefined,to:undefined},annotated);
        wrapper.append(...Array.from(part.childNodes));
      };
      for (const edit of edits) {
        if (edit.start<next) fail("수기 효과 범위가 서로 겹쳐요.");
        appendOriginalEffect(edit.start-1);
        const content = outputBlock(items,edit,annotated,null,contexts);
        if (edit.type==="original" || partialBlocks.has(content)) wrapper.append(...Array.from(content.childNodes));
        else wrapper.appendChild(content);
        next = edit.end+1;
      }
      appendOriginalEffect(c.end);
      baseline = wrapper;
    } else if (custom == null) baseline = defaultBlock(items,c,annotated);
    let output = baseline;
    if (!baseline) {
      const {root:holder,sourceAt} = boundaryFragment(custom,contexts ? contexts.push(c)-1 : 0);
      const partial=partialBlocks.has(holder);
      if (partial && contexts) contexts.hasEdges=true;
      if (!partial && (!holder.firstElementChild || Array.from(holder.childNodes).some(n => n.nodeType === 3 && n.textContent.trim()))) {
        fail("효과 HTML은 요소로 감싸 주세요.");
      }
      checkCustom(holder);
      if (mapped && (edits?.length || annotated)) mappedPreset(holder,c,items,edits,annotated,contexts);
      if (sourceAt) {
        // The first PI is either the innermost opening's virtual end or the
        // first explicit closing tag. The selected DOM belongs just before it.
        const walker=holder.ownerDocument.createTreeWalker(holder,NodeFilter.SHOW_PROCESSING_INSTRUCTION);
        const edge=walker.nextNode();
        for (const {i,node} of sourceParts(items,{...c,type:"original"})) {
          mark(node,i,annotated);
          edge.parentNode.insertBefore(node,edge);
        }
      }
      output = !partial && c.type !== "original" && holder.childElementCount === 1 ? holder.firstElementChild : holder;
    }
    const source = sourceParts(items,c).map(part=>part.node);
    if (custom == null && !edits?.length && c.preserveText && output.textContent!==source.map(el=>el.textContent).join("")) {
      fail("효과를 입히는 중 원문과 다른 내용이 생겼어요. 이 구간의 HTML을 확인해 주세요.");
    }
    if (identities([output]) !== identities(source)) {
      fail("원래 문단의 링크·책갈피·이미지 참조를 보존해 주세요.");
    }
    if (annotated) {
      const roots = c.type === "original" || partialBlocks.has(output) ? Array.from(output.children) : [output];
      roots.forEach((el,i) => {
        if (edits?.length && el.hasAttribute("data-effect-start")) return;
        el.setAttribute("data-effect-start", c.start);
        el.setAttribute("data-effect-end", c.end);
        if (c.from != null) el.setAttribute("data-effect-from", c.from);
        if (c.to != null) el.setAttribute("data-effect-to", c.to);
        if (!mapped || !el.hasAttribute("data-effect-row")) mark(el, roots.length === c.end-c.start+1 ? c.start+i : c.start, true);
      });
    }
    return output;
  }

  // The generic block holder only exists in memory. Source paragraphs (or the
  // elements the user explicitly wrote) are siblings in both the code and EPUB.
  function serializeBlock(el, type) {
    if (type !== "original") return serializeFragment(el);
    return Array.from(el.childNodes,node => {
      const prior = node.previousSibling;
      const separate = prior?.nodeType === 1 && node.nodeType === 1 && !inlineTags.has(node.localName) && !inlineTags.has(prior.localName);
      const content = serializeFragment(node);
      return separate ? "\n"+content : content;
    }).join("");
  }

  function markup(items, candidate, nestedEdits) {
    const output=outputBlock(items,candidate,false,nestedEdits);
    return partialBlocks.has(output) ? cleanNamespaces(candidate.html ?? candidate.customHtml) : serializeBlock(output,candidate.type);
  }

  const compact=s=>s.replace(/\s/gu,"");
  // Offsets in the visible text, not text searches for whole HTML strings.
  // Two identical replies at different source positions must remain distinct.
  function blockIndex(root) {
    const spans=new Map(),blocks=[];let value="";
    function walk(n) {
      const start=value.length;
      if(n.nodeType===3 || n.nodeType===4)value+=compact(n.data);
      else for(const child of n.childNodes)walk(child);
      if(n===root || n.nodeType!==1)return;
      spans.set(n,{start,end:value.length});
      if(/^(p|div|section|article|aside|blockquote|li|dt|dd|pre|header|footer|figure|h[1-6])$/.test(n.localName))blocks.push(n);
    }
    walk(root);
    function section(start,end,preferred,field=false) {
      const exact=blocks.filter(el=>spans.get(el).start===start && spans.get(el).end===end);
      if(preferred){
        const same=exact.find(el=>el.localName===preferred.localName && Array.from(preferred.classList).some(cls=>el.classList.contains(cls)));
        if(same)return [same];
      }
      if(field){
        // An inline name or value can be the entire field. When several
        // items have the same outer wrapper, repeat the whole authored item.
        const same=[...spans.keys()].filter(el=>spans.get(el).start===start && spans.get(el).end===end);
        const repeated=same.findLast(el=>[...el.parentElement.children].some(other=>other!==el &&
          other.localName===el.localName && other.getAttribute("class")===el.getAttribute("class")));
        if(repeated)return [repeated];
        if(!exact.length && same.length)return [same.at(-1)];
      }
      if(exact.length)return [exact[0]];
      for(const el of blocks) {
        if(spans.get(el).start!==start)continue;
        const nodes=[];
        for(let n=el;n && spans.has(n) && spans.get(n).end<=end;n=n.nextElementSibling){
          nodes.push(n);if(spans.get(n).end===end)return nodes;
          if(n.nextElementSibling && compact(betweenText(n,n.nextElementSibling)))break;
        }
      }
      return [];
    }
    // A decorative label can share a cell or list item with the manuscript.
    // Never take an ancestor that also contains the next or previous field.
    function field(start,end,left,right){
      const containers=[];
      let definition;
      for(const [el,span] of spans){
        if(span.start>=left && span.start<=start && span.end>=end && span.end<=right)containers.push(el);
        if(el.localName==="dt" && span.start===start){
          const value=el.nextElementSibling;
          if(value?.localName==="dd" && spans.get(value)?.end===end && !compact(betweenText(el,value)))definition=[el,value];
        }
      }
      const item=containers.find(el=>el.localName==="li" || el.localName==="tr");
      if(item)return [item];
      // A definition occupies two siblings, even in a one-entry list.
      if(definition)return definition;
      // Keep the paragraph's own quote or anonymous wrapper. Containers
      // around the whole section and named group wrappers stay in place.
      const unit=containers.find(el=>el.localName==="blockquote" || el.hasAttribute(looseLine) ||
        el.localName==="div" && !el.attributes.length && el.childElementCount===1 &&
        el.firstElementChild.localName==="p" && el.parentElement!==root && el.parentElement.childElementCount>1);
      if(unit)return [unit];
      const exact=section(start,end,null,true);
      // The marker next to a styled value is part of its repeating line too.
      const line=containers.find(el=>/^(p|div|blockquote|h[1-6]|figcaption)$/.test(el.localName));
      if(line && exact.length===1 && inlineTags.has(exact[0].localName))return [line];
      if(exact.length)return exact;
      const el=containers.find(n=>/^(p|div|header|footer|blockquote|h[1-6]|th|td|figcaption)$/.test(n.localName)) || containers[0];
      return el?[el]:[];
    }
    return {value,section,field,spans};
  }
  function betweenText(left,right){
    let s="";for(let n=left.nextSibling;n&&n!==right;n=n.nextSibling)s+=n.textContent;
    return s;
  }

  // Splice the candidate's own applied records into its new layout. Working
  // from ordered source spans prevents matching the first copy of a nickname.
  function retainEffects(items, candidate, records) {
    if(!records.length)return markup(items,candidate);
    const source=sourceParts(items,candidate);
    const original=candidate.html==null && candidate.customHtml==null && candidate.type==="original";
    const edits=records.filter(c=>c.manual);
    const outer=records.filter(c=>!records.some(o=>o!==c && canOverlay(items,c,o) && c.manual &&
      (o.start<c.start || o.end>c.end)) && !edits.some(m=>m!==c && canOverlay(items,m,c) && m.start<=c.start && m.end>=c.end))
      .sort((a,b)=>a.start-b.start || (a.from||0)-(b.from||0));
    const htmlFor=c=>markup(items,c,edits.filter(m=>m!==c && canOverlay(items,m,c) && c.start<=m.start && c.end>=m.end));
    const byRow=new Map(source.map(part=>[part.i,part]));
    if(original && outer.every(c=>(c.from??0)===0 && (c.to??items[c.end].text.length)===items[c.end].text.length)){
      const chunks=[];let row=candidate.start;
      for(const c of outer){
        while(row<c.start)chunks.push(serializeFragment(byRow.get(row++).node));
        chunks.push(htmlFor(c));row=c.end+1;
      }
      while(row<=candidate.end)chunks.push(serializeFragment(byRow.get(row++).node));
      return chunks.join("\n");
    }
    const root=fragment(markup(items,candidate)), index=blockIndex(root);
    const positions=new Map();let cursor=0;
    const message="기존 효과를 원래 위치에 보존할 수 없어 이 구간을 일괄 반영에서 제외했어요.";
    for(const part of source){
      const value=compact(part.node.textContent);
      const start=index.value.indexOf(value,cursor);
      if(start<0)fail(message);
      positions.set(part.i,start);cursor=start+value.length;
    }
    const swaps=[];
    for(const c of outer){
      const first=byRow.get(c.start),last=byRow.get(c.end);
      const begin=positions.get(c.start)+compact(items[c.start].text.slice(first.lo,c.from??0)).length;
      const end=positions.get(c.end)+compact(items[c.end].text.slice(last.lo,c.to??last.hi)).length;
      const old=fragment(htmlFor(c)),nodes=index.section(begin,end,old.childElementCount===1 && old.firstElementChild);
      if(!nodes.length){
        // A partial inline record may live inside a source paragraph.
        const part=source.find(p=>p.i===c.start && c.start===c.end);
        const el=part && index.section(positions.get(c.start),positions.get(c.start)+compact(part.node.textContent).length)[0];
        if(!el || el.textContent!==part.node.textContent || old.childElementCount!==1)fail(message);
        const wrap=old.firstElementChild;
        const inline=inlineTags.has(wrap.localName);
        if(!inline && (wrap.localName!==el.localName || wrap.attributes.length))fail(message);
        const range=el.ownerDocument.createRange(),walker=el.ownerDocument.createTreeWalker(el,4);
        let offset=0,beginNode,endNode;
        const lo=(c.from??0)-part.lo, hi=(c.to??part.hi)-part.lo;
        for(let n=walker.nextNode();n;n=walker.nextNode()){
          if(!beginNode && lo<offset+n.length){range.setStart(n,lo-offset);beginNode=n;}
          if(hi<=offset+n.length){range.setEnd(n,hi-offset);endNode=n;break;}offset+=n.length;
        }
        if(!beginNode||!endNode)fail(message);
        swaps.push(()=>{range.deleteContents();const f=el.ownerDocument.createDocumentFragment();f.append(...Array.from(inline?old.childNodes:wrap.childNodes));range.insertNode(f);});
      } else {
        const replacement=Array.from(old.childNodes);
        swaps.push(()=>{nodes[0].before(...replacement);for(const node of nodes)node.remove();});
      }
    }
    for(const swap of swaps.reverse())swap();
    const result=serializeBlock(root,"original");
    markup(items,{...candidate,html:result});
    return result;
  }

  // Whole, already-formatted siblings are also structural evidence. For an
  // outer wrapper drawn around such a run, compare the actual nested DOM,
  // then populate the new outer shell from each destination's own records.
  function appliedPattern(items,example,records){
    const whole=(c,rows)=>!(c.from>0) && (c.to==null || c.to===rows[c.end].text.length);
    if(!example.html || !whole(example,items))return null;
    function top(records,rows){
      const sorted=records.filter(c=>whole(c,rows)).slice().sort((a,b)=>a.start-b.start || b.end-a.end);
      let last=-1;
      return sorted.filter(c=>{if(c.start<=last)return false;last=c.end;return true;});
    }
    const source=top(records,items).filter(c=>c.start>=example.start && c.end<=example.end);
    if(source.length<2 || source[0].start!==example.start || source.at(-1).end!==example.end)return null;
    const adjacent=(rows,a,b)=>a.end<b.start && rows.slice(a.end+1,b.start).every(r=>r.blank&&!r.protected);
    if(source.slice(1).some((c,i)=>!adjacent(items,source[i],c)))return null;
    const shape=el=>{
      const children=[...el.children].map(shape).filter((v,i,list)=>v!==list[i-1]);
      return el.localName+"."+[...el.classList].sort().join(".")+"("+children.join(",")+")";
    };
    const clean=root=>{
      const walker=root.ownerDocument.createTreeWalker(root,4),remove=[];
      for(let n=walker.nextNode();n;n=walker.nextNode())if(!n.data.trim() && /[\r\n]/.test(n.data))remove.push(n);
      for(const n of remove)n.remove();return root;
    };
    try{
      const template=clean(fragment(example.html));
      if(template.childElementCount!==1)return null;
      let slot=template.firstElementChild;
      while(slot.childElementCount===1 && ![...slot.childNodes].some(n=>n.nodeType===3 && n.data.trim()))slot=slot.firstElementChild;
      const models=source.map(c=>clean(fragment(markup(items,c))));
      const expected=models.flatMap(m=>[...m.children]);
      if(expected.length!==slot.childElementCount || expected.some((el,i)=>!el.isEqualNode(slot.children[i])))return null;
      const key=root=>Array.from(root.children,shape).join("/");
      const roles=models.map(key).filter((v,i,list)=>v!==list[i-1]);
      return (rows,applied)=>{
        const results=[],ordered=top(applied,rows);
        const keys=ordered.map(c=>{try{return key(fragment(markup(rows,c)));}catch{return null;}});
        for(let i=0;i<ordered.length;i++){
          if(keys[i]!==roles[0] || i && keys[i-1]===keys[i] && adjacent(rows,ordered[i-1],ordered[i]))continue;
          let at=i;
          for(const role of roles){
            if(keys[at]!==role || at>i && !adjacent(rows,ordered[at-1],ordered[at]))break;
            do{at++;}while(at<ordered.length && keys[at]===role && adjacent(rows,ordered[at-1],ordered[at]));
          }
          if(at<=i || keys[at-1]!==roles.at(-1))continue;
          const actual=keys.slice(i,at).filter((v,k,list)=>v!==list[k-1]);
          if(actual.length!==roles.length || actual.some((v,k)=>v!==roles[k]))continue;
          const c={type:"original",selected:true,preserveText:true,start:ordered[i].start,end:ordered[at-1].end};
          if(!sameRegion(rows,c.start,c.end))continue;
          slot.replaceChildren(...Array.from(fragment(markup(rows,c)).childNodes));
          c.html=serializeBlock(template,"original");
          results.push(c);i=at-1;
        }
        return results;
      };
    }catch{return null;}
  }

  function matchingParagraph(a,b) {
    if (!a || a.localName !== "p" || !b || b.localName !== "p") return false;
    const attrs = el => Array.from(el.attributes)
      .filter(attr => !attr.name.startsWith("data-effect-") && attr.namespaceURI !== "http://www.w3.org/2000/xmlns/")
      .map(attr => [attr.namespaceURI,attr.name,attr.value]).sort((x,y)=>x[1].localeCompare(y[1]));
    return JSON.stringify(attrs(a)) === JSON.stringify(attrs(b));
  }

  // Manual whole-paragraph HTML can replace part of an untouched automatic
  // block. Keep the original record for toggling, undo and draft restoration.
  function canOverlay(items,edit,auto) {
    if (auto.manual || auto.replaceGame || edit.replaceGame) return false;
    const mapped=auto.autoGroup && Array.isArray(auto.autoRows) && auto.html!=null;
    if (!mapped && (auto.type==="original" || auto.reviewed || auto.html!=null || auto.customHtml!=null)) return false;
    const whole = c => (c.from ?? 0) === 0 && (c.to == null || c.to === items[c.end]?.text.length);
    const contains = (a,b) => a.start<=b.start && a.end>=b.end;
    return whole(edit) && whole(auto) && (contains(auto,edit) || contains(edit,auto));
  }

  // A generated flat X card may start before the selected two accounts.
  // Cut only at a mapped header. Keep the prefix as an independent card,
  // otherwise the new pair would become children of the preceding account.
  function splitAutoXPair(items,auto,pair){
    if(auto.autoGroup!=="X" || auto.type!=="original" || auto.manual || auto.reviewed || auto.batch ||
        auto.matchGroup || auto.conversionId || auto.customHtml!=null || auto.roleOverrides || auto.preset?.manual ||
        !auto.autoRows?.length || !auto.html || auto.start>pair.start || auto.end!==pair.end ||
        !canOverlay(items,pair,auto))return null;
    try{
      const root=fragment(auto.html),boxes=root.querySelectorAll(".snsbox.sns-x");
      if(boxes.length!==1)return null;
      const card=boxes[0],nodes=[...root.querySelectorAll("*")];
      const heads=[...card.querySelectorAll(":scope > .sns-head")];
      const mapped=auto.autoRows.find(([,row])=>row===pair.start);
      const first=mapped && nodes[mapped[0]]?.closest(".sns-head");
      if(!first || first!==heads.at(-2))return null;
      if(auto.start===pair.start)return heads.length===2 ? {prefix:null} : null;
      if(heads.length<3)return null;
      while(first.nextSibling)first.nextSibling.remove();
      first.remove();
      const autoRows=auto.autoRows.filter(([,row])=>row<pair.start);
      if(!autoRows.length || autoRows.some(([i])=>!root.contains(nodes[i])))return null;
      const prefix={...auto,end:pair.start-1,html:serializeBlock(root,"original"),autoRows};
      delete prefix.to;
      if(compact(root.textContent)!==compact(items.slice(auto.start,pair.start).map(r=>r.text).join("")))return null;
      markup(items,prefix);
      return {prefix};
    }catch{return null;}
  }

  // Promote a boundary to a common ancestor when an automatic effect starts
  // or ends inside the manual wrapper. Keep IDs on the original fragment.
  function liftEdge(edge, ancestor) {
    while (edge.parentNode!==ancestor) {
      const box=edge.parentNode, parent=box.parentNode;
      if (!edge.previousSibling) {
        parent.insertBefore(edge,box);
        if (!box.hasChildNodes() && !box.hasAttribute("id")) box.remove();
      } else if (!edge.nextSibling) parent.insertBefore(edge,box.nextSibling);
      else {
        const tail=box.cloneNode(false);
        tail.removeAttribute("id");
        while (edge.nextSibling) tail.appendChild(edge.nextSibling);
        parent.insertBefore(tail,box.nextSibling);
        parent.insertBefore(edge,tail);
      }
    }
  }
  function enclose(start,end,shell) {
    let parent=start.parentNode;
    while (!parent.contains(end)) parent=parent.parentNode;
    liftEdge(start,parent); liftEdge(end,parent);
    parent.insertBefore(shell,start);
    while (start.nextSibling!==end) shell.appendChild(start.nextSibling);
    start.remove(); end.remove();
  }
  function joinBoundaries(doc, contexts, final, annotated) {
    const body=doc.getElementsByTagNameNS("*","body")[0];
    const walker=doc.createTreeWalker(body,NodeFilter.SHOW_PROCESSING_INSTRUCTION);
    const edges=[];
    for (let node; (node=walker.nextNode());) if (node.target===boundaryTag) edges.push(node);
    const shells=new Map();
    function markBoundary(shell,position,edge) {
      if (!annotated) return;
      const c=contexts[edge.data.split(" ")[3]];
      for (const key of ["start","end","from","to"]) {
        if (c[key]!=null) shell.setAttribute("data-effect-"+position+"-"+key,c[key]);
      }
    }
    for (const edge of edges) {
      if (!edge.data.startsWith("end ")) continue;
      const shell=edge.parentElement;
      const annotation=Array.from(shell.attributes).filter(attr=>/^data-effect-(start|end|from|to|row)$/.test(attr.name));
      for (const child of shell.children) for (const attr of annotation) {
        if (!child.hasAttribute(attr.name)) child.setAttribute(attr.name,attr.value);
      }
      for (const attr of annotation) shell.removeAttribute(attr.name);
      markBoundary(shell,"open",edge);
      edge.remove();
      shell.before(edge,...Array.from(shell.childNodes));
      shell.remove();
      shells.set(edge,shell);
    }
    // Moving nested opening marks above changed their document order.
    edges.sort((a,b)=>a===b ? 0 : a.compareDocumentPosition(b)&Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1);
    const stack=[];
    function report(edge,message) {
      const [,name,offset,id]=edge.data.split(" ");
      const c=contexts[id], html=c.html ?? c.customHtml;
      const error=codeError(html,Number(offset),message(name));
      error.candidate=c; throw error;
    }
    for (const edge of edges) {
      if (shells.has(edge)) { stack.push(edge); continue; }
      const start=stack.at(-1);
      if (!start || shells.get(start).localName!==edge.data.split(" ")[1]) {
        report(edge,name=>"이 회차에서 </"+name+">와 짝이 맞는 여는 태그를 확인해 주세요.");
      }
      markBoundary(shells.get(start),"close",edge);
      enclose(stack.pop(),edge,shells.get(start));
    }
    if (final && stack.length) report(stack.at(-1),name=>"이 회차에 <"+name+">를 닫는 </"+name+">가 필요해요.");
    while (stack.length) {
      const start=stack.pop(), end=doc.createProcessingInstruction(boundaryTag,"preview");
      body.appendChild(end);
      enclose(start,end,shells.get(start));
    }
  }

  const glyphCss=".bookie-ui-glyph:empty:before{content:attr(aria-label)}";
  function compose(xhtml, candidates, annotated, final=false) {
    let chosen = (candidates || []).filter(c => c.selected !== false);
    if (!annotated && !chosen.length) return final ? cleanNamespaces(xhtml,false) : xhtml;
    const items = rows(xhtml);
    // A delimiter shared by neighboring manual examples is one manuscript
    // paragraph. Keep it in the first rendered example when both are applied.
    const frameEnds=new Set(chosen.filter(c=>c.sharedFrame && c.start<c.end).map(c=>c.end));
    if(frameEnds.size)chosen=chosen.map(c=>{
      if(!c.sharedFrame || !frameEnds.has(c.start) || !window.BookieEffects.separator?.(items[c.start]?.text.trim() || ""))return c;
      const next={...c,start:c.start+1,from:undefined};
      const custom=c.html??c.customHtml;
      if(custom!=null){
        const root=fragment(custom),first=textLeaves(root)[0],mark=items[c.start].text.trim();
        if(!first || first.data.trim()!==mark)fail("공유 구분선을 서로 다르게 편집했어요. 양쪽 구분선을 확인해 주세요.");
        let leaf=first.parentElement;
        if(leaf===root)first.remove();
        else {while(leaf.parentElement!==root && leaf.parentElement.textContent.trim()===mark)leaf=leaf.parentElement;leaf.remove();}
        next.html=serializeBlock(root,"original");delete next.customHtml;
      }
      return next;
    });
    const { doc, elements:sourceElements } = rowDocuments.get(items);
    const contexts=[];
    const elements = sourceElements.slice();
    if (annotated) elements.forEach((el, i) => {
      mark(el, i, true);
      if (items[i].protected) el.setAttribute("data-effect-protected", "true");
    });
    const byPosition=(a,b)=>a.start-b.start || (a.from || 0)-(b.from || 0);
    const edits = chosen.filter(c=>c.manual).sort(byPosition);
    function checkRanges(list) {
      let previous=null;
      for (const c of list) {
        try {
          const bounds=limits(items,c);
          if (previous && (previous.end>c.start || previous.end===c.start && previous.to>bounds.from)) fail("효과 범위가 서로 겹쳐요.");
          previous={end:c.end,to:bounds.to};
        } catch(error) { error.candidate ||= c; throw error; }
      }
    }
    if (edits.length>1) checkRanges(edits);
    const nested = new Map(), absorbed = new Set();
    for (const auto of chosen) {
      if (auto.type === "original" && !auto.autoGroup || auto.manual) continue;
      const inside = [];
      for (const edit of edits) {
        if (edit.start>auto.end) break;
        if (edit.end<auto.start || !canOverlay(items,edit,auto)) continue;
        if (edit.start<=auto.start && edit.end>=auto.end) absorbed.add(auto);
        else { inside.push(edit); absorbed.add(edit); }
      }
      if (inside.length) nested.set(auto,inside);
    }
    const order = chosen.filter(c=>!absorbed.has(c)).sort(byPosition);
    checkRanges(order);
    // Render from the end so multiple adjacent ranges can share one source <p>.
    let changed = false;
    for (const c of order.reverse()) {
      const {from, to} = limits(items, c);
      const first = elements[c.start], last = elements[c.end];
      const selected = new Set(elements.slice(c.start, c.end + 1));
      let cur = first;
      while (cur !== last) {
        cur = cur.nextSibling;
        if (!cur || (cur.nodeType === 1 && !selected.has(cur)) || (cur.nodeType === 3 && cur.textContent.trim())) {
          throw Object.assign(Error("하나의 효과는 같은 본문 영역 안에서 지정해 주세요."),{candidate:c});
        }
      }
      const original = c.type === "original";
      const output = outputBlock(items, c, annotated, nested.get(c),contexts);
      if (original && !annotated &&
          (c.html == null && c.customHtml == null ||
           serializeBlock(output,c.type) === serializeBlock(defaultBlock(items,c,false),c.type))) continue;
      changed = true;
      const insertion = doc.createDocumentFragment();
      if (original || partialBlocks.has(output)) {
        for (const child of output.childNodes) insertion.appendChild(doc.importNode(child,true));
      } else insertion.appendChild(doc.importNode(output,true));
      const gameBox = c.replaceGame && !original ? first.parentElement?.closest(".pre1") : null;
      if (gameBox) {
        if (Array.from(gameBox.childNodes).some(child =>
          child.nodeType === 1 ? !selected.has(child) : !!child.textContent.trim()) ||
          Array.from(gameBox.attributes).some(attr => attr.name !== "class")) {
          throw Object.assign(Error("게임 묶음의 별도 링크나 구성을 보존하기 위해 이 범위는 교체할 수 없어요."),{candidate:c});
        }
        gameBox.replaceWith(insertion);
        continue;
      }
      const parent = first.parentNode;
      const prefix = from > 0 ? piece(first, 0, from) : null;
      const suffix = to < last.textContent.length ? piece(last, to, last.textContent.length) : null;
      // Editing inline markup in a selected substring keeps the surrounding
      // words in the same source paragraph. An explicitly changed outer tag
      // or paragraph style stays a separate block.
      const parts = original && (prefix || suffix) ? sourceParts(items,c) : [];
      if (!partialBlocks.has(output) && parts.length === 1 && Array.from(insertion.children).every(el=>inlineTags.has(el.localName))) {
        // The user may replace the selected <p> fragment with bare inline
        // markup. Its paragraph still belongs to the surrounding sentence.
        const shell = parts[0].node.cloneNode(false);
        shell.appendChild(insertion);
        insertion.appendChild(shell);
      }
      const head = insertion.firstElementChild, tail = insertion.lastElementChild;
      const joinPrefix = prefix && original && matchingParagraph(head,parts[0].node);
      const joinSuffix = suffix && original && matchingParagraph(tail,parts.at(-1).node);
      let remaining = prefix;
      if (joinPrefix) {
        head.prepend(...Array.from(prefix.childNodes));
        if (prefix.hasAttribute("id")) head.setAttribute("id",prefix.getAttribute("id"));
        remaining = head;
      } else if (prefix) parent.insertBefore(prefix,first);
      if (joinSuffix) {
        tail.append(...Array.from(suffix.childNodes));
      } else if (suffix) insertion.appendChild(suffix);
      parent.insertBefore(insertion, first);
      cur = first;
      while (cur) {
        const next = cur.nextSibling;
        parent.removeChild(cur);
        if (cur === last) break;
        cur = next;
      }
      if (remaining) elements[c.start] = remaining;
    }
    if (!changed && !annotated) return final ? cleanNamespaces(xhtml,false) : xhtml;
    if (contexts.hasEdges) joinBoundaries(doc,contexts,final,annotated);
    // Keep book stylesheets intact, including when the user replaces them.
    // A glyph belongs to the template's controls and is not manuscript text.
    if (doc.querySelector(".bookie-ui-glyph[aria-label]")) {
      let head=doc.documentElement.querySelector("head");
      if (!head) {
        head=doc.createElementNS(XHTML,"head");
        doc.documentElement.insertBefore(head,doc.documentElement.firstChild);
      }
      if (!Array.from(head.querySelectorAll("style")).some(s=>s.textContent===glyphCss)) {
        const style=doc.createElementNS(XHTML,"style");style.setAttribute("type","text/css");
        style.textContent=glyphCss;head.appendChild(style);
      }
    }
    const declaration = xhtml.match(/^\s*<\?xml[^?]*\?>\s*/)?.[0] || "";
    return declaration + serializeDocument(doc).replace(/^\s*<\?xml[^?]*\?>\s*/, "");
  }

  function textLeaves(root) {
    const walker = root.ownerDocument.createTreeWalker(root, 4);
    const leaves = [];
    let node;
    while ((node = walker.nextNode())) if (node.textContent.trim() && !window.BookieEffectCatalog?.isPlayerGlyph?.(node.parentElement)) leaves.push(node);
    return leaves;
  }

  // A style-only edit can be replayed on the corresponding target element
  // without touching its own emphasis, footnotes or other inline markup.
  function replayStyles(source, edited, target, matchSiblingCounts=false, useFieldRoles=false) {
    // A formatted editor inserts line breaks between block children. Preserve all
    // spaces around inline elements and all text nodes in the actual export.
    function comparisonTree(root) {
      const copy = root.cloneNode(true);
      for (const el of [copy,...copy.querySelectorAll("div,blockquote,ul,ol,li")]) {
        if (!el.children.length || !Array.from(el.children).every(child => /^(div|p|blockquote|ul|ol|li)$/.test(child.localName))) continue;
        const textNodes = Array.from(el.childNodes).filter(node => node.nodeType === 3);
        if (textNodes.some(node => node.textContent.trim())) continue;
        for (const node of textNodes) if (/[\r\n]/.test(node.textContent)) node.remove();
      }
      return copy;
    }
    source = comparisonTree(source);
    edited = comparisonTree(edited);
    const a = [source, ...source.querySelectorAll("*")];
    const b = [edited, ...edited.querySelectorAll("*")];
    if (a.length !== b.length || !useFieldRoles && source.textContent !== edited.textContent) return false;
    const attrs = el => Array.from(el.attributes)
      .filter(key => !["class","style"].includes(key.name) && !key.name.startsWith("xmlns"))
      .map(key => key.name + "=" + key.value).sort().join("\n");
    const patches = [];
    for (let i = 0; i < a.length; i++) {
      const el = a[i], copy = b[i];
      if (el.localName !== copy.localName || el.children.length !== copy.children.length ||
          !useFieldRoles && el.textContent !== copy.textContent || attrs(el) !== attrs(copy)) return false;
      for (const key of ["class","style"]) {
        if (el.getAttribute(key) === copy.getAttribute(key)) continue;
        const path = [];
        for (let node = el; node !== source; node = node.parentElement) {
          path.unshift(Array.from(node.parentElement.children).indexOf(node));
        }
        let dest = target, model=source;
        for (const index of path) {
          const child=model.children[index];
          if (useFieldRoles) {
            const peers=parent=>Array.from(parent.children).filter(n=>n.localName===child.localName && n.getAttribute("class")===child.getAttribute("class"));
            const srcPeers=peers(model), dstPeers=peers(dest);
            if (srcPeers.length!==dstPeers.length) { dest=null;break; }
            dest=dstPeers[srcPeers.indexOf(child)];
          } else {
            if (matchSiblingCounts && dest?.children.length!==model.children.length) return false;
            dest = dest?.children[index];
          }
          model=child;
        }
        if (useFieldRoles && !dest) continue;
        if (!dest || dest.localName !== el.localName || dest.getAttribute(key) !== el.getAttribute(key)) return false;
        patches.push([dest,key,copy.getAttribute(key)]);
      }
    }
    for (const [el,key,value] of patches) {
      if (value == null) el.removeAttribute(key);
      else el.setAttribute(key,value);
    }
    return true;
  }

  // Locate each original paragraph in the edited text nodes, in reading
  // order. Only whitespace may remain between slots. Rebuild the slots with
  // destination DOM nodes so numbers, emphasis and note links travel together.
  function fillTextSlots(src, dest, edited, splitFields) {
    if (identities([edited])) return false; // Reference-bearing wrappers use the element-level transfer below.
    const parts = root => {
      const slots = [];
      for (const p of root.children) {
        if (!p.textContent.trim()) {
          if (identities([p]) || p.querySelector("img,svg,a")) return [];
          continue;
        }
        const pieces = window.BookieEffects.layoutParts?.(p.textContent) || [{from:0,to:p.textContent.length,key:""}];
        const classes = (p.getAttribute("class") || "").trim().split(/\s+/).sort().join(" ");
        for (const {from,to,key} of pieces) {
          const subdivisions = splitFields ? window.BookieEffects.inlineParts(p.textContent.slice(from,to),key) : [{from:0,to:to-from}];
          subdivisions.forEach((part,index)=>slots.push({key:splitFields && key ? key+"/"+index : key,classes,
            metadata:["name","time","frame"].includes(part.role) || ["handle","time"].includes(key),
            atStart:from+part.from===0,atEnd:from+part.to===p.textContent.length,
            node:piece(p,from+part.from,from+part.to)}));
        }
      }
      if (splitFields) slots.forEach((slot,i)=>{
        if (!slot.key && slots[i+1]?.key==="time/0" && /^@?[\p{L}\p{N}_.-]{1,20}$/u.test(slot.node.textContent.trim())) slot.metadata=true;
      });
      return slots;
    };
    const source = parts(src), target = parts(dest);
    if (!source.length || !target.length) return false;
    const groups = window.BookieEffects.alignLayout ? window.BookieEffects.alignLayout(source,target,0) :
      source.map((_,i)=>[i,i+1]);
    if (!groups || groups.at(-1)[1]!==target.length) return false;
    const nodes = textLeaves(edited);
    function locate(leaf,offset,words) {
      if (!leaf) return null;
      let pos=offset;
      while (pos<leaf.length && /\s/u.test(leaf.data[pos])) pos++;
      const start=pos;
      for (const [j,word] of words.entries()) {
        if (j) {
          if (!/\s/u.test(leaf.data[pos] || "")) return null;
          while (pos<leaf.length && /\s/u.test(leaf.data[pos])) pos++;
        }
        if (!leaf.data.startsWith(word,pos)) return null;
        pos+=word.length;
      }
      return {start,end:pos};
    }
    // Two equal names or a time repeated in the message can admit different
    // deletions. Keep distinct alignments and require exactly one complete map.
    let states=new Map([["0/0",{n:0,offset:0,ways:1,last:null}]]);
    for (let i=0; i<source.length; i++) {
      const words = source[i].node.textContent.trim().split(/\s+/u);
      const [first,end]=groups[i];
      const targets=target.slice(first,end);
      const optional = splitFields && source[i].metadata && targets.every(slot=>slot.metadata);
      const next=new Map();
      function advance(state) {
        const key=state.n+"/"+state.offset, prior=next.get(key);
        if (prior) prior.ways=2;
        else next.set(key,state);
      }
      for (const state of states.values()) {
        if (optional) advance({...state});
        const leaf=nodes[state.n], span=locate(leaf,state.offset,words);
        if (!span) continue;
        const completed=!leaf.data.slice(span.end).trim();
        advance({n:state.n+Number(completed),offset:completed ? 0 : span.end,ways:state.ways,
          last:{leaf,...span,targets,sourceText:source[i].node.textContent,prior:state.last}});
      }
      if (!next.size) return false;
      states=next;
    }
    const finish=states.get(nodes.length+"/0");
    if (!finish?.last || finish.ways!==1) return false;
    for (let step=finish.last;step;step=step.prior) {
      const {leaf,start,end,targets}=step;
      const range = leaf.ownerDocument.createRange();
      range.setStart(leaf,start); range.setEnd(leaf,end);
      const insert = leaf.ownerDocument.createDocumentFragment();
      const parent=leaf.parentElement;
      const repeat = targets.length>1 && parent.childNodes.length===1 && /^(p|div|li|blockquote)$/.test(parent.localName) &&
        parent!==edited && !leaf.data.slice(0,start).trim() && !leaf.data.slice(end).trim();
      for (const [k,{node,atStart,atEnd}] of targets.entries()) {
        let holder=insert;
        if (repeat) { holder=parent.cloneNode(false); insert.appendChild(holder); }
        else if (k) insert.appendChild(block(leaf.ownerDocument,"br"));
        const attrs=Array.from(node.attributes).filter(attr=>!attr.name.startsWith("xmlns"));
        if (attrs.length) {
          const span=block(leaf.ownerDocument,"span");
          for (const attr of attrs) span.setAttributeNS(attr.namespaceURI,attr.name,attr.value);
          holder.appendChild(span); holder=span;
        }
        const walker=node.ownerDocument.createTreeWalker(node,NodeFilter.SHOW_TEXT);
        const texts=[]; let child;
        while ((child=walker.nextNode())) texts.push(child);
        if (!atStart || /^\s/u.test(step.sourceText)) {
          for (const t of texts) { t.data=t.data.trimStart(); if (t.length) break; }
        }
        if (!atEnd || /\s$/u.test(step.sourceText)) {
          for (let j=texts.length-1;j>=0;j--) { texts[j].data=texts[j].data.trimEnd(); if (texts[j].length) break; }
        }
        for (const child of node.childNodes) holder.appendChild(leaf.ownerDocument.importNode(child,true));
      }
      if (repeat) parent.replaceWith(insert);
      else { range.deleteContents(); range.insertNode(insert); }
    }
    return true;
  }

  // Transfer the edited wrappers only when every text slot and reference can
  // be paired unambiguously. The destination supplies its own text and links.
// Match manuscript paragraphs to the smallest complete edited field. New
  // optional fields keep their original DOM; repeated fields reuse a sibling
  // design only if there is one unambiguous design for that role.
  function transferPostFields(sourceRows,example,targetRows,target,edited) {
    if(!target.sourceRoles || !target.targetRoles)return false;
    const list=(items,c,roles)=>sourceParts(items,c).map(({i,node})=>({
      node,role:roles[i] || (items[i].blank?"blank":i===c.start?"open":"close")
    }));
    const src=list(sourceRows,example,target.sourceRoles), dst=list(targetRows,target,target.targetRoles);
    const design=edited.cloneNode(true), blocks=[...design.querySelectorAll("p,div,li,blockquote,h2,h3")];
    const fields=[],used=new Set();
    for(const item of src){
      const value=item.node.textContent.trim();
      const match=blocks.find(el=>!used.has(el) && el.textContent.trim()===value &&
        ![...el.children].some(ch=>blocks.includes(ch) && ch.textContent.trim()===value));
      if(!match){if(item.role==="blank")continue;return false;}
      used.add(match);fields.push({...item,match});
    }
    if(textLeaves(design).some(n=>!fields.some(f=>f.match.contains(n))))return false;
    const byRole=Map.groupBy(fields,f=>f.role), destBy=Map.groupBy(dst,f=>f.role),seen=new Map();
    const tokens=[];
    for(const d of dst){
      let choices=byRole.get(d.role);
      if(!choices && d.role==="reply")choices=byRole.get("comment");
      if(!choices && d.role==="comment")choices=byRole.get("reply");
      if(!choices){tokens.push({node:d.node});continue;}
      const pos=seen.get(d.role)||0;seen.set(d.role,pos+1);
      if(choices.length>1 && choices.length!==destBy.get(d.role).length){
        const sample=choices[0].match.cloneNode(false);
        if(choices.some(f=>!f.match.cloneNode(false).isEqualNode(sample) || f.match.parentElement!==choices[0].match.parentElement))return false;
      }
      const f=choices[Math.min(pos,choices.length-1)], clone=d.node.cloneNode(true);
      let node;
      node=window.BookieEffects.roleFields?.(f.node,f.match,clone);
      if(!node && replayStyles(f.node,f.match,clone))node=clone;
      if(!node){
        if(f.match.querySelector("*") && !f.match.isEqualNode(f.node))return false;
        node=f.match.cloneNode(false);
        for(const attr of d.node.attributes)if(!node.hasAttribute(attr.name))node.setAttributeNS(attr.namespaceURI,attr.name,attr.value);
        node.append(...Array.from(clone.childNodes));
      }
      tokens.push({node,anchor:f.match});
    }
    let last=null;
    for(let i=0;i<tokens.length;i++){
      const t=tokens[i];
      if(t.anchor){t.anchor.before(t.node);last=t.node;}
      else if(last){last.after(t.node);last=t.node;}
      else{const next=tokens.slice(i+1).find(v=>v.anchor);if(!next)return false;next.anchor.before(t.node);last=t.node;}
    }
    const parents=new Set(fields.map(f=>f.match.parentElement));
    for(const f of fields)f.match.remove();
    for(const parent of parents)if(parent!==design && !parent.children.length && !parent.textContent.trim())parent.remove();
    if(design.textContent.replace(/\s/g,"")!==dst.map(d=>d.node.textContent).join("").replace(/\s/g,""))return false;
    edited.replaceChildren(...Array.from(design.childNodes));return true;
  }


  // Count attachments separately within each account. A missing image caption
  // and an extra paragraph can otherwise cancel out and appear positionally safe.
  function postFieldRoles(items,c,roles){
    const mapped={...roles};
    const file=/^(?:[\[(（【].{0,250}|[^ \t\r\n]{1,250})\.(?:jpe?g|png|gif|webp|heic|avif|bmp|mp[34]|mov|m4[av]|webm|avi|wav)(?:[\])）】])?$/iu;
    for(let i=c.start;i<=c.end;i++){
      const {text,className,html}=items[i],role=mapped[i];
      if(!/^(?:post-body-\d+|body)$/.test(role))continue;
      const value=text.trim();
      if(/(?:^|\s)(?:rdx-df|sns-media)(?:\s|$)/.test(className) ||
          window.BookieAutoSocial?.imagePlaceholders.test(value) || file.test(value) ||
          !value && /<(?:[\w.-]+:)?(?:img|svg)\b/i.test(html))mapped[i]=role+"-media";
    }
    return mapped;
  }
  function postLayout(sourceRows,example,targetRows,target){
    if(!["X","X 계정"].includes(target.sourceGroup) || !target.sourceRoles || !target.targetRoles)return null;
    const sourceRoles=postFieldRoles(sourceRows,example,target.sourceRoles);
    const targetRoles=postFieldRoles(targetRows,target,target.targetRoles);
    const fields=(items,c,roles)=>items.slice(c.start,c.end+1).map((row,j)=>{
      const role=roles[c.start+j];
      if(role!=="reactions")return role;
      return window.BookieEffects.postReactions?.(row.text)?.map(a=>a.role).join("/") || role;
    }).join("|");
    return {sourceRoles,targetRoles,shifted:fields(sourceRows,example,sourceRoles)!==fields(targetRows,target,targetRoles)};
  }

  function fillAccountHeader(src,dst,copy){
    const split=p=>{
      const at=p.textContent.indexOf("@");
      if(at<0 || p.textContent.indexOf("@",at+1)>=0)return null;
      return p.textContent.slice(0,at).trim() ? [piece(p,0,at),piece(p,at,p.textContent.length)] : [null,p];
    };
    const a=split(src),b=split(dst);
    if(!a || !b || identities([copy]))return false;
    const leaves=textLeaves(copy);
    const slots=a.map(p=>p ? leaves.filter(n=>n.data.trim()===p.textContent.trim()) : []);
    if(slots[1].length!==1 || (a[0] && slots[0].length!==1) || slots[0][0]===slots[1][0])return false;
    if(a[0]){
      const gap=slots[0][0].parentElement.nextSibling;
      if(gap?.nodeType===3 && !gap.data.trim() && gap.nextSibling===slots[1][0].parentElement)gap.remove();
    }
    if(a[0] && !b[0]){
      const name=slots[0][0],host=name.parentElement;
      if(host.contains(slots[1][0]) || host.querySelector("img,svg"))name.remove();
      else host.remove();
    }else if(!a[0] && b[0]){
      const handle=slots[1][0].parentElement;
      if(!handle.matches(".sns-sub") || !handle.parentElement.matches(".sns-user"))return false;
      const name=block(handle.ownerDocument,"strong","sns-name");
      const leaf=handle.ownerDocument.createTextNode("");
      name.append(leaf);handle.before(name);slots[0]=[leaf];
    }
    b.forEach((p,i)=>{
      if(!p)return;
      if(p.attributes.length){
        const span=block(p.ownerDocument,"span");
        for(const attr of p.attributes)span.setAttributeNS(attr.namespaceURI,attr.name,attr.value);
        span.append(...Array.from(p.childNodes));slots[i][0].replaceWith(span);
      }else slots[i][0].replaceWith(...Array.from(p.childNodes));
    });
    return true;
  }

  // Each action owns a distinct number, style and optional link. Preserve the
  // candidate's label, separators and abbreviation even when another action
  // appears before it or the author uses a different word for the same action.
  function fillPostActions(src,dst,copy){
    const parse=window.BookieEffects.postReactions;
    if(!parse || identities([copy]))return false;
    const left=parse(src.textContent),right=parse(dst.textContent);
    if(!left || !right)return false;
    const bounds=(actions,i,p)=>[i ? actions[i].start : 0,actions[i+1]?.start ?? p.textContent.length];
    const host=[copy,...copy.querySelectorAll("*")].findLast(el=>el.children.length===left.length &&
      [...el.children].every((slot,i)=>compact(slot.textContent)===compact(src.textContent.slice(...bounds(left,i,src)))));
    if(!host)return false;
    const slots=[...host.children],last=slots.at(-1).classList.contains("sns-action-last");
    const nodes=[];
    // Existing EPUBs can already contain an actions bar. Reusing its enclosing
    // classes inside every field would create several nested bars.
    const plain=dst.cloneNode(true);
    if(plain.classList.contains("sns-actions")){
      plain.classList.remove("sns-actions");
      if(!plain.classList.length)plain.removeAttribute("class");
      for(const span of plain.querySelectorAll("span.sns-action")){
        span.classList.remove("sns-action","sns-action-last");
        if(!span.classList.length)span.removeAttribute("class");
        if(!span.attributes.length)span.replaceWith(...Array.from(span.childNodes));
      }
      plain.normalize();
    }
    for(const [j,action] of right.entries()){
      const i=left.findIndex(a=>a.role===action.role);
      let slot;
      if(i>=0)slot=slots[i].cloneNode(true);
      else{
        // Optional replies/views inherit shared formatting only, never a
        // highlighted like count or an attribute specific to a single item.
        if(!slots.every(el=>el.localName===slots[0].localName))return false;
        slot=slots[0].cloneNode(false);
        for(const attr of [...slot.attributes]){
          if(attr.name==="class"){
            for(const cls of [...slot.classList])if(!slots.every(el=>el.classList.contains(cls)))slot.classList.remove(cls);
          }else if(!slots.every(el=>el.getAttributeNS(attr.namespaceURI,attr.localName)===attr.value))slot.removeAttributeNS(attr.namespaceURI,attr.localName);
        }
        slot.textContent=slots[0].textContent;
      }
      const from=fragment(""),to=fragment("");
      const [begin,end]=bounds(right,j,plain);
      const leaves=textLeaves(slot);
      // A styled number stops before a trailing unit or separator.
      const valueOnly=i>=0 && leaves.length>1 && leaves.at(-1).data.trim()===left[i].value;
      const cut=valueOnly ? action.offset+action.value.length : end;
      from.append(piece(src,...bounds(left,Math.max(0,i),src)));
      to.append(piece(plain,begin,cut));
      if(!bindFieldLeaves(from,to,slot))return false;
      if(cut<end)slot.append(...Array.from(piece(plain,cut,end).childNodes));
      if(last)slot.classList.toggle("sns-action-last",j===right.length-1);
      nodes.push(slot);
    }
    host.replaceChildren(...nodes);
    return true;
  }
  // Bind the text leaves of an authored field without rebuilding its elements.
  // Only cut destination text at corresponding token boundaries. A link or
  // bookmark that spans a boundary is left to the element-level transfer.
  function bindFieldLeaves(src,dst,copy,leaves=textLeaves(copy)){
    if(identities([copy]))return false;
    const source=[...src.children],dest=[...dst.children];
    const value=compact(src.textContent);
    if(!value || !leaves.length || !dest.length || compact(leaves.map(n=>n.data).join(""))!==value)return false;
    function contents(p){
      const attrs=[...p.attributes].filter(a=>!a.name.startsWith("xmlns"));
      if(!attrs.length)return Array.from(p.childNodes);
      const span=block(p.ownerDocument,"span");
      for(const a of attrs)span.setAttributeNS(a.namespaceURI,a.name,a.value);
      span.append(...Array.from(p.childNodes));return [span];
    }
    if(leaves.length===1){
      const replacements=[];
      // Preserve the join the author used when several paragraphs occupied
      // one leaf. New paragraphs in separate fields are repeated by repeatFields.
      const leaf=leaves[0],first=source[0].textContent.trim();
      const at=leaf.data.indexOf(first);
      const join=source.length>1 && at>=0 ? /^\s*/u.exec(leaf.data.slice(at+first.length))[0] : " ";
      dest.forEach((p,i)=>{if(i)replacements.push(join);replacements.push(...contents(p.cloneNode(true)));});
      leaf.replaceWith(...replacements);return true;
    }
    if(source.length>1 && source.length===dest.length && leaves.length===source.length &&
        source.every((p,i)=>compact(p.textContent)===compact(leaves[i].data))){
      dest.forEach((p,i)=>leaves[i].replaceWith(...contents(p.cloneNode(true))));
      return true;
    }
    if(source.length!==1 || dest.length!==1)return false;
    const a=source[0].textContent,b=dest[0].textContent;
    const tokens=s=>{
      let pos=0;
      return [...s.matchAll(/[\p{L}\p{M}]+|\p{N}+(?:[.,]\p{N}+)*|[^\s\p{L}\p{M}\p{N}]/gu)].map(m=>{
        const t={s:m[0],begin:pos,raw:m.index};pos+=m[0].length;return t;
      });
    };
    const left=tokens(a),right=tokens(b);
    const wordType=s=>/^\p{N}/u.test(s)?"number":/^[\p{L}\p{M}]/u.test(s)?"word":s;
    const aligned=left.length===right.length && left.every((t,i)=>wordType(t.s)===wordType(right[i].s));
    // A repeated separator is identified by its position among separators of
    // that kind, independently of how many words there are between them.
    const anchor=t=>wordType(t.s)==="word" ? t.s : wordType(t.s);
    const srcAnchors=Map.groupBy(left,anchor),dstAnchors=Map.groupBy(right,anchor);
    function corresponding(index){
      const token=left[index],peers=srcAnchors.get(anchor(token)),others=dstAnchors.get(anchor(token));
      if(!others || others.length!==peers.length)return null;
      return right.indexOf(others[peers.indexOf(token)]);
    }
    const cuts=[0];let pos=0;
    for(const leaf of leaves.slice(0,-1)){
      pos+=compact(leaf.data).length;
      const i=left.findIndex(t=>t.begin===pos);
      if(i<=0)return false;
      let j=i;
      const before=corresponding(i-1),after=corresponding(i);
      if(after!=null && before!=null && before+1!==after){
        // A shared word can also occur inside the new value. Prefer its
        // structural boundary (such as ':' or '|') over the incidental word.
        const head=wordType(left[i-1].s),tail=wordType(left[i].s);
        if(head==="word" && tail!=="word")j=after;
        else if(tail==="word" && head!=="word")j=before+1;
        else return false;
      }else if(after!=null)j=after;
      else if(before!=null)j=before+1;
      else if(!aligned){
        // Preserve an emphasized word at the beginning or end of a longer
        // phrase even when its neighbours have no shared literal text.
        if(wordType(left[i-1].s)!=="word" || wordType(left[i].s)!=="word")return false;
        const nextStyled=leaves[cuts.length].parentElement;
        const closesStyle=nextStyled.contains(leaf);
        if(!closesStyle && leaf.parentElement.contains(nextStyled))j=right.length-(left.length-i);
        if(!right[j] || !right[j-1] || wordType(right[j].s)!=="word" || wordType(right[j-1].s)!=="word")return false;
      }
      if(j<=0 || j>=right.length)return false;
      const cut=/\s$/u.test(leaf.data) ? right[j].raw : right[j-1].raw+right[j-1].s.length;
      if(cut<=cuts.at(-1))return false;
      cuts.push(cut);
    }
    cuts.push(b.length);
    const parts=leaves.map((_,i)=>contents(piece(dest[0],cuts[i],cuts[i+1])));
    leaves.forEach((leaf,i)=>leaf.replaceWith(...parts[i]));return true;
  }
  // Repeated labeled values (votes, views, prices, etc.) may omit an item.
  // Each surviving item takes its own authored element and destination range.
  function bindLabeledValues(src,dst,copy){
    if(src.childElementCount!==1 || dst.childElementCount!==1 || identities([copy]))return false;
    function segments(value){
      const numbers=[...value.matchAll(/\d+(?:[.,]\d+)*(?:\s*[천만억kmb])?(?:\s*[개회명건])?/giu)];
      let begin=0;const parts=[];
      for(const n of numbers){
        const label=compact(value.slice(begin,n.index)).replace(/^[|｜·•/,]+/u,"");
        if(!label || parts.some(p=>p.label===label))return [];
        const stop=n.index+n[0].length;
        const end=stop+/^\s*/u.exec(value.slice(stop))[0].length;
        parts.push({label,begin,end});begin=end;
      }
      return begin===value.length?parts:[];
    }
    const a=src.firstElementChild,b=dst.firstElementChild,left=segments(a.textContent),right=segments(b.textContent);
    if(!left.length || !right.length || left.length===1 && right.length===1 || !left.some(l=>right.some(r=>r.label===l.label)))return false;
    const host=[copy,...copy.querySelectorAll("*")].findLast(el=>el.children.length===left.length &&
      [...el.children].every((child,i)=>compact(child.textContent)===compact(a.textContent.slice(left[i].begin,left[i].end))));
    if(!host)return false;
    const slots=Array.from(host.children),next=[];
    const structure=slot=>{
      const clone=slot.cloneNode(true);
      for(const leaf of textLeaves(clone))leaf.data="#";
      return clone;
    };
    const model=structure(slots[0]),uniform=slots.every(slot=>model.isEqualNode(structure(slot)));
    const choices=[];
    for(const [j,r] of right.entries()){
      let i=left.findIndex(l=>l.label===r.label);
      if(i<0){if(!uniform)return false;i=0;}
      choices.push(i);
      if(j && !/\s$/u.test(slots[choices[j-1]].textContent)){
        while(r.begin>right[j-1].begin && /\s/u.test(b.textContent[r.begin-1]))r.begin--;
        right[j-1].end=r.begin;
      }
    }
    for(const [j,r] of right.entries()){
      const i=choices[j];
      const old=left[i], item=slots[i].cloneNode(true),from=fragment(""),to=fragment("");
      from.append(piece(a,old.begin,old.end));to.append(piece(b,r.begin,r.end));
      if(!bindFieldLeaves(from,to,item))return false;
      next.push(item);
    }
    host.replaceChildren(...next);return true;
  }
  // Keep decorations and literal labels in the user's DOM. Only the range
  // occupied by the original manuscript is allowed to receive candidate text.
  function fieldTextNodes(root,begin,end){
    const selected=[],walker=root.ownerDocument.createTreeWalker(root,NodeFilter.SHOW_TEXT);
    const nodes=[];
    for(let node=walker.nextNode();node;node=walker.nextNode())if(node.data.trim())nodes.push(node);
    let cursor=0;
    for(const node of nodes){
      const next=cursor+compact(node.data).length;
      if(next>begin && cursor<end){
        const offsets=[...node.data.matchAll(/\S/g)].map(m=>m.index);
        const lo=offsets[Math.max(0,begin-cursor)],hi=offsets[Math.min(end,next)-cursor-1]+1;
        if(hi<node.length)node.splitText(hi);
        selected.push(lo?node.splitText(lo):node);
      }
      cursor=next;
      if(cursor>=end)break;
    }
    return selected;
  }
  function withoutBrackets(p){
    const match=/^(\s*[\[【［])([^\[\]【】［］]+)([\]】］]\s*)$/u.exec(p.textContent);
    if(!match)return null;
    const inner=piece(p,match[1].length,p.textContent.length-match[3].length);
    if(p.id)inner.id=p.id;
    return inner;
  }
  function separatedParts(p,all){
    const text=p.textContent,parts=[];let start=0;
    for(const m of text.matchAll(/\s*(?:[|｜]|(?<!\d)[:：])\s*|\s+\/\s+/gu)){
      if(!text.slice(start,m.index).trim())return null;
      parts.push(piece(p,start,m.index));start=m.index+m[0].length;
      if(!all)break;
    }
    if(!parts.length || !text.slice(start).trim())return null;
    parts.push(piece(p,start,text.length));return parts;
  }
  function separatedField(index,node,pos){
    // Prefer a single label/value boundary when the rest of the line is
    // intact (e.g. a time). Split further only if the user edited more cuts.
    for(const all of [false,true]){
      const parts=separatedParts(node,all);
      if(!parts || all && parts.length===2)continue;
      let cursor=pos;const ranges=[];
      for(const part of parts){
        const text=compact(part.textContent),start=index.value.indexOf(text,cursor);
        if(start<0 || ranges.length && /[\p{L}\p{N}]/u.test(index.value.slice(cursor,start)))break;
        cursor=start+text.length;ranges.push({start,end:cursor});
      }
      if(ranges.length===parts.length)return {ranges,all};
    }
    return null;
  }
  // Temporarily give bare text and <br/>-separated lines their own bounds,
  // so a repeated line carries its marker and inline tags as a single unit.
  // The working wrappers are removed before serialization.
  const looseLine="data-bookie-line";
  function groupLooseLines(root){
    for(const parent of [root,...root.querySelectorAll("p,div,section,article,aside,header,footer,li,dt,dd,blockquote,td,th")]){
      if(!Array.from(parent.children).some(n=>n.localName==="br" || !inlineTags.has(n.localName)))continue;
      const nodes=Array.from(parent.childNodes);
      const hasBreak=nodes.some(n=>n.localName==="br");
      let run=[];
      function group(){
        if(!run.length)return;
        if(run.some(n=>n.textContent.trim() && (hasBreak || n.nodeType===3))){
          const line=block(parent.ownerDocument,"span");
          line.setAttribute(looseLine,"");
          run[0].before(line);line.append(...run);
        }
        run=[];
      }
      for(const node of nodes){
        if(node.nodeType===1 && !inlineTags.has(node.localName)){group();continue;}
        if(node.localName==="br")group();
        run.push(node);
      }
      group();
    }
  }
  function fieldName(text){
    const label=/^\s*[\[【［]?\s*([\p{L}][\p{L}\p{N} _.-]{0,32})\s*[:：|｜]/u.exec(text);
    return label ? compact(label[1]) : "";
  }
  // Discard only the seed's reference bindings before inserting destination
  // DOM. IDs and links are validated again against the selected candidate.
  function detachReferences(source,copy){
    if(!identities([copy]) || identities([copy])!==identities([source]) || source.querySelector("img"))return;
    for(const el of copy.querySelectorAll("*")){
      for(const key of ["id","href","epub:type"])el.removeAttribute(key);
      if(el.localName!=="a")continue;
      if(el.hasAttribute("class") || el.hasAttribute("style")){
        const span=block(el.ownerDocument,"span");
        for(const key of ["class","style"])if(el.hasAttribute(key))span.setAttribute(key,el.getAttribute(key));
        span.append(...Array.from(el.childNodes));el.replaceWith(span);
      }else el.replaceWith(...Array.from(el.childNodes));
    }
    copy.normalize();
  }
  function locateFields(index,units){
    const fields=[];
    let pos=0;
    for(const unit of units){
      let value=unit.parts.map(p=>compact(p.node.textContent)).join("");
      if(!value)continue;
      let start=index.value.indexOf(value,pos);
      if(start<0 && unit.parts.length===1){
        const original=unit.parts[0].node,inner=withoutBrackets(original);
        if(inner && compact(inner.textContent)){
          value=compact(inner.textContent);
          start=index.value.indexOf(value,pos);
          unit.unwrapped=true;
        }
        if(start<0){
          const field=separatedField(index,inner || original,pos);
          if(!field)return null;
          start=field.ranges[0].start;unit.separated=field;
          value=index.value.slice(start,field.ranges.at(-1).end);
        }
      }
      if(start<0)return null;
      pos=start+value.length;
      fields.push({...unit,start,end:pos});
    }
    // Repeated names must be assigned in order. If a fixed label could be
    // mistaken for manuscript content, defer to the other structural mappers.
    let limit=index.value.length;
    for(let k=fields.length-1;k>=0;k--){
      const {start,end}=fields[k],value=index.value.slice(start,end);
      if(index.value.lastIndexOf(value,limit-value.length)!==start)return null;
      limit=start;
    }
    return fields;
  }
  // Recognise explicit list numbering only in decorations added before the
  // source text. Manuscript numbers must always come from the candidate.
  function listMarker(models){
    if(models.length<2 || !models.every(m=>m.offset))return null;
    const prefixes=models.map(m=>compact(m.nodes.map(n=>n.textContent).join("")).slice(0,m.offset));
    const first=/^([①-⑳]|\d+)([.)、:：-]?)$/u.exec(prefixes[0]);
    if(!first)return null;
    const circled=first[1]>="①",base=circled?first[1].codePointAt(0):Number(first[1]);
    const marker=i=>circled && base+i<="⑳".codePointAt(0) ? String.fromCodePoint(base+i) :
      circled ? String(base+i-"①".codePointAt(0)+1)+"." : String(base+i).padStart(first[1].length,"0");
    if(!prefixes.every((text,i)=>text===marker(i)+first[2]))return null;
    return (copy,i)=>{
      const firstLeaf=textLeaves(copy)[0];
      if(firstLeaf?.data.trimStart().startsWith(first[1])){
        firstLeaf.data=firstLeaf.data.replace(first[1],marker(i));
      }
    };
  }
  function repeatFields(sourceRows,example,targetRows,target,design){
    if(!target.sourceRoles || !target.targetRoles)return null;
    function units(rows,c,roles,pairs){
      const firsts=new Map((pairs||[]).map(u=>[u.start,u]));
      const result=[];
      for(let i=c.start;i<=c.end;i++){
        const group=firsts.get(i),end=group && group.end<=c.end?group.end:i;
        // A blank line or image has no selectable character range of its own.
        if(post && i===end && !rows[i].text.trim()){
          if(rows===targetRows && c===target)result.push({role:"empty-post-row",parts:[{i,node:elementFor(rows,i).cloneNode(true)}]});
          continue;
        }
        result.push({role:roles[i] || (rows[i].blank?"blank":"body"),name:i===end?fieldName(rows[i].text):"",parts:sourceParts(rows,{type:"original",start:i,end,
          from:i===c.start?c.from:undefined,to:end===c.end?c.to:undefined})});
        i=end;
      }
      return result;
    }
    const post=target.sourceGroup==="X" || target.sourceGroup==="X 계정";
    const root=design.cloneNode(true),models=new Map(),slots=[];
    if(post){
      const empty=[...root.querySelectorAll("p")].filter(p=>!p.textContent.trim());
      for(let i=example.start;i<=example.end;i++)if(!sourceRows[i].text.trim()){
        const original=elementFor(sourceRows,i),n=empty.findIndex(p=>p.isEqualNode(original));
        if(n>=0)empty.splice(n,1)[0].remove();
      }
    }
    groupLooseLines(root);
    const index=blockIndex(root);
    const sourceUnits=locateFields(index,units(sourceRows,example,target.sourceRoles,target.sourceUnits));
    if(!sourceUnits?.length)return null;
    for(let k=0;k<sourceUnits.length;k++){
      const u=sourceUnits[k];
      const left=sourceUnits[k-1]?.end ?? 0;
      const findNodes=()=>index.field(u.start,u.end,left,sourceUnits[k+1]?.start ?? index.value.length);
      let nodes=findNodes();
      // Several manuscript paragraphs can be deliberately joined in a single
      // edited field. Accumulate consecutive parts only while that role agrees.
      while(!nodes.length && sourceUnits[k+1]?.role===u.role && !u.unwrapped){
        const more=sourceUnits[++k];
        if(more.unwrapped || more.start!==u.end)return null;
        u.parts.push(...more.parts);u.joined=true;u.end=more.end;
        nodes=findNodes();
      }
      if(!nodes.length)return null;
      if(nodes.some(n=>slots.some(s=>s.nodes.some(el=>el.contains(n)||n.contains(el)))))return null;
      const offset=u.start-index.spans.get(nodes[0]).start;
      const model={...u,nodes,parent:nodes[0].parentNode,offset};
      slots.push(model);
      if(!models.has(u.role))models.set(u.role,[]);
      models.get(u.role).push(model);
    }
    const dest=[];
    for(const u of units(targetRows,target,target.targetRoles,target.targetUnits)){
      const templates=models.get(u.role);
      if(dest.at(-1)?.role===u.role && templates?.length===1 && templates[0].joined)dest.at(-1).parts.push(...u.parts);
      else dest.push(u);
    }
    const byRole=Map.groupBy(dest,u=>u.role),used=new Map(),output=[],markers=new Map();
    for(const u of dest){
      const choices=models.get(u.role) || (u.role==="reply" ? models.get("comment") : u.role==="comment" && models.get("reply"));
      if(!choices){output.push({nodes:u.parts.map(p=>p.node)});continue;}
      const n=used.get(u.role)||0;used.set(u.role,n+1);
      const named=u.name ? choices.filter(m=>m.name===u.name) : [];
      const byName=named.length===1;
      const model=byName?named[0]:choices[choices.length===byRole.get(u.role).length?n:0],copy=fragment("");
      copy.append(...model.nodes.map(el=>el.cloneNode(true)));
      if(!byName && choices.length>1 && choices.length!==byRole.get(u.role).length){
        if(!markers.has(choices))markers.set(choices,listMarker(choices));
        // Only repeat styling common to the example's items. In particular,
        // one highlighted nickname does not make every future nickname red.
        const trees=choices.map(m=>m.nodes.flatMap(el=>[el,...el.querySelectorAll("*")]));
        const copyTree=Array.from(copy.querySelectorAll("*"));
        const compatible=trees.every(tree=>tree.length===copyTree.length && tree.every((el,k)=>el.localName===copyTree[k].localName));
        if(compatible)copyTree.forEach((el,k)=>{
          for(const a of Array.from(el.attributes))if(!trees.every(tree=>tree[k].getAttributeNS(a.namespaceURI,a.localName)===a.value)){
            if(a.name==="class"){
              for(const cls of Array.from(el.classList))if(!trees.every(tree=>tree[k].classList.contains(cls)))el.classList.remove(cls);
            }else el.removeAttributeNS(a.namespaceURI,a.localName);
          }
        });
        else {
          const plainest=choices.reduce((best,m)=>m.nodes.reduce((n,el)=>n+el.querySelectorAll("*").length,0)<best.size?
            {m,size:m.nodes.reduce((n,el)=>n+el.querySelectorAll("*").length,0)}:best,{m:model,size:Infinity}).m;
          if(plainest!==model){
            // A varying inner decoration cannot be inferred by ordinal.
            for(const el of [...copy.querySelectorAll("span,strong,b,i,em,u")])el.replaceWith(...Array.from(el.childNodes));
          }
        }
      }
      const src=fragment(""),dst=fragment("");
      src.append(...model.parts.map(p=>p.node.cloneNode(true)));
      dst.append(...u.parts.map(p=>p.node.cloneNode(true)));
      detachReferences(src,copy);
      if(model.unwrapped){
        if(dst.childElementCount!==1)return null;
        const a=withoutBrackets(src.firstElementChild),b=withoutBrackets(dst.firstElementChild);
        if(!a || !b)return null;
        src.replaceChildren(a);dst.replaceChildren(b);
      }
      if(src.childElementCount===1 && dst.childElementCount===1 && copy.childElementCount===1 && !model.separated &&
          !/^account(?:-\d+)?$/.test(u.role) && !(post && u.role==="reactions")){
        const keyed=window.BookieEffects.roleFields?.(src.firstElementChild,copy.firstElementChild,dst.firstElementChild);
        if(keyed && compact(keyed.textContent)===compact(dst.textContent)){
          output.push({model,nodes:[keyed]});continue;
        }
      }
      if(model.separated){
        if(src.childElementCount!==1 || dst.childElementCount!==1)return null;
        const {ranges,all}=model.separated;
        const a=separatedParts(src.firstElementChild,all),b=separatedParts(dst.firstElementChild,all);
        if(a?.length!==ranges.length || b?.length!==ranges.length)return null;
        // Work from the right so replacing a long value cannot move a later cut.
        const offset=model.offset-model.start;
        let expected=compact(copy.textContent);
        for(let i=ranges.length-1;i>=0;i--){
          const begin=ranges[i].start+offset,end=ranges[i].end+offset;
          const leaves=fieldTextNodes(copy,begin,end);
          expected=expected.slice(0,begin)+compact(b[i].textContent)+expected.slice(end);
          src.replaceChildren(a[i]);dst.replaceChildren(b[i]);
          if(!bindFieldLeaves(src,dst,copy,leaves))return null;
        }
        if(compact(copy.textContent)!==expected)return null;
        if(!byName)markers.get(choices)?.(copy,n);
        output.push({model,nodes:Array.from(copy.childNodes)});
        continue;
      }
      const content=compact(copy.textContent),length=model.end-model.start;
      if(content.length!==length){
        const leaves=fieldTextNodes(copy,model.offset,model.offset+length);
        if(!bindFieldLeaves(src,dst,copy,leaves))return null;
        const expected=content.slice(0,model.offset)+compact(dst.textContent)+content.slice(model.offset+length);
        if(compact(copy.textContent)!==expected)return null;
        if(!byName)markers.get(choices)?.(copy,n);
        output.push({model,nodes:Array.from(copy.childNodes)});
        continue;
      }
      const expected=compact(dst.textContent);
      let filled=false;
      if(model.parts.length===1 && u.parts.length===1){
        if(/^account(?:-\d+)?$/.test(u.role))filled=fillAccountHeader(src.firstElementChild,dst.firstElementChild,copy);
        else if(post && u.role==="reactions")
          filled=fillPostActions(src.firstElementChild,dst.firstElementChild,copy);
        else if(post && u.role.endsWith("-media") && dst.firstElementChild.matches("div.rdx-df") &&
            copy.childElementCount===1 && copy.firstElementChild.matches("div.rdx-df,p") && !copy.firstElementChild.childElementCount){
          const media=dst.firstElementChild,style=copy.firstElementChild;
          for(const cls of style.classList)media.classList.add(cls);
          if(style.hasAttribute("style"))media.style.cssText+=";"+style.style.cssText;
          copy.replaceChildren(media);filled=true;
        }
      }
      if(!filled && copy.childElementCount===1 && model.parts.length===1 && u.parts.length===1){
        const field=copy.firstElementChild;
        if(replayStyles(src.firstElementChild,field,dst.firstElementChild)){
          copy.replaceChildren(dst.firstElementChild);filled=true;
        }else if(!identities([field])){
          const leaf=textLeaves(field).find(t=>t.data.includes(src.textContent.trim()));
          if(leaf && src.textContent.trim()){
            const begin=leaf.data.indexOf(src.textContent.trim()), range=leaf.ownerDocument.createRange();
            range.setStart(leaf,begin);range.setEnd(leaf,begin+src.textContent.trim().length);
            range.deleteContents();const f=leaf.ownerDocument.createDocumentFragment();
            const p=dst.firstElementChild;
            if(p.attributes.length){const span=block(p.ownerDocument,"span");for(const a of p.attributes)span.setAttributeNS(a.namespaceURI,a.name,a.value);span.append(...Array.from(p.childNodes));f.append(span);}
            else f.append(...Array.from(p.childNodes));
            range.insertNode(f);filled=true;
          }
        }
      }
      if(!filled && !bindLabeledValues(src,dst,copy) && !bindFieldLeaves(src,dst,copy) &&
          !fillTextSlots(src,dst,copy,false) && !fillTextSlots(src,dst,copy,true))return null;
      if(compact(copy.textContent)!==expected)return null;
      output.push({model,nodes:Array.from(copy.childNodes)});
    }
    // Keep the outer/titled/list containers. Spans from one repeated list
    // may alternate between comments and replies in a new order.
    let previous=null;
    for(let i=0;i<output.length;i++){
      const {model,nodes}=output[i];
      if(!nodes.length)continue;
      const reordered=previous && model && previous.parentNode===model.parent &&
        (previous.compareDocumentPosition(model.nodes[0]) & Node.DOCUMENT_POSITION_PRECEDING);
      const previousSlot=post && !model && output[i-1]?.model?.nodes.at(-1);
      const body=previousSlot && previousSlot.matches(".sns-head") && previousSlot.nextElementSibling;
      if(body && body.matches(".sns-content"))body.prepend(...nodes);
      else if(previous && (!model || reordered))previous.after(...nodes);
      else{
        const anchor=model || output.slice(i+1).find(t=>t.model)?.model;
        if(!anchor)return null;
        anchor.nodes[0].before(...nodes);
      }
      previous=nodes.at(-1);
    }
    for(const {nodes} of slots)for(const node of nodes)node.remove();
    const ordered=output.flatMap(t=>t.nodes).filter(n=>n.nodeType===1);
    if(ordered.some((n,i)=>i && !(ordered[i-1].compareDocumentPosition(n)&Node.DOCUMENT_POSITION_FOLLOWING)))return null;
    for(const line of root.querySelectorAll("["+looseLine+"]"))line.replaceWith(...Array.from(line.childNodes));
    return root;
  }

  // Untyped manual selections already passed the original-text matcher. Its
  // markers define the boundary between a fixed field and a variable run.
  function manualRoles(items,c){
    const {from,to}=limits(items,c);
    return Object.fromEntries(items.slice(c.start,c.end+1).map((row,offset)=>{
      const i=c.start+offset;
      const parts=window.BookieEffects.layoutParts?.(row.text.slice(i===c.start?from:0,i===c.end?to:undefined)) || [];
      const key=parts.map(p=>p.key.replace(/^heading .+/u,"heading")).filter(Boolean).join("/");
      return [i,key || (row.blank?"blank":"body")];
    }));
  }
  function sameFieldOrder(sourceRows,source,targetRows,target){
    const length=source.end-source.start;
    if(length!==target.end-target.start)return false;
    if(!target.sourceRoles || !target.targetRoles)return true;
    const names=new Set();
    for(let i=source.start;i<=source.end;i++){
      const name=fieldName(sourceRows[i].text);
      if(name)names.add(name);
    }
    for(let i=0;i<=length;i++){
      if(target.sourceRoles[source.start+i]!==target.targetRoles[target.start+i])return false;
      const name=fieldName(targetRows[target.start+i].text);
      if(names.has(name) && name!==fieldName(sourceRows[source.start+i].text))return false;
    }
    return true;
  }

  // Repeat account containers as units. Repeating a header and its body
  // independently can put the second account inside the first one's card.
  function repeatAccounts(sourceRows,example,targetRows,target,edited){
    const root=edited.cloneNode(true),index=blockIndex(root),models=[];
    let pos=0;
    for(const a of target.sourceAccounts){
      const value=compact(sourceRows.slice(a.start,a.end+1).map(r=>r.text).join(""));
      const begin=index.value.indexOf(value,pos);
      let nodes=begin<0?[]:index.section(begin,begin+value.length);
      // Generated X cards may have a visible menu or icons in addition to
      // the text. The next unused card with this handle identifies the slot.
      if(!nodes.length){
        const handle=sourceRows[a.start].text.split("@").at(-1).trim();
        const card=[...root.querySelectorAll(".snsbox")].find(el=>!models.some(m=>m.nodes.some(n=>n.contains(el))) &&
          el.querySelectorAll(".sns-head").length===1 && el.querySelector(".sns-sub")?.textContent.trim()==="@"+handle);
        if(!card)return null;
        nodes=[card];
      }
      if(nodes.some(n=>models.some(m=>m.nodes.some(el=>el.contains(n)||n.contains(el)))))return null;
      pos=index.spans.get(nodes.at(-1)).end;
      models.push({account:a,nodes});
    }
    const roles=(items,a)=>{
      const map={[a.start]:"account"};
      for(let j=a.start+1;j<=a.end;j++)if(!items[j].blank)map[j]=a.footer!=null&&j>=a.footer?"reactions":"body";
      return map;
    };
    const slots=models.map(m=>m.nodes[0].ownerDocument.createComment("account"));
    models.forEach((model,i)=>model.nodes[0].before(slots[i]));
    for(const [i,a] of target.targetAccounts.entries()){
      const k=Math.min(i,models.length-1),model=models[k],s=model.account;
      const code=model.nodes.map(n=>serializeFragment(n)).join("\n");
      const src={type:"original",start:s.start,end:s.end,html:code};
      const dest={type:"original",start:a.start,end:a.end,to:a.end===target.end?target.to:undefined,
        sourceRoles:roles(sourceRows,s),targetRoles:roles(targetRows,a),sourceGroup:"X 계정"};
      let html=transferStructured(sourceRows,src,targetRows,dest);
      if(html==null && model.nodes.some(n=>n.matches(".snsbox.sns-x") || n.querySelector(".snsbox.sns-x"))){
        const built=matchLayout(sourceRows,src,targetRows,{...dest,sourceGroup:"X"});
        if(built.label==="후보 원문에 선택한 서식 적용")html=built.html;
      }
      if(html==null)return null;
      slots[k].before(...Array.from(fragment(html).childNodes));
    }
    models.forEach((m,k)=>{for(const n of m.nodes)n.remove();slots[k].remove();});
    return root;
  }

  function transferStructured(sourceRows, example, targetRows, target) {
    try {
      const post=postLayout(sourceRows,example,targetRows,target);
      if(post)target={...target,sourceRoles:post.sourceRoles,targetRoles:post.targetRoles};
      const preset=example.preset;
      const entry=preset && window.BookieEffectCatalog?.findEntry?.(preset.group,preset.label);
      if (entry && !preset.manual && window.BookieEffectPresets) {
        const build=(rows,c)=>window.BookieEffectPresets.build({...entry,group:preset.group},markup(rows,{...c,type:"original",html:null,customHtml:null}));
        const initial=build(sourceRows,example);
        const format=window.BookieEditCode?.format || cleanNamespaces;
        // When only the styling changed, start with the target's own preset
        // fields. More involved HTML edits still use the authored design.
        const code=example.html ?? example.customHtml ?? "";
        const unchanged=!initial.manual && format(initial.html)===format(code);
        if(!initial.manual && !unchanged && !post?.shifted && window.BookieEffects.styleChanges){
          const change=window.BookieEffects.styleChanges(initial.html,code);
          if(change)try{
            const candidate=build(targetRows,target);
            const changed=!candidate.manual && change(candidate.html);
            if(changed?.html)return markup(targetRows,{...target,html:changed.html});
          }catch{ /* Fall through to the manual layout when the preset does not fit. */ }
        }
        if (unchanged || !initial.manual && preset.group==="X" && target.sourceGroup==="X") {
          const next=build(targetRows,target);
          if (unchanged) return next.manual ? null : markup(targetRows,{...target,html:next.html});
          if (!next.manual && !post?.shifted) {
            const output=fragment(next.html);
            if (replayStyles(fragment(initial.html),fragment(code),output,true)) {
              return markup(targetRows,{...target,html:serializeBlock(output,"original")});
            }
          }
        }
      }
      const src = defaultBlock(sourceRows, example, false);
      const dest = defaultBlock(targetRows, target, false);
      const seed=markup(sourceRows,example);
      // Some edits remove or combine fields. An identical source fragment
      // (including links and IDs) can reuse even that manually edited layout.
      const sourceBase=example.type==="original" ? src : defaultBlock(sourceRows,{...example,type:"original"},false);
      const targetBase=target.type==="original" ? dest : defaultBlock(targetRows,{...target,type:"original"},false);
      if (sourceBase.isEqualNode(targetBase)) return markup(targetRows,{...target,html:seed});
      const {root:edited,sourceAt}=boundaryFragment(seed);
      if (sourceAt) return markup(targetRows,{...target,html:seed});
      const partial = partialBlocks.has(edited);
      const result = html=>markup(targetRows,{...target,html:partial ? restoreBoundaryCode(html) : html});
      if(!partial && example.start===example.end && target.start===target.end && sourceBase.firstElementChild && targetBase.firstElementChild &&
          fillPostActions(sourceBase.firstElementChild,targetBase.firstElementChild,edited))
        return result(serializeBlock(edited,"original"));
      if(target.sourceAccounts && target.targetAccounts && !partial){
        const accounts=repeatAccounts(sourceRows,example,targetRows,target,edited);
        if(accounts)return result(serializeBlock(accounts,"original"));
      }
      if(!partial && sourceBase.childElementCount===1 && targetBase.childElementCount===1 && edited.childElementCount===1){
        const keyed=window.BookieEffects.roleFields?.(sourceBase.firstElementChild,edited.firstElementChild,targetBase.firstElementChild);
        if(keyed && compact(keyed.textContent)===compact(targetBase.textContent)){
          const mapped=edited.cloneNode(false);mapped.append(keyed);
          return result(serializeBlock(mapped,"original"));
        }
      }
      const sameFields=!post?.shifted && sameFieldOrder(sourceRows,example,targetRows,target);
      const layout=()=>target.sourceRoles && target.targetRoles ? target : {...target,
        sourceRoles:manualRoles(sourceRows,example),targetRoles:manualRoles(targetRows,target)};
      // The same paragraph count can hide a missing byline and an extra body
      // paragraph. Resolve roles before any positional style replay.
      if(!sameFields && !partial){
        const matched=repeatFields(sourceRows,example,targetRows,layout(),edited);
        if(matched)return result(serializeBlock(matched,"original"));
      }
      if (target.sourceGroup==="X" && !sameFields) {
        // The second header can move even when the total row count stays the same.
        return transferPostFields(sourceRows,example,targetRows,target,edited) ? result(serializeBlock(edited,"original")) : null;
      }
      const editedRoot = example.type === "original" ? edited : edited.childElementCount === 1 && edited.firstElementChild;
      const alignedParagraphs = example.type !== "original" || src.children.length === dest.children.length &&
        Array.from(src.children).every((p,i)=>!!p.textContent.trim()===!!dest.children[i].textContent.trim());
      if (!partial && alignedParagraphs && (sameFields || !target.sourceRoles) && editedRoot && replayStyles(src,editedRoot,dest)) {
        return markup(targetRows,{...target,html:serializeBlock(dest,target.type)});
      }
      if (example.type === "original") {
        // A wrapper around intact source paragraphs can also be applied when
        // the other passage has different inline tags, links or footnotes.
        const paragraphs = Array.from(edited.querySelectorAll("p"));
        if (sameFields && alignedParagraphs && paragraphs.length === src.children.length && paragraphs.length === dest.children.length &&
            textLeaves(edited).every(text=>text.parentElement.closest("p"))) {
          const replacements = Array.from(dest.children,el=>el.cloneNode(true));
          if (paragraphs.every((p,i)=>!Array.from(p.childNodes).some(n=>n.nodeType===7 && n.target===boundaryTag) &&
              replayStyles(src.children[i],p,replacements[i]))) {
            paragraphs.forEach((p,i)=>p.replaceWith(replacements[i]));
            return result(serializeBlock(edited,"original"));
          }
        }
      }
      // Match the user's text against the converted manuscript, independent
      // of which output wrapper (chat, board, system or custom) was chosen.
      const rawSrc=sourceBase;
      const rawDest=targetBase;
      if (example.start===example.end && target.start===target.end) {
        const single=root=>root.firstElementChild, a=single(rawSrc), b=single(rawDest);
        const bracket=/^(\s*\[)([^\[\]]+)(\]\s*)$/u;
        const from=a && bracket.exec(a.textContent), to=b && bracket.exec(b.textContent);
        if(from && to && edited.textContent.trim()===from[2].trim()){
          const innerSrc=rawSrc.cloneNode(false), innerDest=rawDest.cloneNode(false);
          innerSrc.append(piece(a,from[1].length,a.textContent.length-from[3].length));
          innerDest.append(piece(b,to[1].length,b.textContent.length-to[3].length));
          const leaves=textLeaves(edited);
          if(leaves.length===1 && leaves[0].data.trim()===from[2].trim()){
            const body=innerDest.firstElementChild;
            const holder=leaves[0].parentElement;
            for(const attr of body.attributes)if(!holder.hasAttribute(attr.name))holder.setAttributeNS(attr.namespaceURI,attr.name,attr.value);
            leaves[0].replaceWith(...Array.from(body.childNodes));
            return result(serializeBlock(edited,"original"));
          }
          if(fillTextSlots(innerSrc,innerDest,edited,false))return result(serializeBlock(edited,"original"));
        }
      }
      // A hand-styled reaction line may use an icon for each original label.
      // Map the counts by their labeled positions, including abbreviated units.
      if (example.start===example.end && target.start===target.end && !partial &&
          !sourceBase.firstElementChild?.childElementCount && !targetBase.firstElementChild?.childElementCount &&
          !identities([edited,sourceBase,targetBase])) {
        const parse=window.BookieEffects.postReactions || window.BookieAutoSocial?.xReactions;
        const left=parse?.(sourceBase.textContent),right=parse?.(targetBase.textContent);
        const number=/\p{Nd}+(?:[,.，．]\p{Nd}+)*(?:\s*[천만억kmb])?/giu;
        if (left && right && left.length===right.length &&
            left.every((r,i)=>r.label===right[i].label) &&
            sourceBase.textContent.replace(number,"#")===targetBase.textContent.replace(number,"#")) {
          const leaves=textLeaves(edited), values=leaves.flatMap(node=>Array.from(node.data.matchAll(number),m=>({node,pos:m.index,value:m[0]})));
          if (values.length===left.length && values.every((v,i)=>v.value===left[i].value)) {
            for (let i=values.length-1;i>=0;i--) values[i].node.replaceData(values[i].pos,values[i].value.length,right[i].value);
            return result(serializeBlock(edited,"original"));
          }
        }
      }
      const repeated=sameFields && repeatFields(sourceRows,example,targetRows,layout(),edited);
      if(repeated)return result(serializeBlock(repeated,"original"));
      if(transferPostFields(sourceRows,example,targetRows,target,edited))return result(serializeBlock(edited,"original"));
      if (fillTextSlots(rawSrc,rawDest,edited,false) || window.BookieEffects.inlineParts && fillTextSlots(rawSrc,rawDest,edited,true)) {
        return result(serializeBlock(edited,"original"));
      }
      // For structural edits the destination must have the same inline tree;
      // otherwise copying a wrapper could silently remove its original styling.
      const shape = root => [root, ...root.querySelectorAll("*")].map(el =>
        [el.localName, el.children.length, el.getAttribute("class"), el.getAttribute("style")].join("|")).join("\n");
      if (shape(src) !== shape(dest)) return null;
      const a = textLeaves(src), b = textLeaves(dest), copy = textLeaves(edited);
      if (a.length !== b.length || copy.length !== a.length || a.some((node,i) => node.textContent !== copy[i].textContent)) return null;
      const keys = ["id","href","src","epub:type"];
      const refs = root => [root, ...root.querySelectorAll("*")].filter(el => keys.some(k => el.hasAttribute(k)));
      const originals = refs(src), replacements = refs(dest), editedRefs = refs(edited);
      if (originals.length !== replacements.length || originals.length !== editedRefs.length) return null;
      for (let i = 0; i < originals.length; i++) {
        for (const key of keys) {
          if (originals[i].getAttribute(key) !== editedRefs[i].getAttribute(key) || originals[i].hasAttribute(key) !== replacements[i].hasAttribute(key)) return null;
          if (replacements[i].hasAttribute(key)) editedRefs[i].setAttribute(key, replacements[i].getAttribute(key));
        }
      }
      copy.forEach((node,i) => { node.textContent = b[i].textContent; });
      return result(serializeBlock(edited,"original"));
    } catch { return null; }
  }

  function transfer(sourceRows,example,targetRows,target) {
    return transferStructured(sourceRows,example,targetRows,target) ??
      window.BookieEffects.transferDraft?.(sourceRows,example,targetRows,target) ?? null;
  }

  // A field can be in a different container in the user's design. Locate its
  // place in that design using the example, and fill it from the corresponding
  // role in the destination. Never rebuild the surrounding user HTML.
  function transferDesignFields(base, design, destination) {
    const result=design.cloneNode(true), slots=Array.from(result.querySelectorAll("*"));
    const used=new Set(), changes=[];
    const words=el=>el.textContent.replace(/\s+/gu,"");
    const key=el=>el.localName+"."+Array.from(el.classList).join(".");
    function fill(model,targets) {
      const value=words(model);
      const options=slots.filter(el=>!used.has(el) && (el.localName===model.localName ||
        Array.from(model.classList).some(cls=>el.classList.contains(cls))) && words(el)===value);
      // If text occurs several times, the original field class distinguishes
      // e.g. a nickname from the same word in a message.
      options.sort((a,b)=>Number(key(b)===key(model))-Number(key(a)===key(model)));
      for (const slot of options) {
        let copies=targets.map(el=>el.cloneNode(true));
        // Also verify empty/omitted fields against the example's own shape.
        if (!(copies.length ? copies : [model.cloneNode(true)]).every(copy=>replayStyles(model,slot,copy,true))) {
          // e.g. a manually added <strong> or <u> around the whole field.
          if (!value || model.childElementCount || identities([slot]) || textLeaves(slot).length!==1) continue;
          copies=targets.map(target=>{
            const copy=slot.cloneNode(true);
            for (const a of target.attributes) {
              if (a.name==="class") for (const cls of target.classList) {
                if (!model.classList.contains(cls)) copy.classList.add(cls);
              }
              else if (!a.name.startsWith("xmlns") && !copy.hasAttribute(a.name)) copy.setAttributeNS(a.namespaceURI,a.name,a.value);
            }
            textLeaves(copy)[0].replaceWith(...Array.from(target.childNodes,n=>n.cloneNode(true)));
            return copy;
          });
        }
        changes.push({slot,copies});
        for (const el of [slot,...slot.querySelectorAll("*")]) used.add(el);
        for (let el=slot.parentElement;el;el=el.parentElement) used.add(el);
        return true;
      }
      if (!value && !model.childElementCount) return true;
      if (!model.childElementCount || Array.from(model.childNodes).some(n=>n.nodeType===3 && n.data.trim())) return false;
      const children=Array.from(model.children);
      const groups=Map.groupBy(children,key);
      for (const target of targets) if (Array.from(target.children).some(el=>!groups.has(key(el)))) return false;
      for (const child of children) {
        const peers=groups.get(key(child)), index=peers.indexOf(child), next=[];
        for (const target of targets) {
          const matches=Array.from(target.children).filter(el=>key(el)===key(child));
          next.push(...matches.slice(index,index===peers.length-1 ? undefined : index+1));
        }
        if (!fill(child,next)) return false;
      }
      return true;
    }
    if (!fill(base,[destination]) || !changes.length) return null;
    for (const {slot,copies} of changes) slot.replaceWith(...copies);
    return words(result)===words(destination) && identities([result])===identities([destination]) ? result : null;
  }

  // A common wrapper is safe only when it carries the authored effect through
  // to the result. A plain paragraph inside a styled shell is not a substitute
  // for a missing name, button, decorated field or nested card.
  function coversDesign(design,output){
    const attrs=el=>Array.from(el.attributes).filter(a=>!["id","href","src","epub:type"].includes(a.name) && !a.name.startsWith("xmlns"));
    const meaningful=el=>attrs(el).length || !["div","p","span"].includes(el.localName);
    const compatible=(el,model)=>el.localName===model.localName && attrs(model).every(a=>{
      if(a.name==="class")return [...model.classList].every(cls=>el.classList.contains(cls));
      if(a.name==="style")return [...model.style].every(key=>el.style.getPropertyValue(key)===model.style.getPropertyValue(key) &&
        el.style.getPropertyPriority(key)===model.style.getPropertyPriority(key));
      return el.getAttributeNS(a.namespaceURI,a.localName)===a.value;
    });
    const nodes=[...output.querySelectorAll("*")];
    return [...design.querySelectorAll("*")].filter(meaningful).every(model=>nodes.some(el=>{
      if(!compatible(el,model))return false;
      for(let parent=model.parentElement;parent && parent!==design;parent=parent.parentElement){
        if(!meaningful(parent))continue;
        el=el.parentElement;
        while(el && el!==output && !compatible(el,parent))el=el.parentElement;
        if(!el || el===output)return false;
      }
      return true;
    }));
  }

  // Called only for a confirmed structural match when literal field transfer
  // was ambiguous. Every content node and reference comes from the target.
  function matchLayout(sourceRows, example, items, target, legacyComparison=false) {
    const raw = markup(items,{...target,type:"original",html:null,customHtml:null});
    const edited = example.html ?? example.customHtml;
    const design = edited ? fragmentForLayout(edited) : null;
    // Structural transfer has already tried these fields. A positional
    // fallback can silently style a caption as prose or a view count as likes.
    if(!legacyComparison && design && postLayout(sourceRows,example,items,target)?.shifted)
      return {html:raw,unmapped:true,label:"계정·본문·첨부·반응 중 예시와 연결할 수 없는 부분이 있어 원문을 유지했어요."};
    let preset = example.preset;
    if (!preset && target.sourceGroup==="X" && design?.querySelector(".snsbox.sns-x")) {
      preset={group:"X",label:design.querySelector(".sns-x.sns-mini") ? "미니멀형" : "전체형"};
    }
    const entry = preset && window.BookieEffectCatalog?.findEntry(preset.group,preset.label);
    if (entry && window.BookieEffectPresets) {
      try {
        const built=window.BookieEffectPresets.build({...entry,group:preset.group},raw);
        if (!built.manual) {
          const output=fragment(built.html);
          // A custom wrapper or a moved card belongs to the design too.
          // Only use the generated layout directly if its structure agrees.
          let filled=output;
          if (design) {
            const src=markup(sourceRows,{...example,type:"original",html:null,customHtml:null});
            const base=window.BookieEffectPresets.build({...entry,group:preset.group},src);
            filled=null;
            if (legacyComparison) {
              // 4.0.137.6 saved generated and hand-edited candidate HTML in the
              // same field. Reconstruct that version only to identify its output.
              if (!base.manual) replayStyles(fragment(base.html),design,output,false,true);
              const model=design.firstElementChild, card=output.firstElementChild;
              if (model && card && model.localName===card.localName && design.childElementCount===1 && output.childElementCount===1) {
                for (const cls of model.classList) card.classList.add(cls);
                if (model.hasAttribute("style")) card.setAttribute("style",model.getAttribute("style"));
              }
              filled=output;
            } else if (!base.manual) {
              const model=fragment(base.html);
              filled=transferDesignFields(model,design,output);
              if (!filled && replayStyles(model,design,output,false,true)) filled=output;
            }
          }
          if (filled) {
            const html=serializeBlock(filled,"original");
            markup(items,{...target,html});
            return {html,label:"후보 원문에 선택한 서식 적용"};
          }
        }
      } catch { /* Use the target's original DOM if preset fields cannot retain its references. */ }
    }

    const output=fragment(raw);
    if (design) {
      const base=fragment(markup(sourceRows,{...example,type:"original",html:null,customHtml:null}));
      const filled=!legacyComparison && transferDesignFields(base,design,output);
      if (filled) {
        const html=serializeBlock(filled,"original");
        markup(items,{...target,html});
        return {html,label:"후보 원문에 선택한 서식 적용"};
      }
      const contentChildren=el=>Array.from(el.children).filter(child=>child.textContent.trim() || child.matches("img") || child.querySelector("img"));
      const singleChild=el=>{
        const children=contentChildren(el);
        return children.length===1 && !Array.from(el.childNodes).some(n=>n.nodeType===3 && n.data.trim()) ? children[0] : null;
      };
      const styled=el=>el.hasAttribute("class") || el.hasAttribute("style");
      const copyStyle=(model,el)=>{
        for (const cls of model.classList) el.classList.add(cls);
        if (model.hasAttribute("style")) el.setAttribute("style",[el.getAttribute("style"),model.getAttribute("style")].filter(Boolean).join(";"));
      };
      let parent=design, shell=output.cloneNode(false), slot=shell;
      let model=singleChild(parent);
      while (model && /^(div|section|article|blockquote|header|footer|figure)$/.test(model.localName)) {
        const wrapper=block(output.ownerDocument,model.localName);
        copyStyle(model,wrapper);slot.appendChild(wrapper);slot=wrapper;
        parent=model;model=singleChild(parent);
      }
      const fields=contentChildren(parent);
      const source=sourceParts(sourceRows,example).filter(p=>p.node.textContent.trim() || p.node.querySelector("img"));
      const parts=sourceParts(items,{...target,type:"original"});
      const live=parts.filter(p=>p.node.textContent.trim() || p.node.querySelector("img"));
      const paragraphFields=fields.every(el=>/^(p|div|h[1-6]|blockquote|li)$/.test(el.localName));
      const sharedInline=el=>el && /^(span|b|strong|i|em|u|del|s|sub|sup|small|code)$/.test(el.localName);
      const fieldDesign=field=>{
        const path=[field];
        for(let child=singleChild(field);sharedInline(child);child=singleChild(child)) path.push(child);
        return JSON.stringify(path.map(el=>[el.localName,el.getAttribute("class"),el.getAttribute("style")]));
      };
      const uniformField=fields.length && paragraphFields && fields.every(el=>fieldDesign(el)===fieldDesign(fields[0])) ? fields[0] : null;
      let position=0;
      for (const {i,node} of parts) {
        let rendered=node;
        if (node.textContent.trim() || node.querySelector("img")) {
          let field=null;
          if (paragraphFields && fields.length===source.length) {
            if (target.targetRoles && target.sourceRoles) {
              const role=target.targetRoles[i], index=source.findIndex(part=>role && target.sourceRoles[part.i]===role);
              field=fields[index];
            } else if (live.length===source.length) field=fields[position];
          }
          field=field || uniformField;
          if (field && field.localName!==node.localName && field.localName!=="li") {
            rendered=block(node.ownerDocument,field.localName);
            for(const attr of node.attributes) rendered.setAttributeNS(attr.namespaceURI,attr.name,attr.value);
            rendered.append(...Array.from(node.childNodes));
          }
          if (field && styled(field)) copyStyle(field,rendered);
          let inline=field ? singleChild(field) : model;
          let insert=rendered;
          const contents=Array.from(rendered.childNodes);
          while (sharedInline(inline)) {
            const wrapper=block(node.ownerDocument,inline.localName);
            copyStyle(inline,wrapper);insert.appendChild(wrapper);insert=wrapper;inline=singleChild(inline);
          }
          if (insert!==rendered) insert.append(...contents);
          position++;
        }
        slot.appendChild(rendered);
      }
      const html=serializeBlock(shell,"original");
      if (html!==raw && (legacyComparison || coversDesign(design,shell))) {
        markup(items,{...target,html});
        return {html,label:"후보 원문에 공통 서식 적용"};
      }
    }
    const html=markup(items,{...target,html:null,customHtml:null,preserveText:true});
    if(!legacyComparison && edited && (!design || !coversDesign(design,fragment(html)) || html===raw &&
        compact(edited)!==compact(markup(sourceRows,{...example,type:"original",html:null,customHtml:null})))){
      return {html,unmapped:true,label:"예시 HTML의 일부 서식을 연결하지 못했어요. 예시를 수정하면 후보 전체를 다시 연결해요."};
    }
    return {html,label:html===raw ? "옮길 공통 서식이 없어 후보 원문 유지" : "후보 원문에 효과 적용"};
  }

  function fragmentForLayout(html) {
    try { const root=fragment(html);checkCustom(root);return root; }
    catch { return null; }
  }

  window.BookieEffects = Object.assign(window.BookieEffects || {}, {
    rows, markup, retainEffects, appliedPattern, manualRoles, transfer, matchLayout, canOverlay, splitAutoXPair, sameRegion, glyphCss, sliceParagraph:piece,
    fragment, serializeFragment, serializeDocument, cleanNamespaces, markupTokens, checkCustom,
    continuation(html) {
      const {root,open,close}=boundaryFragment(html);
      checkCustom(root);
      return {open,close};
    },
    rowLayout: (items, candidate) => serializeFragment(defaultBlock(items, candidate, true)),
    render: (xhtml, candidates) => compose(xhtml, candidates, false),
    renderFinal: (xhtml, candidates) => compose(xhtml, candidates, false, true),
    preview: (xhtml, candidates) => compose(xhtml, candidates, true)
  });
})();
