// Pick all or individual occurrences of an applied effect to convert.
(() => {
  "use strict";
  function open({parent,items,targets,prepare,apply,undo,canUndo=false}) {
    const doc=parent?.ownerDocument || document, previousFocus=doc.activeElement;
    const groups=new Map();
    for (const item of items) {
      if (!groups.has(item.group)) groups.set(item.group,[]);
      groups.get(item.group).push(item);
    }
    function el(name,text,cls) {
      const node=doc.createElement(name);
      if (text!=null) node.textContent=text;
      if (cls) node.className=cls;
      return node;
    }
    function button(text,click,cls) {
      const node=el("button",text,cls);node.type="button";node.onclick=click;
      return node;
    }
    function field(text,control) {
      const label=el("label",null,"be-field");label.append(el("span",text),control);return label;
    }
    const dialog=el("dialog",null,"be-dialog be-convert");
    dialog.setAttribute("aria-label","효과 변경");
    const header=el("header",null,"be-convert-header");
    const close=button("×",()=>finish(false),"be-close");close.setAttribute("aria-label","닫기");
    header.append(el("h2","효과 변경"),close);
    const fields=el("div",null,"be-convert-fields");
    const from=el("select"),to=el("select");
    from.className="be-convert-from";to.className="be-convert-to";
    for (const [group,entries] of groups) from.add(new Option(group+" · "+entries.length+"곳",group));
    if (!groups.size) {from.add(new Option("반영된 효과 없음",""));from.disabled=true;}
    fields.append(field("현재 효과",from),field("바꿀 효과",to));
    const tools=el("div",null,"be-convert-tools"),counts=el("span");
    counts.setAttribute("role","status");
    const all=button("전체 선택",()=>selectAll(true)),none=button("전체 해제",()=>selectAll(false));
    tools.append(counts,all,none);
    const list=el("div",null,"be-convert-list");list.setAttribute("role","group");list.setAttribute("aria-label","변경할 원문 구간");
    const actions=el("footer",null,"be-convert-actions"),error=el("p",null,"be-convert-error");
    error.setAttribute("role","alert");
    const submit=button("선택한 0곳 변경",()=>commit(false),"be-primary be-convert-submit");
    if (undo) {
      const rollback=button("최근 효과 변경 되돌리기",()=>commit(true));
      rollback.disabled=!(typeof canUndo==="function" ? canUndo() : canUndo);actions.append(rollback);
    }
    actions.append(button("취소",()=>finish(false)),submit);
    dialog.append(header,fields,tools,list,error,actions);
    let version=0,settled=false,resolve,pending=false,total=0,blocked=0;
    let available=new Map(),selected=new Set();
    const done=new Promise(finish=>{resolve=finish;});
    function update() {
      counts.textContent=total ? "적용된 "+total+"곳"+(pending ? " · 확인 중" : "")+(blocked ? " · 변경 불가 "+blocked+"곳" : "") : "";
      all.disabled=pending || !available.size || selected.size===available.size;
      none.disabled=pending || !selected.size;
      submit.disabled=pending || !to.value || !selected.size;
      submit.textContent="선택한 "+selected.size+"곳 변경";
    }
    function selectAll(checked) {
      selected.clear();
      for (const [item,input] of available) {
        input.checked=checked;
        if (checked) selected.add(item);
      }
      update();
    }
    function render() {
      const ticket=++version, target=to.value,entries=groups.get(from.value) || [];
      total=entries.length;blocked=0;pending=!!(target && total);available=new Map();selected=new Set();
      error.textContent="";list.replaceChildren();list.scrollTop=0;update();
      if (!pending) {
        list.append(el("p",total ? "바꿀 효과를 고르면 변경할 원문 구간을 선택할 수 있어요." : "반영된 효과가 없어요.","be-convert-empty"));
        return;
      }
      let index=0;
      function chunk() {
        if (ticket!==version || settled) return;
        const batch=doc.createDocumentFragment(),start=performance.now();
        do {
          const item=entries[index++],row=el("label",null,"be-convert-row"),input=el("input");
          input.type="checkbox";
          const detail=el("span",null,"be-convert-excerpt");
          const location=[item.title || (item.i+1)+"회"];
          if (Number.isInteger(item.c?.start)) {
            location.push(item.c.start===item.c.end ? item.c.start+1+"문단" : (item.c.start+1)+"–"+(item.c.end+1)+"문단");
          }
          detail.append(el("strong",location.join(" · ")),el("span",item.source || ""));
          try {
            prepare(item,target);
            input.checked=true;available.set(item,input);selected.add(item);
            input.onchange=()=>{if(input.checked) selected.add(item);else selected.delete(item);update();};
          } catch(e) {
            input.disabled=true;blocked++;
            detail.append(el("small",e?.message || "이 구간은 변경할 수 없어요."));
          }
          row.append(input,detail);batch.append(row);
        } while (index<total && performance.now()-start<12);
        list.append(batch);pending=index<total;update();
        if (pending) setTimeout(chunk,0);
      }
      setTimeout(chunk,0);
    }
    function populateTargets() {
      const previous=to.value;
      to.replaceChildren(new Option("바꿀 효과 선택",""));
      for (const target of targets) if (target!==from.value) to.add(new Option(target,target));
      if (previous!==from.value && targets.includes(previous)) to.value=previous;
      to.disabled=!groups.size || to.options.length<2;
      render();
    }
    function finish(changed) {
      if (settled) return;
      settled=true;version++;
      parent?.removeEventListener("close",parentClosed);
      if (dialog.open) dialog.close();
      dialog.remove();
      if (previousFocus?.isConnected) previousFocus.focus({preventScroll:true});
      resolve(changed);
    }
    function parentClosed() {finish(false);}
    function commit(revert) {
      if (settled || (!revert && submit.disabled)) return;
      try {
        if (revert) undo();
        else apply((groups.get(from.value) || []).filter(item=>selected.has(item)),to.value);
        finish(true);
      } catch(e) {error.textContent=e?.message || String(e);}
    }
    from.onchange=populateTargets;to.onchange=render;
    dialog.addEventListener("cancel",e=>{e.preventDefault();finish(false);});
    dialog.addEventListener("close",()=>finish(false));
    parent?.addEventListener("close",parentClosed);
    doc.body.append(dialog);populateTargets();dialog.showModal();
    if (!from.disabled) from.focus();else close.focus();
    return done;
  }
  window.BookieEffectConvertUI={open};
})();
