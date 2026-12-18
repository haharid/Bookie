// Apply one inline template to all occurrences of a phrase in the manuscript.
(() => {
  "use strict";
  const escapeText=text=>text.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
  const quickStyles=[["굵게","strong"],["기울임","em"],["밑줄","u"]];

  // Changing the search phrase can reuse custom markup. Update only a single
  // literal occurrence in text; leave matching words in attributes untouched.
  function phraseOffset(template,old) {
    if (template===old) return 0;
    if (!old) return -1;
    let hit=-1,cursor=0;
    for (const token of [...window.BookieEditCode.markupTokens(template),{start:template.length,end:template.length}]) {
      const segment=template.slice(cursor,token.start),i=segment.indexOf(old);
      if (i>=0) {
        if (hit>=0 || segment.indexOf(old,i+old.length)>=0) return -1;
        hit=cursor+i;
      }
      cursor=token.end;
    }
    return hit;
  }
  function replacePhrase(template,previous,next) {
    const old=escapeText(previous),hit=phraseOffset(template,old);
    return hit<0 ? template : template.slice(0,hit)+escapeText(next)+template.slice(hit+old.length);
  }

  function open({parent,query="",count,apply,undo,canUndo=false}) {
    const doc=parent?.ownerDocument || document, previousFocus=doc.activeElement;
    function el(name,text,cls) {
      const node=doc.createElement(name);
      if (text!=null) node.textContent=text;
      if (cls) node.className=cls;
      return node;
    }
    function button(text,action,cls) {
      const node=el("button",text,cls);node.type="button";node.addEventListener("click",action);return node;
    }
    function field(title,control,cls) {
      const label=el("label",null,cls || "be-field");
      label.append(el("span",title),control);return label;
    }
    const panel=el("dialog",null,"be-dialog be-word-tools");
    panel.setAttribute("aria-label","검색어 전체 서식");
    const head=el("header",null,"be-word-heading");
    const close=button("×",()=>finish(false),"be-close");close.setAttribute("aria-label","닫기");
    head.append(el("h2","검색어 전체 서식"),close);
    const content=el("div",null,"be-word-content");
    const phrase=el("input");phrase.type="text";phrase.value=query;
    phrase.autocomplete="off";phrase.spellcheck=false;
    const countText=el("p",null,"be-word-matches");
    countText.setAttribute("role","status");countText.setAttribute("aria-live","polite");
    const styles=el("div",null,"be-word-styles");
    styles.setAttribute("role","group");styles.setAttribute("aria-label","빠른 서식");
    const template=el("textarea");template.spellcheck=false;template.rows=3;
    template.setAttribute("wrap","soft");
    const detail=el("p",null,"be-word-note");
    detail.setAttribute("aria-live","polite");
    const controls=el("footer",null,"be-word-actions");
    const undoButton=button("최근 검색어 서식 되돌리기",()=>commit(true));
    const submit=button("전체 0곳에 반영",()=>commit(false),"be-primary");
    if (undo) controls.append(undoButton);
    controls.append(submit);

    const buttons=new Map();
    for (const [title,name] of quickStyles) {
      const control=button(title,()=>{
        control.setAttribute("aria-pressed",String(control.getAttribute("aria-pressed")!=="true"));
        writeTemplate();
      });
      control.setAttribute("aria-pressed","false");
      buttons.set(name,control);styles.append(control);
    }
    const color=el("input"); color.type="color";color.value="#333333";
    const size=el("select");
    for (const factor of ["","0.8","0.9","1","1.1","1.2","1.3","1.5","1.75","2"]) {
      size.add(new Option(factor ? factor+"배" : "원본",factor ? factor+"em" : ""));
    }
    styles.append(field("글자색",color,"be-word-color"),field("글자 크기",size,"be-word-size"));
    content.append(field("검색어",phrase),countText,styles,field("적용할 HTML",template),detail);
    panel.append(head,content,controls);

    let base=escapeText(query),lastPhrase=query,cleared=null,tint="",matched=null,rule=null;
    let timer,version=0,closed=false,busy=false,resolve;
    const complete=new Promise(done=>{resolve=done;});
    function updateButtons() {
      submit.textContent="전체 "+(matched==null ? "…" : String(matched))+"곳에 반영";
      submit.disabled=busy || !rule || !matched;
      undoButton.disabled=busy || !(typeof canUndo==="function" ? canUndo() : canUndo);
      close.disabled=busy;
    }
    function validate() {
      rule=null;
      detail.textContent="";detail.classList.remove("be-word-error");
      if (phrase.value.trim() && template.value===escapeText(phrase.value)) {
        detail.textContent="위에서 서식을 선택하거나 아래 HTML에서 검색어를 감싸 주세요.";
      } else if (phrase.value.trim()) {
        try { rule=window.BookieWordFormat.rule(phrase.value,template.value); }
        catch(error) {detail.textContent=error.message || String(error);detail.classList.add("be-word-error");}
      }
      template.setAttribute("aria-invalid",String(detail.classList.contains("be-word-error")));
      updateButtons();
    }
    function writeTemplate() {
      const literal=escapeText(phrase.value),at=phraseOffset(base,literal);
      // Keep the selected color/size closest to the matching text, including
      // inside an existing class or color the user wrote in their template.
      let text=at<0 ? base : literal;
      for (const [,name] of quickStyles) if (buttons.get(name).getAttribute("aria-pressed")==="true") {
        text="<"+name+">"+text+"</"+name+">";
      }
      const style=[tint && "color: "+tint,size.value && "font-size: "+size.value].filter(Boolean).join("; ");
      if (style) text='<span style="'+style+'">'+text+'</span>';
      template.value=at<0 ? text : base.slice(0,at)+text+base.slice(at+literal.length);
      validate();
    }
    function recount() {
      const token=++version,word=phrase.value;
      clearTimeout(timer);matched=word.trim() ? null : 0;
      countText.textContent=word.trim() ? "전체 회차에서 찾고 있어요." : "찾을 낱말이나 구절을 입력해 주세요.";
      updateButtons();
      if (!word.trim()) return;
      timer=setTimeout(async()=>{
        try {
          const total=await count(word);
          if (token!==version || closed) return;
          if (!Number.isSafeInteger(total) || total<0) throw Error("적용할 곳의 수를 확인할 수 없어요.");
          matched=total;countText.textContent="전체 회차에서 "+total+"곳을 찾았어요.";
        } catch(error) {
          if (token!==version || closed) return;
          matched=null;countText.textContent=error.message || String(error);
        }
        updateButtons();
      },140);
    }
    function finish(applied) {
      if (closed || busy && !applied) return;
      closed=true;version++;clearTimeout(timer);
      parent?.removeEventListener("close",parentClose);
      if (panel.open) panel.close();
      panel.remove();
      if (previousFocus?.isConnected) previousFocus.focus({preventScroll:true});
      resolve(applied);
    }
    function parentClose() {if (!busy) finish(false);}
    async function commit(revert) {
      if (busy || (revert ? undoButton.disabled : submit.disabled)) return;
      busy=true;panel.setAttribute("aria-busy","true");
      content.inert=true;updateButtons();
      try {
        if (revert) await undo();
        else await apply(rule);
        finish(true);
      } catch(error) {
        detail.textContent=error.message || String(error);detail.classList.add("be-word-error");
        busy=false;content.inert=false;panel.removeAttribute("aria-busy");updateButtons();
      }
    }
    phrase.addEventListener("input",()=>{
      if (!phrase.value && lastPhrase) cleared={template:base,word:lastPhrase};
      if (phrase.value && !lastPhrase && cleared) base=replacePhrase(cleared.template,cleared.word,phrase.value);
      else base=replacePhrase(base,lastPhrase,phrase.value);
      if (phrase.value) cleared=null;
      lastPhrase=phrase.value;writeTemplate();recount();
    });
    template.addEventListener("input",()=>{
      base=template.value;cleared=null;tint="";size.value="";
      for (const control of buttons.values()) control.setAttribute("aria-pressed","false");
      validate();
    });
    color.addEventListener("input",()=>{tint=color.value;writeTemplate();});
    color.addEventListener("change",()=>{tint=color.value;writeTemplate();});
    size.addEventListener("change",writeTemplate);
    panel.addEventListener("cancel",event=>{event.preventDefault();finish(false);});
    panel.addEventListener("close",()=>finish(false));
    parent?.addEventListener("close",parentClose);
    doc.body.append(panel);
    writeTemplate();recount();
    panel.showModal();phrase.focus();phrase.select();
    return complete;
  }
  window.BookieWordTools={open};
})();
