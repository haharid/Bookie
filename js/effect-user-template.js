// Edit the presentation of a recognized example. Real names, text nodes,
// paragraphs, anchors and row annotations always come from the current book.
(() => {
  "use strict";
  const effects=window.BookieEffects, catalog=window.BookieEffectCatalog;
  const binding="data-bookie-field", xhtml="http://www.w3.org/1999/xhtml";
  const names={wn:"영상제목",wm:"영상정보",wcc:"댓글본문",wcf:"댓글반응",wcount:"댓글수",
    "sns-name":"닉네임","sns-sub":"아이디","sns-content":"게시문","sns-tag":"해시태그",
    "notice-title":"알림제목","notice-text":"알림본문","notice-count":"알림건수","notice-icon":"알림아이콘",
    kbubble:"말풍선",wplay:"재생표시"};
  const models=new Map();
  const write=root=>Array.from(root.childNodes,effects.serializeFragment).join("");
  const token=id=>"{{"+id+"}}";
  const fieldKey=id=>"@"+id;
  const contentKey=id=>"#"+id;
  const failure=message=>{throw Error(message);};

  function reusableMarkup(root) {
    if (!root.childElementCount) failure("서식에는 한 개 이상의 HTML 태그가 있어야 해요.");
    effects.checkCustom(root);
    const walker=root.ownerDocument.createTreeWalker(root,NodeFilter.SHOW_ALL);
    for (let node;(node=walker.nextNode());) {
      if (![1,3,8].includes(node.nodeType)) failure("예문 HTML에는 태그와 원문 필드만 사용할 수 있어요.");
      if (node.nodeType===1 && ["id","href","src","epub:type"].some(name=>node.hasAttribute(name))) {
        failure("공용 서식에는 고정 ID나 링크를 넣을 수 없어요. 원고의 링크와 ID는 필드에 함께 들어가요.");
      }
    }
  }
  function modelFor(entry,baseMarkup) {
    const key=JSON.stringify([entry.group,entry.label]);
    const stock=baseMarkup ?? catalog.exampleMarkup(entry);
    if (typeof stock!=="string") failure("저장된 서식의 기준 예문 HTML을 확인해 주세요.");
    const previous=models.get(key);
    if (previous?.stock===stock) return previous;
    const original=effects.fragment(stock);
    reusableMarkup(original);
    const counts=new Map(), byId=new Map();
    function unique(stem) {
      const index=(counts.get(stem)||0)+1;
      counts.set(stem,index);
      return index===1 ? stem : stem+"_"+index;
    }
    function visit(el,parent,id) {
      const model={el,parent,id,children:[],order:[],content:[]};
      if (id) byId.set(id,model);
      const hasElements=!!el.childElementCount;
      for (const node of [...el.childNodes]) {
        if (node.nodeType===1) {
          const cls=node.classList[0] || node.localName;
          const childId=unique(names[cls] || cls);
          const child=visit(node,model,childId);
          model.children.push(child);model.order.push(fieldKey(childId));
        } else if (hasElements && node.nodeType===3 && node.data.trim()) {
          const part=unique(id+"_글");
          model.content.push(part);model.order.push(contentKey(part));node.data=token(part);
        }
      }
      if (id) {
        el.setAttribute(binding,id);
        if (!hasElements && !["img","br"].includes(el.localName)) {
          model.content.push(id);model.order.push(contentKey(id));el.textContent=token(id);
        }
      }
      return model;
    }
    const root=visit(original,null,"");
    const result={root,byId,stock,source:write(original)};
    models.set(key,result);return result;
  }

  // Compile the relationship between each original field and any new tags
  // wrapped around it. A tag shared by several fields becomes one wrapper.
  function compile(entry,source,baseMarkup) {
    const model=modelFor(entry,baseMarkup);
    if (model.last?.source===source) return model.last;
    const root=effects.fragment(source);
    // Check exactly the same EPUB tags/styles as the manuscript editor. Field
    // annotations are editor controls and never part of a finished document.
    const check=root.cloneNode(true);
    for (const el of check.querySelectorAll("["+binding+"]")) el.removeAttribute(binding);
    reusableMarkup(check);
    const bindings=new Map();
    for (const el of root.querySelectorAll("["+binding+"]")) {
      const id=el.getAttribute(binding);
      if (!model.byId.has(id)) failure("알 수 없는 원문 필드예요: "+id);
      if (bindings.has(id)) failure("원문 필드가 두 번 들어갔어요: "+id);
      bindings.set(id,el);
    }
    for (const [id,ref] of model.byId) {
      if (!bindings.has(id) && (ref.content.length || !ref.children.length)) failure("예문 HTML에서 원문 필드가 빠졌어요: "+id);
    }
    // A removed container may be unwrapped when its own manuscript content
    // is empty. Its retained children still have to stay in reading order.
    const plans=new Map();
    function order(ref) {
      return ref.order.flatMap(key=>{
        const child=key[0]==="@" && model.byId.get(key.slice(1));
        return child && !bindings.has(child.id) ? order(child) : [key];
      });
    }
    function inspect(ref,el) {
      const paths=new Map(), keys=[];
      function walk(nodes,path) {
        for (const n of nodes) {
          if (n.nodeType===1) {
            const id=n.getAttribute(binding);
            if (id) {
              const k=fieldKey(id);keys.push(k);paths.set(k,path);
            } else {
              const count=keys.length;
              walk(n.childNodes,[...path,n]);
              if (keys.length===count) failure("새 태그 안에 원문 필드 또는 {{…}}를 넣어 주세요.");
            }
          } else if (n.nodeType===3 && n.data.trim()) {
            const m=/^\s*\{\{([^{}]+)\}\}\s*$/u.exec(n.data);
            if (!m) failure("고정 예문 대신 원문이 들어갈 {{…}} 표시를 사용해 주세요.");
            const k=contentKey(m[1]);keys.push(k);paths.set(k,path);
          } else if (n.nodeType!==3 && n.nodeType!==8) failure("예문 HTML에는 태그와 원문 필드만 사용할 수 있어요.");
        }
      }
      walk(el.childNodes,[]);
      const expected=order(ref);
      if (keys.length!==expected.length || expected.some((v,i)=>keys[i]!==v)) {
        const missing=expected.find(k=>!paths.has(k));
        failure(missing ? "원문 위치를 확인해 주세요: "+(missing[0]==="#" ? token(missing.slice(1)) : missing.slice(1)) :
          "원문의 순서와 각 필드의 {{…}}를 유지해 주세요. 필드 주위에는 새 태그를 넣을 수 있어요.");
      }
      plans.set(ref,{el,paths});
    }
    inspect(model.root,root);
    for (const [id,el] of bindings) inspect(model.byId.get(id),el);
    model.last={source,model,plans};return model.last;
  }

  // Select using the built-in class and ancestry before changing any tags.
  // Repeated source nodes reuse the corresponding example field, and inline
  // markup belonging only to the manuscript stays attached to its field.
  function referenceFor(node,choices,counts) {
    if (node.nodeType!==1) return null;
    let best=0, same=[];
    for (const ref of choices) {
      const cls=[...ref.el.classList];
      const common=cls.filter(c=>node.classList.contains(c)).length;
      if (cls.length && !common || !cls.length && ref.el.localName!==node.localName) continue;
      const score=common*4 + (node.localName===ref.el.localName ? 2 : 1) + (common===cls.length ? 1 : 0);
      if (score>best) {best=score;same=[ref];}
      else if (score===best) same.push(ref);
    }
    if (!same.length) return null;
    const first=same[0], n=counts.get(first)||0;
    counts.set(first,n+1);return same[Math.min(n,same.length-1)];
  }

  function editElement(el,ref,style) {
    const orig=ref.el;
    if (el.localName!==style.localName && style.localName!==orig.localName) {
      const replacement=el.ownerDocument.createElementNS(xhtml,style.localName);
      for (const a of el.attributes) replacement.setAttributeNS(a.namespaceURI,a.name,a.value);
      replacement.append(...el.childNodes);el=replacement;
    }
    for (const cls of orig.classList) if (!style.classList.contains(cls)) el.classList.remove(cls);
    for (const cls of style.classList) if (!orig.classList.contains(cls)) el.classList.add(cls);
    if (el.hasAttribute("class") && !el.classList.length) el.removeAttribute("class");
    const attrs=new Set([...orig.attributes,...style.attributes].map(a=>a.name));
    for (const name of attrs) {
      if (name===binding || name==="class" || orig.getAttribute(name)===style.getAttribute(name)) continue;
      if (name==="style") {
        for (const k of orig.style) if (!style.style.getPropertyValue(k)) el.style.removeProperty(k);
        for (const k of style.style) el.style.setProperty(k,style.style.getPropertyValue(k),style.style.getPropertyPriority(k));
      } else {
        const attr=style.getAttributeNode(name);
        if (attr) el.setAttributeNS(attr.namespaceURI,attr.name,attr.value);
        else el.removeAttribute(name);
      }
    }
    return el;
  }

  function transform(entry,source,html,baseMarkup) {
    const {model,plans}=compile(entry,source,baseMarkup);
    if (source===model.source) return html;
    const result=effects.fragment(html);
    const protectedPlayer=entry.videoPlayer && result.querySelector(".wy > .wt > .wplay");
    const playerParents=protectedPlayer ? [protectedPlayer.parentElement.parentElement,protectedPlayer.parentElement,protectedPlayer] : [];
    const outputPlayer=[];
    function arrange(output,pieces,plan) {
      output.replaceChildren();
      const paths=pieces.map(({key})=>plan.paths.get(key));
      // Keep whitespace between wrapped siblings inside their common wrapper
      // as well. Example indentation must not split one div into several.
      let next=[];
      for (let i=paths.length-1;i>=0;i--) {
        if (paths[i]) {next=paths[i];continue;}
        if (pieces[i].node.nodeType!==3 || pieces[i].node.data.trim()) {next=[];continue;}
        paths[i]={next};
      }
      let chain=[],containers=[output];
      for (const [i,{node}] of pieces.entries()) {
        let path=paths[i]||[];
        if (path.next) {
          let length=0;
          while (length<chain.length && chain[length]===path.next[length]) length++;
          path=chain.slice(0,length);
        }
        let shared=0;
        while (shared<chain.length && shared<path.length && chain[shared]===path[shared]) shared++;
        containers.length=shared+1;
        for (const wrapper of path.slice(shared)) {
          const copy=wrapper.cloneNode(false);
          containers.at(-1).append(copy);containers.push(copy);
        }
        containers.at(-1).append(node);chain=path;
      }
    }
    function visit(el,ref) {
      const plan=plans.get(ref),counts=new Map(),pieces=[];
      let textIndex=0;
      // A footnote or a link may enclose several recognized pieces (for
      // example one link spanning both the nickname and @handle). Work inside
      // that source node without splitting the anchor or duplicating its ID.
      const named=ref.children.filter(child=>child.el.classList.length);
      function insideSource(node) {
        if (!plan || !named.length || !node.childElementCount) return;
        const nested=[];
        for (const n of [...node.childNodes]) {
          const match=referenceFor(n,named,counts);
          if (match) nested.push(...visit(n,match));
          else {if (n.nodeType===1) insideSource(n);nested.push({node:n,key:""});}
        }
        arrange(node,nested,plan);
      }
      for (const node of [...el.childNodes]) {
        const child=referenceFor(node,ref.children,counts);
        if (child) pieces.push(...visit(node,child));
        else {
          let key="";
          if (node.nodeType===1) insideSource(node);
          if (ref.content.length && (ref.children.length===0 || node.nodeType===3 && node.data.trim())) {
            key=contentKey(ref.content[Math.min(textIndex,ref.content.length-1)]);
            if (node.nodeType===3 && node.data.trim()) textIndex++;
          }
          pieces.push({node,key});
        }
      }
      if (!plan) {
        if ([...el.attributes].some(a=>!["class","style"].includes(a.name))) {
          failure("이 원문의 링크·문단 위치를 유지하려면 예문 태그 "+ref.id+"를 남겨 주세요.");
        }
        return pieces;
      }
      const output=ref.id ? editElement(el,ref,plan.el) : el;
      if (playerParents.includes(el)) outputPlayer[playerParents.indexOf(el)]=output;
      arrange(output,pieces,plan);
      return [{node:output,key:fieldKey(ref.id)}];
    }
    visit(result,model.root);
    if (protectedPlayer) {
      // A newer built-in video can introduce a player that the archived
      // sample did not have yet. The untouched runtime nodes are authoritative.
      const [card,screen,play]=playerParents.map((node,i)=>outputPlayer[i] || node);
      if (!card || !screen || !play || play.localName!=="span" || screen.localName!=="div" ||
          play.parentElement!==screen || screen.parentElement!==card || play.childElementCount) {
        failure("영상의 재생 표시는 영상 칸 안의 <div class=\"wt\"><span class=\"wplay\"> 구조를 유지해 주세요.");
      }
      card.classList.add("wy");screen.classList.add("wt");play.classList.add("wplay");
    }
    return write(result);
  }

  function example(entry,template,baseMarkup) {
    return transform(entry,template,catalog.exampleMarkup(entry),baseMarkup);
  }
  window.BookieUserTemplate={
    source:(entry,baseMarkup)=>modelFor(entry,baseMarkup).source,
    validate(entry,template,baseMarkup) {
      if (baseMarkup!=null) transform(entry,template,baseMarkup,baseMarkup);
      example(entry,template,baseMarkup);
    },
    example,apply:transform
  };
})();
