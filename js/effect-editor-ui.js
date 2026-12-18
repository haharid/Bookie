/* Bookie post-conversion effect editor. The chapter strings remain the source of truth. */
(function () {
  "use strict";
  const legacyTypes = {chat:"카톡", system:"시스템", board:"게시판"};
  const types = {original:"원본 HTML", ...legacyTypes};
  const detectionVersion = 7;
  const sessions = new Map();
  const draftPrefix = "bookie.effects.draft.v1.";
  const widthsKey = "bookie.effects.width.v1.";
  const copy = value => JSON.parse(JSON.stringify(value));
  const selected = c => c.selected !== false;
  const rangeLabel = c => c.start === c.end ? `${c.start + 1}문단` : `${c.start + 1}–${c.end + 1}문단`;
  function sourceTextForRange(rows,span) {
    return rows.slice(span.start,span.end+1).map((row,i) =>
      row.text.slice(i===0 ? span.from : undefined,span.start+i===span.end ? span.to : undefined)
    ).join("\n");
  }
  const sameSpan = (a,b) => a.start === b.start && a.end === b.end &&
    (a.from ?? 0) === (b.from ?? 0) && (a.to ?? Infinity) === (b.to ?? Infinity);
  const same = (a,b) => a.type === b.type && sameSpan(a,b);
  function overlaps(a, b) {
    if (a.sharedFrame && b.sharedFrame && a.start<a.end && b.start<b.end &&
        (a.end===b.start || b.end===a.start)) return false;
    if (a.end < b.start || b.end < a.start) return false;
    if (a.end === b.start && (a.to ?? Infinity) <= (b.from ?? 0)) return false;
    if (b.end === a.start && (b.to ?? Infinity) <= (a.from ?? 0)) return false;
    return true;
  }
  function tag(name, text, cls) {
    const node = document.createElement(name);
    if (text != null) node.textContent = text;
    if (cls) node.className = cls;
    return node;
  }
  function button(text, click, cls) {
    const node = tag("button", text, cls);
    node.type = "button";
    node.addEventListener("click", click);
    return node;
  }
  function optionList(entries, value, change, label) {
    const select = tag("select");
    select.setAttribute("aria-label", label);
    for (const [key, name] of entries) select.add(new Option(name, key));
    select.value = value;
    select.onchange = () => change(select.value);
    return select;
  }
  function formatTools(textarea,onError) {
    const tools=tag("div",null,"be-format-tools");
    tools.setAttribute("role","group"); tools.setAttribute("aria-label","선택한 글자 서식");
    function apply(command,value) {
      try {
        const before=textarea.value;
        const change=window.BookieInlineFormat.apply(before,textarea.selectionStart,textarea.selectionEnd,command,value);
        const after=change.value;
        if (before!==after) {
          let start=0,oldEnd=before.length,newEnd=after.length;
          while (start<oldEnd && start<newEnd && before[start]===after[start]) start++;
          while (oldEnd>start && newEnd>start && before[oldEnd-1]===after[newEnd-1]) {oldEnd--;newEnd--;}
          window.BookieEditCode.replaceRange(textarea,start,oldEnd,after.slice(start,newEnd));
        }
        textarea.focus({preventScroll:true});textarea.setSelectionRange(change.start,change.end);
      } catch(e) {onError(e.message);}
    }
    function tool(name,action,command) {
      const control=button(name,action);
      control.dataset.command=command;
      control.onmousedown=e=>e.preventDefault();
      return control;
    }
    for (const [cmd,name] of [["bold","굵게"],["italic","기울임"],["underline","밑줄"]]) {
      tools.append(tool(name,()=>apply(cmd),cmd));
    }
    const color=tag("input"); color.type="color";color.value="#333333";color.setAttribute("aria-label","글자색 선택");
    color.onchange=()=>apply("color",color.value);
    const colors=tag("div",null,"be-format-color");
    const useColor=tool("글자색",()=>apply("color",color.value),"color");useColor.setAttribute("aria-label","글자색 적용");
    colors.append(color,useColor);
    const options=[["","글자 크기"],...["0.75","0.85","0.9","1","1.1","1.25","1.5","1.75","2"].map(s=>[s+"em",Math.round(Number(s)*100)+"%"]),["custom","직접 입력…"]];
    const custom=tag("span",null,"be-custom-size"), sizeValue=tag("input");
    custom.hidden=true;sizeValue.type="text";sizeValue.placeholder="예: 1.15em";sizeValue.setAttribute("aria-label","직접 입력할 글자 크기");
    const setSize=()=>apply("size",sizeValue.value.trim());
    custom.append(sizeValue,tool("적용",setSize,"size"));sizeValue.onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();setSize();}};
    const sizes=optionList(options,"",value=>{
      custom.hidden=value!=="custom";
      if (value==="custom") sizeValue.focus();
      else if (value) {apply("size",value);sizes.value="";}
    },"글자 크기");
    tools.append(colors,sizes,custom);
    return tools;
  }
  // Example edits belong to their catalog entry, separately from any manuscript draft.
  const templateDrafts=new Map();
  const unappliedPresets=new WeakMap();
  const presetName=entry=>window.BookieTemplateStore?.displayName?.(entry) ?? entry.label;
  const templateKey=entry=>JSON.stringify([entry.group,entry.label]);
  const variantModes=[["manual","수기로 선택"],["default","이 구성의 자동 기본값"],["prefix","원문 표식으로 구분"]];
  function variantRuleFields(rule) {
    const fields=tag("div",null,"be-variant-fields");
    const modeLabel=tag("label","자동 적용 방식"), prefixLabel=tag("label","원문 시작 표식");
    const prefix=tag("input");prefix.type="text";prefix.placeholder="[쇼츠]";prefix.value=rule.prefix;
    prefix.oninput=()=>{rule.prefix=prefix.value;};
    const mode=optionList(variantModes,rule.mode,value=>{
      rule.mode=value;update();
    },"자동 적용 방식");
    const note=tag("p",null,"be-template-help");
    function update() {
      prefixLabel.hidden=rule.mode!=="prefix";
      note.textContent=rule.mode==="default" ? "같은 원문 구성의 기본값을 이 예문으로 바꿔요." :
        rule.mode==="prefix" ? "같은 구성의 원문에서 이 표식으로 시작하는 줄을 찾으면 적용해요." : "";
    }
    modeLabel.append(mode);prefixLabel.append(prefix);fields.append(modeLabel,prefixLabel,note);
    update();return fields;
  }
  function savedVariantRule(entry,store,changed) {
    const box=tag("details",null,"be-variant-settings"), rule={mode:entry.mode,prefix:entry.prefix || ""};
    const summary=tag("summary","자동 적용 설정 · "+(variantModes.find(([key])=>key===rule.mode)?.[1] || ""));
    const form=variantRuleFields(rule), status=tag("p",null,"be-template-status");
    status.setAttribute("role","status");
    const save=button("자동 적용 설정 저장",async()=>{
      save.disabled=true;status.textContent="";
      try {
        await store.setRule(entry,rule);
        changed();
      } catch(e) {
        status.classList.add("be-template-error");status.textContent=e.message;
      } finally {save.disabled=false;}
    });
    box.append(summary,form,save,status);return box;
  }
  function presetExample(entry,onCreated) {
    const catalog=window.BookieEffectCatalog, tools=window.BookieUserTemplate, store=window.BookieTemplateStore;
    const key=templateKey(entry);
    const panel=tag("div"), frame=tag("iframe",null,"be-preset-frame");
    frame.setAttribute("sandbox","");
    frame.title=entry.group+" · "+presetName(entry)+" 예문";
    const source=tag("figure",null,"be-preset-source"), caption=tag("figcaption","예문 HTML");
    const controls=tag("div",null,"be-template-actions");
    const feedback=tag("p",null,"be-template-status");
    feedback.setAttribute("role","status");
    panel.append(frame,source,controls,feedback);
    let previewMarkup;
    function preview(markup) {
      if (markup===previewMarkup) return;
      frame.srcdoc=catalog.exampleDocument(entry,markup);
      previewMarkup=markup;
    }
    function message(text,error=false) {
      feedback.textContent=text;
      feedback.classList.toggle("be-template-error",error);
    }
    function draw(focus=false) {
      const draft=templateDrafts.get(key), saved=store?.get(entry), savedBaseline=store?.baseline?.(entry) ?? null;
      controls.replaceChildren();
      source.replaceChildren(caption);
      panel.querySelector(".be-variant-settings")?.remove();
      message(draft?.message || "",!!draft?.error);
      function startCopy() {
        const previous=templateDrafts.get(key);
        templateDrafts.set(key,{editing:true,base:saved,baseline:previous?.editing ? previous.baseline : savedBaseline,
          value:previous?.editing ? previous.value : saved ?? tools.source(entry,savedBaseline),
          creation:{label:"",mode:"manual",prefix:""},previous});
        draw(true);
      }
      if (!draft?.editing) {
        let markup=catalog.exampleMarkup(entry);
        if (saved!=null && tools) {
          try {markup=tools.example(entry,saved,savedBaseline);}
          catch(e) {message("저장한 서식을 확인해 주세요. "+e.message,true);}
        }
        preview(markup);
        const block=tag("pre");
        block.tabIndex=0;block.setAttribute("role","region");
        block.setAttribute("aria-label",frame.title+" HTML");
        block.append(tag("code",markup,"be-preset-source-code"));
        source.append(block);
        if (tools && store) {
          const edit=button("예문 HTML 수정",()=>{
            templateDrafts.set(key,{editing:true,base:saved,baseline:savedBaseline,value:saved ?? tools.source(entry,savedBaseline)});
            draw(true);
          });
          controls.append(edit);
          if (store.createVariant) controls.append(button("새 구성으로 저장",startCopy));
          if (entry.baseLabel && store.setRule) {
            const current=store.variants(entry.group).find(item=>item.label===entry.label) || entry;
            panel.append(savedVariantRule(current,store,()=>{draw();message("자동 적용 설정을 저장했어요.");}));
          }
          if (focus) edit.focus({preventScroll:true});
        }
        return;
      }
      const provided=tools.source(entry), creation=draft.creation;
      let name, settings;
      if (creation) {
        const label=tag("label","새 구성 이름","be-variant-name");
        name=tag("input");name.type="text";name.placeholder=presetName(entry)+" 변형";name.value=creation.label;
        name.oninput=()=>{creation.label=name.value;};
        label.append(name);settings=variantRuleFields(creation);
        source.append(label,settings);
      }
      const area=tag("textarea",null,"be-template-code");
      area.setAttribute("aria-label",entry.group+" · "+presetName(entry)+" 예문 HTML 수정");
      area.spellcheck=false;area.wrap="soft";area.value=draft.value;
      const help=tag("p","원문이 들어갈 {{…}}와 data-bookie-field를 유지하면서 태그와 클래스를 고치세요.","be-template-help");
      source.append(area,help);
      const save=button(creation ? "새 구성 저장" : "이 구성의 기본 서식으로 저장",commit,"be-primary");
      const cancel=button(creation ? "새 구성 취소" : "예문 수정 취소",()=>{
        if (creation && draft.previous) templateDrafts.set(key,draft.previous); else templateDrafts.delete(key);
        draw(true);
      });
      controls.append(save);
      if (!creation && store.createVariant) controls.append(button("새 구성으로 저장",startCopy));
      controls.append(cancel);
      if (!creation && draft.base!=null) {
        controls.append(button("제공 예문 불러오기",()=>{
          draft.baseline=null;draft.fromProvided=true;
          area.value=provided;
          area.dispatchEvent(new Event("input"));
          area.focus({preventScroll:true});
        }));
      }
      let timer;
      function refreshPreview() {
        clearTimeout(timer);
        if (!source.contains(area)) return false;
        try {
          preview(tools.example(entry,draft.value,draft.baseline));
          area.setAttribute("aria-invalid","false");
          save.disabled=!!draft.pending;
          message(draft.message || "",!!draft.error);
          return true;
        } catch(e) {
          if (previewMarkup==null) preview(catalog.exampleMarkup(entry));
          save.disabled=true;area.setAttribute("aria-invalid","true");
          message(e.message,true);return false;
        }
      }
      area.oninput=()=>{
        draft.value=area.value;draft.message="";draft.error=false;
        clearTimeout(timer);
        // Rebuild the CSS-backed iframe after a burst of typing.
        timer=setTimeout(refreshPreview,120);
        save.disabled=false;
      };
      function commit() {
        if (draft.pending || !refreshPreview() || save.disabled) return;
        const value=draft.fromProvided && draft.value===provided ? null : draft.value;
        if (creation && !creation.label.trim()) {
          message("새 구성 이름을 입력해 주세요.",true);name.focus();return;
        }
        draft.message=creation ? "새 구성을 저장하고 있어요." : "기본 서식을 저장하고 있어요.";draft.error=false;
        draft.pending=(async()=>{
          try {
            if (creation) {
              const created=await store.createVariant(entry,{...creation,source:draft.value,baseline:draft.baseline});
              if (draft.previous) templateDrafts.set(key,draft.previous); else templateDrafts.delete(key);
              onCreated(created);
              return;
            }
            await store.set(entry,value,draft.base,draft.baseline);
            draft.editing=false;
            if (value===null) draft.message="이 구성의 제공 서식을 복원했어요.";
            else if (entry.baseLabel) draft.message="기본 서식을 저장했어요.";
            else draft.message="기본 서식을 저장했어요. 다음 원고의 자동 탐지에 적용돼요.";
          } catch(e) {
            draft.message=e.message || "기본 서식을 저장할 수 없어요. 다시 시도해 주세요.";draft.error=true;
          }
        })().finally(()=>{draft.pending=null;});
        draw();
      }
      refreshPreview();
      if (draft.pending) {
        area.readOnly=true;
        if (creation) {name.disabled=true;for (const input of settings.querySelectorAll("input,select")) input.disabled=true;}
        for (const control of controls.children) control.disabled=true;
        draft.pending.then(()=>{if (panel.isConnected) draw();});
      } else if (focus) {
        (name || area).focus({preventScroll:true});
        if (creation) name.scrollIntoView({block:"nearest"});
      }
    }
    draw();
    return panel;
  }
  function templateBackup(store,refresh) {
    const section=tag("details",null,"be-template-backup");
    section.append(tag("summary","사용자 서식 백업 · 가져오기"));
    section.append(tag("p","이 브라우저에 저장한 서식을 파일로 옮길 수 있어요. 가져오면 파일에 들어 있는 구성의 기본 서식을 교체해요.","be-template-help"));
    const controls=tag("div",null,"be-template-actions"), result=tag("p",null,"be-template-status");
    result.setAttribute("role","status");
    function report(text,error=false) {
      result.textContent=text; result.classList.toggle("be-template-error",error);
    }
    const backup=button("서식 파일로 백업",()=>{
      try {
        const blob=new Blob([store.exportJSON()],{type:"application/json"});
        const url=URL.createObjectURL(blob), link=tag("a");
        link.href=url;link.download="Bookie-사용자-서식.json";link.click();
        setTimeout(()=>URL.revokeObjectURL(url),1000);
        report("서식 백업 파일을 내려받았어요.");
      } catch(e) {report(e.message,true);}
    });
    const input=tag("input");input.type="file";input.accept=".json,application/json";input.hidden=true;
    const restore=button("서식 파일 가져오기",()=>input.click());
    input.onchange=async()=>{
      const file=input.files?.[0];
      if (!file) return;
      restore.disabled=true;
      try {
        const count=await store.importJSON(await file.text());
        refresh();
        report("서식 "+count+"개를 가져왔어요.");
      } catch(e) {report(e.message,true);}
      finally {restore.disabled=false;input.value="";}
    };
    controls.append(backup,restore,input);
    section.append(controls,result);
    return section;
  }
  function presetPicker(draft,field,apply,undo) {
    const catalog=window.BookieEffectCatalog,store=window.BookieTemplateStore;
    const section=tag("section",null,"be-presets");
    const controls=tag("div",null,"be-preset-fields");
    const details=tag("details",null,"be-preset-example");
    details.append(tag("summary","예문 보기"));
    const sample=tag("div");
    details.append(sample);
    const group=optionList([["","효과 선택"],...Object.keys(catalog.groups).map(name=>[name,name])],
      draft.presetGroup ?? draft.preset?.group ?? "",value=>{
        unappliedPresets.delete(draft);
        draft.presetGroup=value;
        populate();
      },"서식 효과");
    const layout=tag("select");
    layout.setAttribute("aria-label","세부 구성");
    const recovery=tag("div",null,"be-template-recovery");
    const recoveryText=tag("p",null,"be-preset-hint"), applyChoice=button("",tryApply);
    recovery.append(recoveryText,applyChoice);
    let shown=null;
    function selectedEntry() {
      return catalog.groups[group.value]?.find(entry=>entry.label===layout.value) ||
        store?.variants?.(group.value).find(entry=>entry.label===layout.value);
    }
    function showSample() {
      if (!details.open) return;
      const entry=selectedEntry();
      if (entry && shown===entry) return;
      shown=entry;
      if (!entry) {sample.replaceChildren(tag("p","세부 구성을 고르면 예문을 볼 수 있어요."));return;}
      sample.replaceChildren(presetExample(entry,created=>{
        // A save may finish after the reader moved to another range or variant.
        // Refresh that picker's choices without changing its open example.
        if (!section.isConnected || shown!==entry) {
          document.querySelector(".be-dialog .be-presets")?.dispatchEvent(new Event("bookie-variants-changed"));
          return;
        }
        unappliedPresets.set(draft,{group:created.group,label:created.label,created:true});
        populate();
      }));
    }
    function populate() {
      const entries=catalog.groups[group.value] || [];
      layout.replaceChildren(new Option("세부 구성 선택",""));
      for (const entry of entries) layout.add(new Option(presetName(entry),entry.label));
      const variants=store?.variants?.(group.value) || [];
      if (variants.length) {
        const own=tag("optgroup");own.label="내 구성";
        for (const entry of variants) own.append(new Option(presetName(entry),entry.label));
        layout.append(own);
      }
      layout.disabled=!entries.length;
      const current=unappliedPresets.get(draft) ?? draft.preset;
      layout.value=group.value===current?.group ? current.label : "";
      syncSettings();
      recovery.hidden=!unappliedPresets.has(draft);
      recoveryText.textContent=current?.created ? "새 구성 ‘"+current.label+"’을 저장했어요." :
        "현재 원고에 대입하지 못했어요. 예문 HTML을 확인한 뒤 다시 적용할 수 있어요.";
      applyChoice.textContent=current?.created ? "이 구성으로 원고에 적용" : "이 구성으로 원고에 다시 적용";
      showSample();
    }
    function tryApply() {
      const entry=selectedEntry();
      if (entry && !apply(entry,details.open)) {
        // Keep the failed choice available for template repair. The manuscript
        // continues using its previous preset until the user applies this one.
        unappliedPresets.set(draft,entry);
        details.open=true;draft.presetExpanded=true;populate();
      }
    }
    layout.onchange=()=>{
      unappliedPresets.delete(draft);recovery.hidden=true;
      const entry=selectedEntry();
      if (entry && (draft.preset?.group!==entry.group || draft.preset?.label!==entry.label)) tryApply();
      else showSample();
    };
    details.open=!!draft.presetExpanded;
    details.ontoggle=()=>{
      if (!details.isConnected) return;
      draft.presetExpanded=details.open;
      showSample();
    };
    if (store?.error) {
      const error=tag("p","저장한 사용자 서식을 읽을 수 없어요. "+store.error.message,"be-template-status be-template-error");
      error.setAttribute("role","status");sample.before(error);
    }
    if (store?.exportJSON && store.importJSON) details.append(templateBackup(store,()=>{
      shown=null;populate();
    }));
    const settings=tag("details",null,"be-template-backup be-preset-settings"), name=tag("input"), scope=tag("select");
    settings.append(tag("summary","세부 구성 설정"));
    name.type="text";name.setAttribute("aria-label","세부 구성 이름");
    scope.setAttribute("aria-label","자동 기본 적용 범위");
    const feedback=tag("p",null,"be-template-status"), currentDefault=tag("p",null,"be-template-help");
    feedback.setAttribute("role","status");
    async function saveSetting(operation,message) {
      try {
        await operation();
        if (!section.isConnected) return;
        shown=null;populate();feedback.textContent=message;
      } catch(e) {feedback.textContent=e.message;}
    }
    const rename=button("이름 저장",()=>{const entry=selectedEntry();if(entry) saveSetting(()=>store.rename(entry,name.value),"구성 이름을 저장했어요.");});
    const makeDefault=button("자동 탐지 기본으로",()=>{const entry=selectedEntry();if(entry) saveSetting(()=>store.setAutoDefault(group.value,scope.value,entry),"자동 탐지 기본 서식을 저장했어요.");});
    const resetDefault=button("기본 지정 해제",()=>saveSetting(()=>store.setAutoDefault(group.value,scope.value,null),"기본 지정을 해제했어요."));
    function showDefault() {
      const chosen=store?.autoDefault?.(group.value,scope.value);
      const inherited=scope.value!=="all" && store?.autoDefault?.(group.value);
      currentDefault.textContent="자동 탐지 기본 · "+(chosen ? presetName(chosen) : inherited ? presetName(inherited)+" (전체 설정)" : "북키 기본");
      resetDefault.disabled=!chosen;
    }
    function syncSettings() {
      const entry=selectedEntry();
      settings.hidden=!entry || !store?.rename;
      name.value=entry ? presetName(entry) : "";
      const prev=scope.value;
      scope.replaceChildren(new Option("이 효과 전체","all"));
      if (group.value==="문자") scope.append(new Option("상대 문자","in"),new Option("내 문자","out"));
      if ([...scope.options].some(o=>o.value===prev)) scope.value=prev;
      showDefault();feedback.textContent="";
    }
    scope.onchange=showDefault;
    const namesBar=tag("div",null,"be-template-actions"), defaultsBar=tag("div",null,"be-template-actions");
    namesBar.append(name,rename);defaultsBar.append(scope,makeDefault,resetDefault);
    settings.append(namesBar,currentDefault,defaultsBar,feedback);
    section.addEventListener("bookie-variants-changed",populate);
    // Another tab can add a variant while this editor is open.
    layout.addEventListener("focus",()=>{
      const names=store?.variants?.(group.value).map(entry=>entry.label) || [];
      const visible=Array.from(layout.querySelectorAll("optgroup option"),option=>option.value);
      if (names.length!==visible.length || names.some((name,i)=>name!==visible[i]) || [...layout.options].some(o=>o.value && o.text!==presetName({group:group.value,label:o.value}))) populate();
    });
    populate();
    controls.append(field("서식 효과",group),field("세부 구성",layout));
    section.append(controls,settings,recovery,details);
    if (draft.preset?.manual) section.append(tag("p","코드 위쪽에 서식이 있고 아래쪽에 원문이 있어요. 원문을 원하는 칸으로 옮겨 주세요.","be-preset-hint"));
    if (draft.presetUndo?.length) section.append(button("서식 선택 되돌리기",undo,"be-preset-undo"));
    return section;
  }
  function codeEditor(textarea) {
    const wrap = tag("div",null,"be-code-editor");
    const surface = tag("div",null,"be-code-surface"), gutter = tag("div",null,"be-code-gutter");
    gutter.setAttribute("aria-hidden","true"); textarea.wrap = "soft";
    const colors = tag("pre",null,"be-code-colors");
    colors.setAttribute("aria-hidden","true");
    const syncScroll = () => {
      colors.scrollTop = textarea.scrollTop;
      gutter.scrollTop = textarea.scrollTop;
    };
    function measure() {
      if (!textarea.clientWidth) return;
      colors.style.width = (textarea.clientWidth + 2) + "px";
      const heights = Array.from(colors.children,line=>line.getBoundingClientRect().height);
      heights.forEach((height,i)=>{gutter.children[i].style.height = height+"px";});
      syncScroll();
    }
    function highlight() {
      const out = document.createDocumentFragment();
      let line = tag("span",null,"be-code-line");
      out.append(line);
      function append(part,kind) {
        const segments=part.split("\n");
        segments.forEach((segment,i)=>{
          if (i) { line=tag("span",null,"be-code-line"); out.append(line); }
          if (segment) line.append(kind ? tag("span",segment,"be-code-"+kind) : document.createTextNode(segment));
        });
      }
      const tokens = /<!--[\s\S]*?(?:-->|$)|<\/?[\w:.-]+|\/?\s*>|"(?:[^"]*)"|'(?:[^']*)'|[\w:.-]+(?=\s*=)/g;
      const value = textarea.value;
      const n = value.split("\n").length;
      if (gutter.childElementCount !== n) {
        const numbers = document.createDocumentFragment();
        for(let line=1;line<=n;line++) {
          const label = tag("span",String(line)); label.dataset.line = line;numbers.append(label);
        }
        gutter.replaceChildren(numbers);
      }
      wrap.style.setProperty("--be-gutter",Math.max(3,String(n).length+1.5)+"ch");
      if (textarea.dataset.errorLine) gutter.querySelector('[data-line="'+textarea.dataset.errorLine+'"]')?.classList.add("be-line-error");
      let index = 0, inside = false;
      for (const m of value.matchAll(tokens)) {
        append(value.slice(index,m.index)); const part = m[0];
        let kind;
        if (part.startsWith("<!--")) kind = "comment";
        else if (part.startsWith("<")) {inside = true;kind = "tag";}
        else if (inside && part.trimEnd().endsWith(">") && !/^["']/.test(part)) {inside = false;kind = "tag";}
        else if (inside) kind = /^["']/.test(part) ? "value" : "attr";
        append(part,kind);
        index = m.index + part.length;
      }
      append(value.slice(index)); colors.replaceChildren(out); measure();
    }
    surface.append(colors,textarea); wrap.append(gutter,surface); highlight();
    textarea.addEventListener("input",highlight); textarea.addEventListener("scroll",syncScroll);
    // Keep line wrapping in step as the edit pane or the textarea changes size.
    if (typeof ResizeObserver !== "undefined") {
      const sizing = new ResizeObserver(() => {
        if (wrap.isConnected) measure(); else sizing.disconnect();
      });
      sizing.observe(textarea);
    }
    return wrap;
  }
  function readStorage(key,reviver) {
    try { return JSON.parse(localStorage.getItem(key),reviver); } catch { return null; }
  }
  function validSpan(rows, c) {
    return Object.hasOwn(types, c.type) && Number.isInteger(c.start) && Number.isInteger(c.end) &&
      c.start >= 0 && c.end >= c.start && c.end < rows.length &&
      (c.from == null || (Number.isInteger(c.from) && c.from >= 0 && c.from <= rows[c.start].text.length)) &&
      (c.to == null || (Number.isInteger(c.to) && c.to >= 0 && c.to <= rows[c.end].text.length)) &&
      (c.start !== c.end || (c.from ?? 0) < (c.to ?? rows[c.end].text.length));
  }
  function attachSplitter(splitter, body, mode) {
    const key = widthsKey + mode;
    const defaultRatio = mode === "edit" ? 38 : 27;
    let ratio = Number(readStorage(key)) || defaultRatio;
    const apply = value => {
      ratio = Math.max(20, Math.min(75, value));
      body.style.setProperty("--be-split", ratio + "%");
      splitter.setAttribute("aria-valuenow", Math.round(ratio));
    };
    const persist = () => { try { localStorage.setItem(key, JSON.stringify(ratio)); } catch {} };
    apply(ratio);
    splitter.tabIndex = 0;
    splitter.setAttribute("role", "separator");
    const stacked = () => window.matchMedia("(max-width:640px)").matches;
    splitter.setAttribute("aria-label", "패널 크기 조절");
    splitter.setAttribute("aria-orientation", stacked() ? "horizontal" : "vertical");
    splitter.setAttribute("aria-valuemin", "20");
    splitter.setAttribute("aria-valuemax", "75");
    splitter.title = "드래그 또는 방향키로 조절 · 두 번 눌러 기본 너비 복원";
    splitter.ondblclick = () => {apply(defaultRatio); persist();};
    splitter.onpointerdown = e => {
      if (e.button !== 0) return;
      splitter.setPointerCapture(e.pointerId);
      body.classList.add("be-drag");
      e.preventDefault();
    };
    splitter.onpointermove = e => {
      if (!splitter.hasPointerCapture(e.pointerId)) return;
      const box = body.getBoundingClientRect();
      apply(stacked() ? (e.clientY - box.top) / box.height * 100 : (e.clientX - box.left) / box.width * 100);
    };
    splitter.onlostpointercapture = () => { body.classList.remove("be-drag"); persist(); };
    splitter.onkeydown = e => {
      if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].includes(e.key)) return;
      e.preventDefault();
      apply(e.key === "Home" ? 20 : e.key === "End" ? 75 : ratio + (["ArrowLeft","ArrowUp"].includes(e.key) ? -2 : 2));
      persist();
    };
  }
  function resolvePreviewResource(value,resources,chapterPath) {
    const raw = String(value ?? "").split(/[?#]/)[0];
    if (!raw || /^(?:[a-z]+:|\/\/)/i.test(raw)) return null;
    let path;
    try { path = decodeURIComponent(new URL(raw, "https://book.invalid/" + (chapterPath || "Text/chapter.xhtml")).pathname.slice(1)); } catch { return null; }
    for (const key of [path, raw, raw.replace(/^(?:\.\.\/)+/, ""), path.replace(/^OEBPS\//i, ""), "OEBPS/" + path]) {
      if (Object.hasOwn(resources, key) && /^(?:blob:|data:)/i.test(resources[key])) return resources[key];
    }
    return null;
  }
  function previewStyles(css,resources,chapterPath) {
    return css.replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/gi,(all,q,path)=>{
      const found=resolvePreviewResource(path.trim(),resources,chapterPath);
      return found ? 'url("'+found+'")' : all;
    }).replace(/<\/style/gi,"<\\/style");
  }
  // Parse chapter content as an inert document and allow only embedded book resources in the preview.
  function frameHtml(xhtml, css, resources, active, chapter) {
    const parser=new DOMParser(), source=parser.parseFromString(xhtml,"application/xhtml+xml");
    // EPUB can serialize an empty span or div as a self-closing XML tag.
    // Import its DOM before serializing as HTML for the iframe.
    const doc=document.implementation.createHTMLDocument("");
    if (source.documentElement.localName==="html" && source.documentElement.namespaceURI==="http://www.w3.org/1999/xhtml") {
      doc.replaceChild(doc.importNode(source.documentElement,true),doc.documentElement);
    } else {
      const html=parser.parseFromString(xhtml,"text/html");
      doc.replaceChild(doc.importNode(html.documentElement,true),doc.documentElement);
    }
    if (!doc.head) doc.documentElement.prepend(doc.createElement("head"));
    for (const el of doc.querySelectorAll("script,iframe,object,embed,form,base,link,meta[http-equiv],audio,video")) el.remove();
    doc.querySelectorAll("img,image").forEach(el => {
      for (const attr of ["src", "href", "xlink:href"]) {
        if (!el.hasAttribute(attr)) continue;
        const original = el.getAttribute(attr);
        const src = resolvePreviewResource(original,resources,chapter.path) || (/^data:image\//i.test(original) ? original : null);
        if (src) el.setAttribute(attr, src); else el.removeAttribute(attr);
      }
      el.removeAttribute("srcset");
    });
    const meta = doc.createElement("meta");
    meta.httpEquiv = "Content-Security-Policy";
    meta.content = "default-src 'none'; style-src 'unsafe-inline'; font-src data: blob:; img-src data: blob:; form-action 'none'; base-uri 'none'";
    doc.head.prepend(meta);
    const style = doc.createElement("style");
    style.textContent = previewStyles(css,resources,chapter.path);
    const viewStyle=doc.createElement("style");
    viewStyle.textContent = "html{background:white;color:#202020}body{max-width:48em;margin:1rem auto;padding:1rem;overflow-wrap:anywhere}" +
      "[data-be-active]{outline:1px solid #91b18b;outline-offset:4px}"+
      "[data-be-active='review']{outline:1px dashed #bd944e} [data-effect-row]{cursor:text}";
    doc.head.append(style,viewStyle);
    if (active) {
      const index = (el,attr) => el.hasAttribute(attr) ? Number(el.getAttribute(attr)) : null;
      let focus = Array.from(doc.querySelectorAll("[data-effect-start]")).filter(el =>
        index(el,"data-effect-start") === active.start && index(el,"data-effect-end") === active.end &&
        (index(el,"data-effect-from") ?? 0) === (active.from ?? 0) && index(el,"data-effect-to") === (active.to ?? null));
      if (!focus.length) {
        const rawRow = n => Array.from(doc.querySelectorAll('[data-effect-row="'+n+'"]')).find(el=>!el.closest("[data-effect-start]"));
        const first = rawRow(active.start), last = rawRow(active.end);
        if (first) focus = [first];
        if (first && last && first !== last && first.parentNode === last.parentNode && active.type === "original") {
          for (let node = first.nextElementSibling; node; node = node.nextElementSibling) {
            focus.push(node);
            if (node === last) break;
          }
        } else if (first && last && first !== last && first.parentNode === last.parentNode) {
          const range = doc.createRange();
          range.setStartBefore(first); range.setEndAfter(last);
          const shell = doc.createElement("div"); range.surroundContents(shell); focus = [shell];
        }
      }
      if (!focus.length) {
        const row=doc.querySelector('[data-effect-row="'+active.start+'"]:not([data-effect-start])');
        const enclosing=Array.from(doc.querySelectorAll('[data-effect-start]')).filter(el=>
          index(el,"data-effect-start")<=active.start && active.start<=index(el,"data-effect-end"));
        const owner=row || enclosing.at(-1);
        if (owner) focus=[owner];
      }
      for (const el of focus) el.dataset.beActive = !selected(active) && !active.reviewed && !active.manual ? "review" : "selected";
    }
    return "<!doctype html>" + doc.documentElement.outerHTML;
  }

  function characterRange(el,offset) {
    const doc=el.ownerDocument, walker=doc.createTreeWalker(el,NodeFilter.SHOW_TEXT);
    let node;
    while ((node=walker.nextNode())) {
      if (offset<node.length) {
        const range=doc.createRange();
        range.setStart(node,offset); range.setEnd(node,offset+1);
        return range;
      }
      offset-=node.length;
    }
    return el;
  }

  // A formatted block can wrap many rows or merge them into one element. Use
  // source offsets when the text survives, then the hit text in its owning block.
  function previewTarget(doc,items,spot) {
    if (!spot) return null;
    const {span}=spot;
    const rows=Array.from(doc.querySelectorAll("[data-effect-row]")).filter(el=>
      Number(el.dataset.effectRow)>=span.start && Number(el.dataset.effectRow)<=span.end && !el.querySelector("[data-effect-row]"));
    if (span.from!=null) {
      const source=items[span.start]?.text || "";
      let cursor=0;
      for (const row of rows) {
        if (Number(row.dataset.effectRow)!==span.start) continue;
        const value=row.textContent;
        const base=source.indexOf(value,cursor);
        if (base<0 || !value.length) continue;
        cursor=base+value.length;
        if (base<=span.from && span.from<cursor) return characterRange(row,span.from-base);
      }
    }
    const owners=Array.from(doc.querySelectorAll("[data-effect-start]")).filter(el=>
      Number(el.dataset.effectStart)<=span.start && span.end<=Number(el.dataset.effectEnd));
    const nearest=owners.sort((a,b)=>
      (a.dataset.effectEnd-a.dataset.effectStart)-(b.dataset.effectEnd-b.dataset.effectStart))[0];
    const needle=spot.text?.split("\n")[0].slice(0,100);
    if (needle) {
      const candidates=rows.length ? rows : nearest ? [nearest] : [];
      let skip=spot.occurrence || 0;
      for (const el of candidates) {
        const value=el.textContent;
        for (let pos=value.indexOf(needle);pos>=0;pos=value.indexOf(needle,pos+needle.length)) {
          if (skip--===0) return characterRange(el,pos);
        }
      }
    }
    return rows[0] || nearest || null;
  }

  function readingPosition(doc,items) {
    const view=doc.defaultView, y=view.innerHeight/2, x=view.innerWidth/2;
    const caret=doc.caretRangeFromPoint?.(x,y);
    const leaf=caret?.startContainer;
    const el=(leaf?.parentElement?.closest("[data-effect-row]")) || doc.elementFromPoint(x,y)?.closest("[data-effect-row]");
    if (!el) return null;
    const start=Number(el.dataset.effectRow), span={start,end:start};
    let offset=0;
    if (caret && el.contains(leaf)) {
      const prefix=doc.createRange(); prefix.selectNodeContents(el); prefix.setEnd(leaf,caret.startOffset);
      offset=Math.max(0,Math.min(prefix.toString().length,el.textContent.length-1));
    }
    const value=el.textContent, source=items[start]?.text || "";
    const base=source.indexOf(value);
    if (base>=0 && source.indexOf(value,base+1)<0) span.from=base+offset;
    const anchor=characterRange(el,offset);
    return {span,text:value.slice(offset,offset+30),y:anchor.getBoundingClientRect().top};
  }

  async function open({chapters, css = "", key, save, resources = {}}) {
    if (window.BookieTemplateStore) await window.BookieTemplateStore.ready;
    if (document.querySelector(".be-dialog[open]")) return false;
    const engine = window.BookieEffects;
    const dialog = tag("dialog", null, "be-dialog");
    const previouslyFocused = document.activeElement;
    const storageKey = draftPrefix + key;
    const restoreCode=(field,value)=>(field==="html" || field==="customHtml") && typeof value==="string" ?
      engine.cleanNamespaces(value) : value;
    const saved = sessions.has(key) ? JSON.parse(JSON.stringify(sessions.get(key)),restoreCode) : readStorage(storageKey,restoreCode);
    const automaticTypes=engine.autoLabels?.() || legacyTypes;
    const autoKey=c=>engine.autoKey?.(c) || c.autoGroup || c.type;
    const keysByGroup=new Map(Object.entries(automaticTypes).map(([key,name])=>[name,key]));
    let appliedOnly=false;
    const nameFor=c=>c.preset?.group && c.preset.label ? c.preset.group+" · "+presetName(c.preset) : types[c.type];
    let records, chapter = 0, mode = "list", filter = "", search = "", editing = null, original = null,
      active = null, activeChapter = null, showAfter = true, undo = null, batchUndo = null, rangeUndo = null,
      enabled = Object.fromEntries(Object.keys(automaticTypes).map(type=>[type,true])), saving = false, done, matches = null;
    const rowsCache = new Map();
    const rows = i => {
      if (!rowsCache.has(i)) rowsCache.set(i, engine.rows(chapters[i].xhtml));
      return rowsCache.get(i);
    };
    let scanTemplates=window.BookieTemplateStore?.snapshot();
    const detectChapter=(i,templates=scanTemplates)=>(engine.detectAll || engine.detect)(rows(i),chapters[i].raw,enabled,templates);
    let pendingDetection=new Set(), backgroundTimer, refreshCandidates, lastSearchInput=0;
    let wordRules=[], convertUndo=null;
    const styleWords=xhtml=>wordRules.length ? window.BookieWordFormat.apply(xhtml,wordRules).xhtml : xhtml;
    let examples=[];
    const matchVersion=9, listPositions=new Map(), comparisonPositions=new WeakMap(), outdatedMatches=new WeakMap();
    let panelView=null;
    function rememberPanel(leaving=true) {
      if (!panelView || !panelView.panel.isConnected) return;
      const {panel,state}=panelView, top=panel.getBoundingClientRect().top;
      const cards=Array.from(panel.querySelectorAll("[data-be-card]"));
      const anchor=cards.find(card=>card.getBoundingClientRect().bottom>top);
      state.scroll=panel.scrollTop;state.shown=cards.length;
      state.anchor=anchor?.dataset.beCard;state.offset=anchor ? anchor.getBoundingClientRect().top-top : 0;
      const focus=document.activeElement?.closest("[data-be-card]");
      if (focus && panel.contains(focus)) {
        state.focus=focus.dataset.beCard;
        state.control=[...focus.querySelectorAll("button,input")].indexOf(document.activeElement);
      }
      if (leaving) panelView=null;
    }
    function restorePanel(panel,state) {
      panelView={panel,state};
      const cards=Array.from(panel.querySelectorAll("[data-be-card]"));
      if (state.scroll) {
        panel.scrollTop=state.scroll;
        const anchor=cards.find(card=>card.dataset.beCard===state.anchor);
        if (anchor) panel.scrollTop+=anchor.getBoundingClientRect().top-panel.getBoundingClientRect().top-state.offset;
      }
      if (document.activeElement===document.body || document.activeElement===dialog) {
        const card=cards.find(el=>el.dataset.beCard===state.focus);
        card?.querySelectorAll("button,input")[state.control]?.focus({preventScroll:true});
      }
    }
    const cardKey=(i,c)=>[i,c.type,c.start,c.end,c.from ?? 0,c.to ?? ""].join("/");
    let parked = [], validPreview = null, displayIssue = null;
    let editBaseline = null, rangeInputs = null;
    function editableCandidate(candidate) {
      const draft=copy(candidate), stored=candidate.html ?? candidate.customHtml;
      if (stored!=null) draft.html=window.BookieEditCode.format(stored);
      return draft;
    }
    function editState(draft,generatedHtml) {
      const {presetGroup,presetExpanded,stopAtEffect,include,replaceGame,...values}=draft;
      if (values.html==null || values.html===generatedHtml) delete values.html;
      if (!values.presetUndo?.length) delete values.presetUndo;
      // Undo can rebuild an identical record in a different field order.
      return JSON.stringify({...values,include:include!==false,replaceGame:!!replaceGame},(key,value)=>
        value && typeof value==="object" && !Array.isArray(value) ?
          Object.fromEntries(Object.keys(value).sort().map(name=>[name,value[name]])) : value);
    }
    function draftBaseline(draft,displayedHtml) {
      return {state:editState(draft),generatedHtml:draft.html==null ? displayedHtml : undefined};
    }
    function savedBaseline(state,candidate) {
      // Older temporary saves have no baseline. Only an existing record gives
      // us enough information to identify a previously untouched draft.
      if (Object.hasOwn(state,"editBaseline")) return state.editBaseline;
      return candidate ? draftBaseline(editableCandidate(candidate)) : null;
    }
    function pendingDraft(draft,baseline,inputs,hits) {
      return !!draft && (!!inputs || !!hits?.length || !baseline || editState(draft,baseline.generatedHtml)!==baseline.state);
    }
    function hasPendingDraft() {
      return pendingDraft(editing,editBaseline,rangeInputs,matches) ||
        parked.some(d=>pendingDraft(d.editing,savedBaseline(d,d.original),d.rangeInputs,d.matches));
    }
    function updateSaveButton() {
      if (countButton) countButton.disabled=hasPendingDraft();
    }
    let searchFocus = null, resumePosition = null;
    let scanGeneration = 0;
    async function scanChapters(read) {
      const token = ++scanGeneration;
      let started = performance.now();
      for (let i=0;i<chapters.length;i++) {
        if (i && chapters.length>8 && performance.now()-started>18) {
          await new Promise(resolve=>setTimeout(resolve,0));
          if (token !== scanGeneration || !dialog.isConnected) return false;
          started=performance.now();
        }
        read(i);
      }
      return token === scanGeneration;
    }
    const snapshot = () => {
      rememberPanel(false);
      return {version:1,examples,matchVersion:outdatedMatches.has(matches)?(outdatedMatches.get(matches) ?? 0):matchVersion,detectionVersion,pendingDetection:[...pendingDetection],wordRules,convertUndo,records,chapter,editing,editBaseline,rangeInputs,original,showAfter,undo,batchUndo,rangeUndo,enabled,mode,active,activeChapter,matches,parked,searchFocus,
        filter,reviewOnly,appliedOnly,listPositions:[...listPositions],comparisonPosition:matches && comparisonPositions.get(matches)};
    };
    function parkEditor() {
      if (!editing) return;
      rememberPanel(false);
      parked.push({chapter,editing:copy(editing),editBaseline,rangeInputs,original:original==null ? null : copy(records[chapter][original]),matches:matches && copy(matches),
        matchVersion:outdatedMatches.has(matches)?(outdatedMatches.get(matches) ?? 0):matchVersion,comparisonPosition:matches && comparisonPositions.get(matches),showAfter,searchFocus});
    }
    function restoreEditor() {
      const old = parked.pop();
      if (!old) return;
      chapter=old.chapter;editing=old.editing;matches=old.matches;showAfter=old.showAfter;mode="edit";active=editing;activeChapter=chapter;
      editBaseline=savedBaseline(old,old.original);rangeInputs=old.rangeInputs ?? null;
      if (matches && old.comparisonPosition) comparisonPositions.set(matches,old.comparisonPosition);
      if (matches && old.matchVersion!==matchVersion) outdatedMatches.set(matches,old.matchVersion);
      const index = old.original ? records[chapter].findIndex(c=>same(c,old.original)) : -1;
      original = index < 0 ? null : index;
      searchFocus=old.searchFocus || null;
      validPreview = null;
    }
    let reviewOnly = false;
    const applied = c => selected(c) && (c.manual || enabled[autoKey(c)] !== false);
    function conflicts(i,a,b) {
      if (!overlaps(a,b)) return false;
      return !(a.manual && engine.canOverlay(rows(i),a,b) || b.manual && engine.canOverlay(rows(i),b,a));
    }
    function withDraft(i,current,candidate=editing,prior=records[i][original]) {
      const draft={...candidate,selected:true,manual:true};
      return [...current.filter(c=>c!==prior && !conflicts(i,c,draft)),draft];
    }
    // Keep rendering the rest of the chapter while individual manual snippets
    // are unfinished. The records themselves always retain the user's input.
    function workingPreview(i,candidates) {
      let usable=candidates;
      const issues=[];
      for (;;) {
        try { return {xhtml:engine.preview(chapters[i].xhtml,usable),usable,issues}; }
        catch (error) {
          const candidate=usable.find(c=>error.candidate && (c===error.candidate || same(c,error.candidate)));
          if (!candidate || (candidate.html ?? candidate.customHtml)==null) throw error;
          issues.push({candidate,error});
          usable=usable.filter(c=>c!==candidate);
        }
      }
    }
    const needsReview = c => !selected(c) && !c.manual && !c.reviewed && enabled[autoKey(c)] !== false;
    const visibleCandidate = (c,stats) => appliedOnly ? !!stats.byKind.get(filter)?.has(c) :
      (!filter || autoKey(c)===filter || keysByGroup.get(c.preset?.group)===filter) && (!reviewOnly || needsReview(c));
    function mergeDetection(i,found) {
      const old=records[i], current=i===chapter && editing && original!=null ? old[original] : null;
      const openDrafts=parked.filter(d=>d.chapter===i && d.original);
      const keep=old.filter(c=>c.manual || c.reviewed || enabled[autoKey(c)]===false || c===current || openDrafts.some(d=>same(d.original,c)));
      for (const c of found) {
        if (enabled[autoKey(c)]===false || keep.some(other=>same(other,c) || other.conversionId && sameSpan(other,c))) continue;
        if (keep.some(other=>
          !selected(other) && (other.manual || other.reviewed) ? overlaps(other,c) :
            (applied(other) || other.manual || other.reviewed) && conflicts(i,other,c))) c.selected=false;
        keep.push({...c,preserveText:true,selected:selected(c)});
      }
      records[i]=keep;
      if (current) original=keep.indexOf(current);
      if (i===activeChapter && active) active=keep.find(c=>same(c,active)) || null;
    }
    function ensureDetected(i) {
      if (!pendingDetection.has(i)) return;
      mergeDetection(i,detectChapter(i));
      pendingDetection.delete(i);
      if (!pendingDetection.size && countButton?.isConnected) refreshCount();
    }
    function restoreDetection(state) {
      if ([5,6,detectionVersion].includes(state?.detectionVersion)) {
        pendingDetection=new Set((state.pendingDetection || []).filter(i=>Number.isInteger(i) && i>=0 && i<chapters.length));
        if (state.detectionVersion<detectionVersion && !(state.undo && records.every(group=>group.every(c=>c.manual)))) {
          records.forEach((group,i)=>{
            const missed=state.detectionVersion===5 && group.some(c=>c.autoGroup==="전화·통화" && c.start===c.end && !c.manual && !c.reviewed &&
              enabled[autoKey(c)]!==false && rows(i)[c.start].text.includes("부재중"));
            const room=state.detectionVersion===5 && enabled.chat!==false && (chapters[i].raw==null || chapters[i].raw.includes("‹")) &&
              rows(i).some(r=>!r.protected && window.BookieAutoSocial?.isKakaoRoomHeader?.(r.text));
            const video=group.some(c=>autoKey(c)==="board" && !c.manual && !c.reviewed &&
              rows(i).slice(c.start,c.end+1).some(r=>window.BookieAutoSocial?.datedVideoViews?.(r.text)));
            if (missed || room || video) pendingDetection.add(i);
          });
        }
        return;
      }
      // Older versions could save custom markup without a separate manual flag.
      if (state) for (const group of records) for (const c of group) {
        if (!c.autoGroup && (c.html!=null || c.customHtml!=null || c.roleOverrides)) c.manual=true;
      }
      // Older drafts stored the reset's undo snapshot but had no scan marker.
      const reset=state?.undo && !state.records.some(group=>group.some(c=>!c.manual));
      pendingDetection=new Set(reset ? [] : chapters.map((_,i)=>i));
    }
    function scheduleDetection() {
      clearTimeout(backgroundTimer);
      if (!pendingDetection.size || !dialog.isConnected) return;
      backgroundTimer=setTimeout(()=>{
        if (!dialog.isConnected || !pendingDetection.size || saving) return;
        if (performance.now()-lastSearchInput<100) { scheduleDetection(); return; }
        const started=performance.now();
        try {
          for (const i of pendingDetection) {
            ensureDetected(i);
            if (performance.now()-started>=16) break;
          }
          refreshCount();
          if (!pendingDetection.size && !editing && !search.trim()) refreshCandidates?.();
          scheduleDetection();
        } catch (error) { statusText("자동 탐지 중 확인이 필요해요. "+error.message,true); }
      },24);
    }
    function remember(persist = false) {
      if (!records) return;
      const draft = snapshot();
      sessions.set(key, copy(draft));
      if (persist) localStorage.setItem(storageKey, JSON.stringify(draft));
    }
    function finish(value) {
      clearTimeout(backgroundTimer);
      if (!value) remember();
      dialog.close(); dialog.remove(); previouslyFocused?.focus?.(); done(value);
    }
    function close() { if (!saving) finish(false); }
    function searchShortcut(e) {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === "f") {
        const input=dialog.querySelector(".be-search-input");
        if(input){e.preventDefault();input.focus();input.select();}
      }
    }
    dialog.addEventListener("keydown",searchShortcut);
    dialog.oncancel = e => {
      e.preventDefault(); const popup=dialog.querySelector(".be-edit-search-results:not([hidden])");
      if (popup) {popup.hidden=true; return;} close();
    };
    dialog.setAttribute("aria-label", "EPUB 효과 편집기");
    document.body.append(dialog);
    let side, frame, status, foot, toolbar, body, beforeButton, afterButton, countButton, reviewCount, scanCount, autoSummary;
    function brandHeader(title) {
      const heading = tag("header",null,"be-header"), brand = tag("span",null,"be-brand");
      const paw = tag("img"); paw.src = "assets/logo/paw.png"; paw.alt = "";
      brand.append(paw,tag("strong","Bookie"));
      const exit = button("×",close,"be-close"); exit.setAttribute("aria-label","닫기"); exit.title = "닫기";
      heading.append(brand,tag("h2",title),exit); return heading;
    }
    const statusText = (text, error = false) => {
      if (!status) return;
      status.textContent = text;
      status.classList.toggle("be-error", error);
    };
    async function exportBook(direct) {
      if (saving) return;
      if (!direct && hasPendingDraft()) {
        statusText(!editing ? "이전 수정으로 돌아가 초안을 반영하거나 취소한 뒤 저장해 주세요." : "수정 내용을 확인하거나 취소한 뒤 저장해 주세요.",true);
        return;
      }
      saving = true; dialog.setAttribute("aria-busy","true"); dialog.inert = true;
      try {
        if (!direct && pendingDetection.size) {
          let started=performance.now();
          for (const i of pendingDetection) {
            ensureDetected(i);
            if (performance.now()-started>20) {
              refreshCount();
              await new Promise(resolve=>setTimeout(resolve,0)); started=performance.now();
            }
          }
          refreshCount();
        }
        const output = chapters.map((item,i)=>{
          if (direct) return engine.cleanNamespaces(item.xhtml,false);
          try {
            const appliedHere=records[i].filter(applied);
            return styleWords(engine.renderFinal(item.xhtml,appliedHere));
          }
          catch (error) {
            const candidate=records[i].find(c=>applied(c) && error.candidate && same(c,error.candidate));
            if (candidate) {
              chapter=i; dialog.inert=false;
              startEdit(candidate);
              displayIssue?.(error);
              const textarea=side.querySelector(".be-html"),pos=window.BookieEditCode.issue(textarea.value,error);
              if (pos) window.BookieEditCode.goto(textarea,pos);
              else textarea.focus();
            }
            throw Error((item.title || (i+1)+"회")+(candidate ? " · "+rangeLabel(candidate) : "")+" · "+error.message);
          }
        });
        await save(output);
        if (direct && records) {
          try { remember(true); }
          catch {
            statusText("효과 없이 EPUB을 저장했어요. 브라우저에 편집 내용을 보관할 수 없어 수정창을 열어 두었어요.", true);
            return;
          }
        } else if (!direct) {
          sessions.delete(key);
          try { localStorage.removeItem(storageKey); } catch {}
        }
        finish(true);
      } catch (err) {
        statusText("저장하지 못했어요. " + (err?.message || err), true);
      } finally { saving = false; dialog.inert = false; dialog.removeAttribute("aria-busy"); scheduleDetection(); }
    }
    function begin(restore) {
      try {
        scanTemplates=window.BookieTemplateStore?.snapshot();
        if (!chapters.length) return statusText("꾸밀 회차가 없어요.", true);
        if (restore && saved?.version === 1 && Array.isArray(saved.records) && saved.records.length === chapters.length) {
          records = copy(saved.records);
          convertUndo=saved.convertUndo || null;
          wordRules=(saved.wordRules || []).map(r=>window.BookieWordFormat.rule(r.query,r.template));
          if (!records.every((group, i) => Array.isArray(group) && group.every(c => validSpan(rows(i), c)))) throw Error("임시본의 문단 위치를 확인해 주세요.");
          chapter = Math.min(chapters.length - 1, Math.max(0, saved.chapter || 0));
          searchFocus=saved.searchFocus?.chapter===chapter ? saved.searchFocus : null;
          examples=(saved.examples || []).filter(v=>chapters[v.i] && v.c && validSpan(rows(v.i),v.c));
          editing = saved.editing ? copy(saved.editing) : null;
          parked = (Array.isArray(saved.parked) ? saved.parked : []).filter(v=>chapters[v.chapter] && v.editing && validSpan(rows(v.chapter),v.editing));
          original = Number.isInteger(saved.original) ? saved.original : null;
          editBaseline=savedBaseline(saved,records[chapter][original]);rangeInputs=saved.rangeInputs ?? null;
          active = saved.active; activeChapter = saved.activeChapter; undo = saved.undo || null;
          batchUndo = saved.batchUndo || null; rangeUndo = saved.rangeUndo || null; enabled = {...enabled,...saved.enabled};
          matches = editing && Array.isArray(saved.matches) && saved.matches.every(hit =>
            Number.isInteger(hit.i) && chapters[hit.i] && hit.c && validSpan(rows(hit.i),hit.c)) ? copy(saved.matches) : null;
          filter=saved.filter || "";reviewOnly=!!saved.reviewOnly;appliedOnly=!!saved.appliedOnly && !!filter && !reviewOnly;
          for (const [name,state] of saved.listPositions || []) listPositions.set(name,state);
          if (matches && saved.comparisonPosition) comparisonPositions.set(matches,saved.comparisonPosition);
          if (matches && (saved.detectionVersion!==detectionVersion || saved.matchVersion!==matchVersion)) outdatedMatches.set(matches,saved.matchVersion);
          if (saved.detectionVersion!==detectionVersion) for (const d of parked) if(d.matchVersion===matchVersion)d.matchVersion=0;
          showAfter = saved.showAfter !== false; mode = editing ? "edit" : "list";
          restoreDetection(saved);
        } else {
          records=chapters.map(()=>[]);
          restoreDetection(null);
        }
        if (chapters.length<=8) for (const i of pendingDetection) ensureDetected(i);
        draw();
        scheduleDetection();
      } catch (err) { records = null; statusText("편집기를 열지 못했어요. " + err.message, true); }
    }
    function initial() {
      const title = brandHeader("EPUB 변환 완료");
      const actions = tag("div",null,"be-actions");
      if (saved) actions.append(button("이어서 꾸미기", () => begin(true), "be-primary"));
      actions.append(button("효과 넣기", () => begin(false), saved ? "" : "be-primary"), button("저장하기", () => exportBook(true)));
      status = tag("div", "", "be-status"); status.setAttribute("role","status");
      dialog.replaceChildren(title,actions,status);
      if (window.BookieTemplateStore?.error) statusText("사용자 기본 서식을 읽지 못했어요. "+window.BookieTemplateStore.error.message,true);
      dialog.dataset.page = "choice";
    }
    function markSelected(c, on, i, ignored = null) {
      if (on && records[i].some(other => other !== c && other !== ignored && applied(other) && conflicts(i,c,other))) {
        statusText("겹치는 후보가 이미 선택되어 있어요. 기존 후보를 제외하거나 범위를 조정해 주세요.", true); return false;
      }
      c.selected = on;
      return true;
    }
    function applicationStats() {
      let places=0, pending=0;
      const byKind=new Map(),available=new Set(),reviewKinds=new Set();
      for (const [i,group] of records.entries()) {
        const manual=group.filter(c=>c.manual && applied(c));
        for (const c of group) {
          const key=autoKey(c), presetKey=keysByGroup.get(c.preset?.group);
          available.add(key);
          if (presetKey) available.add(presetKey);
          if (needsReview(c)) {
            pending++;
            reviewKinds.add(key);
            if (presetKey) reviewKinds.add(presetKey);
          }
          if (!applied(c)) continue;
          if (!c.manual && manual.some(edit=>edit.start<=c.start && edit.end>=c.end && engine.canOverlay(rows(i),edit,c))) continue;
          places++;
          if (!c.manual && automaticTypes[key]) {
            if (!byKind.has(key)) byKind.set(key,new Set());
            byKind.get(key).add(c);
          }
        }
      }
      return {places,pending,byKind,available,reviewKinds};
    }
    function refreshCount(stats=applicationStats()) {
      const {places,pending,byKind}=stats;
      const words=new Set(wordRules.map(r=>r.query)).size;
      countButton.textContent=words ? "검색어 "+words+"개"+(places ? " · "+places+"곳에 " : " ")+"적용하고 저장" : places+"곳에 적용하고 저장";
      reviewCount.textContent = "검토 필요 " + pending + "곳";
      reviewCount.dataset.pending = String(pending > 0);
      scanCount.hidden=!pendingDetection.size;
      scanCount.textContent=pendingDetection.size ? `자동 탐지 중 · ${chapters.length-pendingDetection.size}/${chapters.length}회차` : "";
      if (autoSummary) {
        const counts=[...byKind].map(([key,items])=>automaticTypes[key]+" "+items.size+"곳").join(" · ");
        autoSummary.textContent="자동 적용  "+(counts || "없음");
      }
    }
    function draw() {
      scanGeneration++;
      rememberPanel();
      ensureDetected(chapter);
      refreshCandidates=null;
      const stats=applicationStats();
      displayIssue = null;
      dialog.dataset.page = "editor";
      dialog.dataset.mode = mode;
      if (appliedOnly && !stats.byKind.has(filter) && !pendingDetection.size) {appliedOnly=false;filter="";}
      if (!editing) {
        const current=active && activeChapter===chapter && records[chapter].find(c=>same(c,active) && visibleCandidate(c,stats));
        active = current || records[chapter].find(c=>visibleCandidate(c,stats)) || null;
        activeChapter = active ? chapter : null;
      }
      const heading = brandHeader("효과 넣기");
      autoSummary=editing ? tag("div",null,"be-auto-summary") : null;
      if (autoSummary) {autoSummary.setAttribute("aria-label","전체 회차의 자동 적용 현황");autoSummary.tabIndex=0;}
      const chapterSelect = optionList(chapters.map((c,i) => [String(i), c.title || (i + 1) + "회"]), String(chapter), value => {
        chapter = Number(value); active = null; activeChapter = null; matches = null; searchFocus=null; draw();
      }, "회차 선택");
      chapterSelect.disabled = !!editing;
      toolbar = tag("div",null,"be-tools");
      const chLabel = tag("label",null,"be-chapter"); chLabel.append(tag("span","회차"),chapterSelect); toolbar.append(chLabel);
      body = tag("div",null,"be-body");
      side = tag("aside",null,"be-side");
      const divider = tag("div",null,"be-divider");
      const preview = tag("section",null,"be-preview");
      preview.setAttribute("aria-label","회차 미리보기");
      function setPreview(value) {
        if (value===showAfter) return;
        const doc=frame.contentDocument;
        if (doc?.body?.querySelector("[data-effect-row]")) {
          const spot=searchFocus?.chapter===chapter ? searchFocus : null;
          const rect=previewTarget(doc,rows(chapter),spot)?.getBoundingClientRect();
          if (rect && rect.bottom>=0 && rect.top<doc.defaultView.innerHeight) resumePosition={...spot,y:rect.top};
          else resumePosition=readingPosition(doc,rows(chapter));
        }
        showAfter = value;
        if (editing) draw(); else loadPreview();
      }
      const previewBar = tag("div",null,"be-preview-tools");
      const previewHeading = tag("div",null,"be-preview-heading");
      previewHeading.append(tag("strong","회차 미리보기"), tag("span",chapters[chapter].title || (chapter+1)+"회"));
      const tabs = tag("div",null,"be-segment");
      beforeButton = button("적용 전",()=>setPreview(false)); beforeButton.setAttribute("aria-label","적용 전 보기");
      afterButton = button("적용 후",()=>setPreview(true)); afterButton.setAttribute("aria-label","적용 후 보기");
      tabs.append(beforeButton,afterButton); previewBar.append(previewHeading,tabs);
      if (!editing) {
        if (parked.length) previewBar.append(button("‹ 이전 수정으로 돌아가기",()=>{restoreEditor();draw();}));
        const edit = button("수정",() => {const c = records[chapter].find(c=>active && same(active,c)); if(c) startEdit(c);});
        edit.disabled = !active; previewBar.append(edit);
      }
      frame = tag("iframe",null,"be-frame");
      frame.setAttribute("sandbox","allow-same-origin"); frame.title = "회차 본문 미리보기";
      preview.append(previewBar,frame); body.append(side,divider,preview); attachSplitter(divider,body,mode);
      status = tag("div","","be-status"); status.setAttribute("role","status");
      foot = tag("footer",null,"be-footer");
      const reset = button("꾸미기 전체 초기화", () => {
        if (!confirm("현재 책의 모든 효과와 선택 기록을 초기화할까요?")) return;
        undo = copy({...snapshot(),undo:null});
        pendingDetection.clear();clearTimeout(backgroundTimer);examples=[];
        records = chapters.map(() => []); wordRules=[];convertUndo=null;editing = null; original = null; active = null; matches = null; batchUndo = null; rangeUndo = null; parked=[]; searchFocus=null; mode = "list"; showAfter = true;
        draw(); statusText("효과 적용 전으로 돌아갔어요.");
      });
      countButton = button("", () => exportBook(false), "be-primary");
      updateSaveButton();
      foot.append(reset);
      if (undo) foot.append(button("초기화 되돌리기", () => {
        const old = undo; undo = null; examples=old.examples || []; records = old.records; chapter = old.chapter; editing = old.editing; original = old.original;
        editBaseline=savedBaseline(old,records[chapter][original]);rangeInputs=old.rangeInputs ?? null;
        mode = old.mode; active = old.active; activeChapter = old.activeChapter; showAfter = old.showAfter;
        batchUndo = old.batchUndo; rangeUndo = old.rangeUndo || null; parked=old.parked || []; searchFocus=old.searchFocus || null; enabled = {...enabled,...old.enabled}; matches = old.matches || null;
        if (matches && old.matchVersion!==matchVersion) outdatedMatches.set(matches,old.matchVersion);
        wordRules=old.wordRules || [];convertUndo=old.convertUndo || null;restoreDetection(old);draw();scheduleDetection();
      }));
      if (rangeUndo && !editing) {
        const revert = button("범위 편집 되돌리기",() => {
          const op = rangeUndo, list = records[op.chapter];
          const inserted = list.filter(c => c.rangeOp === op.id);
          if (JSON.stringify(inserted) !== JSON.stringify(op.inserted)) return statusText("편집한 범위가 다시 수정됐어요. 현재 내용을 확인해 주세요.",true);
          const restored = list.filter(c => c.rangeOp !== op.id);
          if (op.removed.some(({item})=>applied(item) && restored.some(other=>applied(other) && conflicts(op.chapter,item,other)))) {
            return statusText("복원할 위치에 다른 효과가 생겼어요. 겹치는 효과를 확인해 주세요.",true);
          }
          for (const {index,item} of op.removed) restored.splice(Math.min(index,restored.length),0,item);
          chapter = op.chapter; records[chapter] = restored; rangeUndo = null;
          editing = copy(op.draft); original = op.original == null ? null : restored.indexOf(op.removed.find(part=>part.index===op.original)?.item);
          editBaseline=savedBaseline(op,restored[original]);rangeInputs=op.rangeInputs ?? null;
          active = editing; activeChapter = chapter; matches = null; mode = "edit"; showAfter = false;
          draw(); statusText("범위 편집 직전으로 돌아갔어요.");
        });
        revert.dataset.rangeUndo = "true"; foot.append(revert);
      }
      const viewingBatch=editing?.batch && !matches && editing.batch===batchUndo?.[0]?.batch;
      if (batchUndo && (!editing || viewingBatch)) foot.append(button("최근 일괄 적용 되돌리기", () => {
        if (editing && pendingDraft(editing,editBaseline,rangeInputs,matches)) {
          return statusText("방금 수정한 내용을 먼저 반영하거나 취소해 주세요.",true);
        }
        const locate=change=>records[change.i].findIndex(c=>c.batch===change.batch && same(c,change.after) &&
          (change.step==null || c.batchStep===change.step));
        const modified=new Set(batchUndo.filter(change=>change.owner && locate(change)<0).map(change=>cardKey(change.i,change.owner)));
        for (const change of batchUndo.slice().reverse()) {
          if (change.owner && modified.has(cardKey(change.i,change.owner))) continue;
          const ix = locate(change);
          if (ix < 0) continue;
          if (change.before) records[change.i][ix] = change.before;
          else records[change.i].splice(ix,1);
        }
        if (editing) {
          editing=null;original=null;editBaseline=null;rangeInputs=null;validPreview=null;
          searchFocus=null;mode="list";showAfter=true;
        }
        batchUndo = null; active = null; draw(); statusText("최근 일괄 적용을 되돌렸어요.");
      }));
      reviewCount = tag("span",null,"be-review-count");
      scanCount=tag("span",null,"be-scan-count");
      foot.append(scanCount,reviewCount,button("임시저장", () => {
        try { remember(true); statusText("임시저장했어요. 같은 변환본에서 이어서 꾸밀 수 있어요."); }
        catch { statusText("브라우저에 저장할 수 없어 이번 창에만 보관했어요.",true); }
      }), button("효과 없이 저장", () => exportBook(true)), countButton);
      dialog.replaceChildren(heading);
      if (autoSummary) dialog.append(autoSummary);
      dialog.append(toolbar,body,status,foot);
      if (editing) editPane(); else listPane(false,stats);
      if(editing)exampleShelf();
      refreshCount(stats);
      if (!editing || !matches) loadPreview();
    }

    function loadPreview() {
      const thisFrame = frame;
      const focusRange = editing || (activeChapter === chapter ? active : null);
      const location=resumePosition || (searchFocus?.chapter===chapter ? searchFocus : null);
      resumePosition=null;
      beforeButton.setAttribute("aria-pressed",String(!showAfter));
      afterButton.setAttribute("aria-pressed",String(showAfter));
      let candidates = showAfter ? records[chapter].filter(applied) : [];
      if (showAfter && editing && validSpan(rows(chapter),editing)) {
        candidates = withDraft(chapter,candidates);
      }
      thisFrame.onload = () => {
        if (frame !== thisFrame || !thisFrame.contentDocument) return;
        const doc = thisFrame.contentDocument;
        doc.addEventListener("keydown",searchShortcut);
        const target=previewTarget(doc,rows(chapter),location) || doc.querySelector("[data-be-active]");
        if (target) {
          const rect=target.getBoundingClientRect(), view=doc.defaultView;
          view.scrollBy(0,rect.top-(location?.y ?? (view.innerHeight-Math.min(rect.height,view.innerHeight))/2));
        }
        doc.addEventListener("click", e => {
          const el = e.target.closest?.("[data-effect-row],[data-effect-start]");
          if (e.target.closest?.("a")) e.preventDefault();
          if (!el || !doc.getSelection()?.isCollapsed) return;
          const index = Number(el.getAttribute("data-effect-row") ?? el.getAttribute("data-effect-start"));
          if (!editing) {
            const wrapper = el.closest("[data-effect-start]");
            const c = records[chapter].find(c => (!wrapper || (applied(c) && c.end === Number(wrapper.dataset.effectEnd) && c.start === Number(wrapper.dataset.effectStart) &&
              (wrapper.dataset.effectFrom == null || c.from === Number(wrapper.dataset.effectFrom)))) && c.start <= index && index <= c.end);
            if (c) startEdit(c);
            else startEdit(null,{start:index,end:index});
          }
        });
      };
      let preview;
      try { preview = workingPreview(chapter,candidates); }
      catch (err) {
        statusText(err.message,true); displayIssue?.(err);
        return;
      }
      const draftIssue=editing && preview.issues.find(({candidate})=>same(candidate,editing));
      if (showAfter && editing) displayIssue?.(draftIssue?.error);
      if (draftIssue && validPreview?.chapter===chapter && same(validPreview.span,editing)) {
        if (thisFrame.srcdoc!==validPreview.html) thisFrame.srcdoc=validPreview.html;
        return;
      }
      thisFrame.srcdoc = frameHtml(showAfter ? styleWords(preview.xhtml) : preview.xhtml,css,resources,focusRange,chapters[chapter]);
      if (showAfter && editing && !draftIssue) validPreview={chapter,span:{...editing},html:thisFrame.srcdoc};
      if (!editing && preview.issues.length) statusText(`HTML을 수정 중인 ${preview.issues.length}곳은 원문으로 미리 봐요.`);
    }
    function containsRange(i,c,other) {
      return (c.start<other.start || c.start===other.start && (c.from??0)<=(other.from??0)) &&
        (c.end>other.end || c.end===other.end && (c.to??rows(i)[c.end].text.length)>=(other.to??rows(i)[other.end].text.length));
    }
    function exampleShelf() {
      if(!examples.length || matches)return;
      const details=tag("details",null,"be-example-shelf");
      details.append(tag("summary","추가한 예시 "+examples.length+"개 · 함께 찾기"));
      examples.forEach(({i,c},index)=>{
        const line=tag("div",null,"be-controls");
        const title=(chapters[i].title || (i+1)+"회")+" · "+rangeLabel(c);
        const name=tag("span",title+"  "+sourceTextForRange(rows(i),c).slice(0,48));
        const remove=button("빼기",()=>{examples.splice(index,1);draw();});
        remove.setAttribute("aria-label",title+" 예시 빼기");
        const reopen=button("열기",()=>{
          if(editing)parkEditor();
          chapter=i;ensureDetected(i);
          const index=records[i].findIndex(r=>sameSpan(c,r)&&applied(r));
          original=index<0?null:index;
          editing=copy(c);editBaseline=draftBaseline(editing);rangeInputs=null;
          active=editing;activeChapter=chapter;mode="edit";matches=null;showAfter=true;searchFocus=null;
          draw();
        });
        line.append(name,reopen,remove);details.append(line);
      });
      details.append(button("추가 예시 비우기",()=>{examples=[];draw();}));
      side.prepend(details);
    }
    function composedExample(span) {
      const fresh={...span,type:"original",selected:true,preserveText:true};
      const included=records[chapter].filter(c=>applied(c) && overlaps(c,span) && containsRange(chapter,span,c));
      if(included.length){
        fresh.html=engine.retainEffects(rows(chapter),fresh,included);
        fresh.composed=true;
      }
      return fresh;
    }
    function startEdit(candidate, span, focus=null, after=!!candidate) {
      searchFocus=focus;
      validPreview=null;
      original = candidate ? records[chapter].indexOf(candidate) : null;
      if (!candidate && span.start === span.end && rows(chapter)[span.start]?.game) {
        const group = rows(chapter)[span.start].gameGroup;
        while (rows(chapter)[span.start-1]?.gameGroup === group) span.start--;
        while (rows(chapter)[span.end+1]?.gameGroup === group) span.end++;
      }
      try { editing=candidate ? editableCandidate(candidate) : composedExample(span); }
      catch(error){statusText(error.message,true);return;}
      editBaseline=draftBaseline(editing);rangeInputs=null;
      matches = null; mode = "edit"; showAfter = after; draw();
    }
    function focusCandidate(i, c) {
      searchFocus=null;
      chapter = i; active = c; activeChapter = i; showAfter = true; draw();
    }
    const searchOptions = {scope:"book",format:"all",stage:"current",loose:false};
    const searchViews = {before:new Map(),current:new Map()};
    async function changeEffects() {
      if (!await scanChapters(ensureDetected)) return;
      const converter=window.BookieEffectConvert, items=[];
      let notice="";
      for (const [i,list] of records.entries()) {
        const enabledHere=list.filter(applied), manual=enabledHere.filter(c=>c.manual);
        for (const c of enabledHere) {
          const group=converter.group(c);
          if (!group) continue;
          const overlays=c.manual ? [] : manual.filter(other=>engine.canOverlay(rows(i),other,c));
          if (overlays.some(other=>other.start<=c.start && other.end>=c.end)) continue;
          items.push({i,c,group,nested:overlays,title:chapters[i].title || (i+1)+"회",
            source:sourceTextForRange(rows(i),c)});
        }
      }
      const prepared=new WeakMap();
      function prepare(item,to) {
        if (prepared.get(item)?.to===to) return prepared.get(item).record;
        if (parked.some(open=>open.chapter===item.i && overlaps(open.editing,item.c))) throw Error("이 구간의 열린 수정을 먼저 마쳐 주세요.");
        const record=converter.convert(rows(item.i),item.c,to,item.nested);
        prepared.set(item,{to,record});return record;
      }
      function apply(chosen,to) {
        if (!chosen.length) return;
        const token=crypto.randomUUID(), changes=new Map(), history=[];
        for (const item of chosen) {
          const {i,c,nested}=item, list=records[i], before=[c,...nested];
          if (before.some(old=>!list.includes(old))) throw Error("대상이 바뀌었어요. 다시 선택해 주세요.");
          const after={...prepare(item,to),conversionId:token+"-"+history.length};
          if (!changes.has(i)) changes.set(i,new Map());
          const replace=changes.get(i);
          if (before.some(old=>replace.has(old))) throw Error("겹치는 효과가 함께 선택됐어요. 한쪽만 골라 주세요.");
          for (const old of before) replace.set(old,old===c ? after : null);
          history.push({i,after,before:before.map(old=>({index:list.indexOf(old),record:old}))});
        }
        for (const [i,replace] of changes) records[i]=records[i].map(c=>replace.has(c) ? replace.get(c) : c).filter(Boolean);
        convertUndo=copy(history);notice=to+" 효과로 "+chosen.length+"곳을 변경했어요.";
      }
      function undoConversion() {
        if (!convertUndo?.length) throw Error("되돌릴 변경이 없어요.");
        const updates=new Map();
        for (const {i,before,after} of convertUndo) {
          const current=records[i].find(c=>c.conversionId===after.conversionId);
          if (!current || JSON.stringify(current)!==JSON.stringify(after)) throw Error("변경한 곳을 다시 편집했어요. 현재 내용을 유지할게요.");
          if (!updates.has(i)) updates.set(i,{remove:new Set(),restore:[]});
          const update=updates.get(i);update.remove.add(current);update.restore.push(...before);
        }
        for (const [i,update] of updates) {
          const remaining=records[i].filter(c=>!update.remove.has(c));
          for (const {record} of update.restore) if (applied(record) && remaining.some(c=>applied(c) && conflicts(i,record,c))) {
            throw Error("되돌릴 위치에 새 효과가 있어요. 현재 내용을 유지할게요.");
          }
          update.restore.sort((a,b)=>a.index-b.index);
          for (const {index,record} of update.restore) remaining.splice(Math.min(index,remaining.length),0,record);
          update.result=remaining;
        }
        for (const [i,update] of updates) records[i]=update.result;
        notice="효과 변경 "+convertUndo.length+"곳을 되돌렸어요.";convertUndo=null;
      }
      await window.BookieEffectConvertUI.open({parent:dialog,items,targets:converter.targets(),prepare,apply,undo:undoConversion,canUndo:!!convertUndo?.length});
      if (notice) {active=null;validPreview=null;showAfter=true;draw();statusText(notice);}
    }

    function listPane(editSearch=false,initialStats) {
      const input = tag("textarea",null,"be-search-input"); input.rows = 1;
      input.placeholder = "본문 또는 XHTML 검색"; input.value = search; input.setAttribute("aria-label","검색어");
      const settings = tag("details",null,"be-auto be-search-settings");
      settings.append(tag("summary","검색 설정"));
      const fields = tag("div",null,"be-auto-controls be-search-fields");
      function setting(key,title,choices) {
        const label = tag("label",null,"be-field");
        label.append(tag("span",title),optionList(choices,searchOptions[key],value => {searchOptions[key]=value;fill();},title));
        fields.append(label);
      }
      setting("scope","검색 범위",[["book","책 전체"],["chapter","현재 회차"]]);
      setting("format","검색 내용",[["all","전체"],["text","본문 텍스트"],["code","XHTML 코드"]]);
      setting("stage","검색 기준",[["before","효과 적용 전"],["current","현재 적용 상태"]]);
      const spaces = tag("label"), tolerance = tag("input"); tolerance.type = "checkbox"; tolerance.checked = searchOptions.loose;
      tolerance.onchange = () => {searchOptions.loose = tolerance.checked;fill();};
      spaces.append(tolerance,document.createTextNode("공백·줄바꿈 무시")); fields.append(spaces); settings.append(fields);
      function viewFor(i) {
        if (searchOptions.stage==="current") ensureDetected(i);
        const affecting = searchOptions.stage === "current" ? records[i].filter(applied) : [];
        const hasDraft=editSearch && i===chapter && editing && searchOptions.stage==="current";
        const styled=wordRules.length && searchOptions.stage==="current";
        const cache = affecting.length || styled ? searchViews.current : searchViews.before;
        const cached = cache.get(i);
        if (!hasDraft && cached && cached.wordRules===(styled ? wordRules : null) && affecting.length === cached.applied.length && affecting.every((c,j)=>c===cached.applied[j])) return cached.index;
        const xhtml = chapters[i].xhtml;
        const candidates=hasDraft ? withDraft(i,affecting) : affecting;
        const preview=candidates.length || styled ? workingPreview(i,candidates) : {usable:[],xhtml:null,issues:[]};
        const clean=preview.usable.length ? engine.render(xhtml,preview.usable) : xhtml;
        const index = window.BookieEffectSearch.build(styled ? styleWords(clean) : clean,styled ? styleWords(preview.xhtml) : preview.xhtml,rows(i));
        index.pending=preview.issues.map(({candidate})=>candidate).filter(c=>!hasDraft || !same(c,editing));
        if (!hasDraft) cache.set(i,{index,applied:affecting,wordRules:styled ? wordRules : null});
        return index;
      }
      const auto = tag("details",null,"be-auto");
      const summary = tag("summary","자동 탐지"); summary.setAttribute("aria-label","자동 탐지 설정"); auto.append(summary);
      const controls = tag("div",null,"be-auto-controls be-detection-controls");
      for (const [type,name] of Object.entries(automaticTypes)) {
        const label = tag("label"), toggle = tag("input"); toggle.type = "checkbox"; toggle.checked = enabled[type] !== false;
        toggle.onchange = () => {
          enabled[type] = toggle.checked;
          pendingDetection=new Set(chapters.map((_,i)=>i));
          if (chapters.length<=8) for (const i of pendingDetection) ensureDetected(i);
          else ensureDetected(chapter);
          scheduleDetection();
          fill(); refreshCount(); loadPreview();
        };
        label.append(toggle,document.createTextNode(name)); controls.append(label);
      }
      controls.append(button("다시 찾기", async () => {
        let added = 0, removed = 0;
        const detected=[];
        const templates=window.BookieTemplateStore?.snapshot();
        if (!await scanChapters(i=>detected.push(detectChapter(i,templates)))) return;
        scanTemplates=templates;
        chapters.forEach((item,i) => {
          const found = detected[i];
          const old = records[i];
          mergeDetection(i,found);
          removed+=old.filter(c=>!records[i].some(next=>same(c,next))).length;
          added+=records[i].filter(c=>!old.some(prior=>same(c,prior))).length;
        });
        pendingDetection.clear();
        active = null; activeChapter = null;
        draw(); statusText(`다시 찾았어요. 새 후보 ${added}곳, 해제된 이전 후보 ${removed}곳이에요.`);
      }));
      auto.append(controls);
      const example = button("예시 지정",() => {
        const items=rows(chapter),focus=searchFocus?.chapter===chapter ? searchFocus : null;
        if (frame.contentDocument?.getSelection()?.isCollapsed===false) {
          try {
            const span=chosenText();
            if (items.slice(span.start,span.end+1).some(row=>row.protected && !row.game)) {
              return statusText("선택한 범위에 보호된 문단이 있어요. 본문을 드래그해 주세요.",true);
            }
            startEdit(null,span,null,showAfter);
          } catch(e) {statusText(e.message,true);}
          return;
        }
        const available=row=>row.text.trim() && !row.protected;
        let idx=items.findIndex((row,k)=>k>=(focus?.span.start ?? 0) && available(row));
        if (idx<0 && focus) idx=items.findLastIndex(available);
        if (idx < 0) return statusText("선택할 문단이 없어요.",true);
        startEdit(null,{start:idx,end:idx},focus);
      },"be-example"); example.setAttribute("aria-label","구간 직접 지정"); example.title = "구간 직접 지정";
      toolbar.append(input,settings);
      if (window.BookieWordTools && window.BookieWordFormat) toolbar.append(button("검색어 전체 꾸미기",async()=>{
        const blocks=new Map();let generation=0,notice="";
        async function count(query) {
          const token=++generation;
          let total=0,started=performance.now();
          for (let i=0;i<chapters.length;i++) {
            if (token!==generation || !dialog.isConnected) return 0;
            if (!blocks.has(i)) {
              ensureDetected(i);
              let candidates=records[i].filter(applied);
              if (editing && i===chapter) candidates=withDraft(i,candidates);
              const xml=candidates.length ? workingPreview(i,candidates).xhtml : chapters[i].xhtml;
              blocks.set(i,window.BookieWordFormat.textBlocks(xml));
            }
            total+=window.BookieWordFormat.count(blocks.get(i),query);
            if (performance.now()-started>18) {await new Promise(resolve=>setTimeout(resolve,0));started=performance.now();}
          }
          return total;
        }
        const changed=await window.BookieWordTools.open({parent:dialog,query:input.value,count,canUndo:()=>!!wordRules.length,
          apply(rule) {
            if (wordRules.some(r=>r.query===rule.query && r.template===rule.template)) throw Error("이미 이 검색어에 같은 서식을 적용했어요.");
            wordRules=[...wordRules,rule];notice="책 전체의 ‘"+rule.query+"’에 서식을 반영했어요.";
          },
          undo() {notice="‘"+wordRules.at(-1).query+"’의 최근 전체 서식을 되돌렸어요.";wordRules=wordRules.slice(0,-1);}
        });
        generation++;
        if (changed) {
          validPreview=null;showAfter=true;
          if (matches) draw(); else {refreshCount();loadPreview();if (!editSearch || search.trim()) fill();}
          statusText(notice);
        }
      }));
      if (!editSearch) {
        if (window.BookieEffectConvertUI) toolbar.append(button("효과 종류 변경",changeEffects));
        toolbar.append(auto,example);
      }
      const output = editSearch ? tag("section",null,"be-edit-search-results") : side;
      if (editSearch) {
        output.hidden = true; output.setAttribute("aria-label","편집 중 검색 결과"); toolbar.append(output);
      }
      let searchGeneration = 0, inputTimer;
      async function fill(stats) {
        const generation = ++searchGeneration, panel = output;
        const current = () => generation === searchGeneration && panel.isConnected && input.isConnected;
        if (!editSearch) rememberPanel();
        panel.replaceChildren(); let n = 0;
        if(!editSearch)exampleShelf();
        if (editSearch) {
          panel.hidden = !search.trim();
          if (panel.hidden) return;
          panel.append(button("검색 결과 닫기",()=>{panel.hidden=true;},"be-search-close"));
        }
        if (search.trim()) {
          const chunks = [];
          const title = tag("h3",searchOptions.format === "all" ? "검색 결과" : searchOptions.format === "code" ? "XHTML 검색 결과" : "본문 검색 결과");
          panel.append(title);
          if (editSearch && searchOptions.stage === "current" && searchOptions.format !== "text") {
            const code = side.querySelector(".be-html");
            let raw = code?.value ?? editing.html;
            if (raw == null) {try {raw=engine.markup(rows(chapter),editing);} catch {raw="";}}
            const local = window.BookieEffectSearch.find({value:raw,caseSensitive:true,spans:[{lo:0,hi:raw.length,offset:0,info:{start:0,end:0}}]},search,searchOptions.loose);
            n += local.length;
            let localAt = 0;
            function showLocal() {
              for (const hit of local.slice(localAt,localAt+40)) {
                const pos=window.BookieEditCode.location(raw,hit.from);
                const go=button("",()=>{
                  panel.hidden=true;
                  if (matches) {matches=null;draw();}
                  const target=side.querySelector(".be-html");
                  if(target) window.BookieEditCode.select(target,hit.from,hit.to);
                },"be-search-hit be-local-code-hit");
                go.append(tag("b",`수정 중인 HTML · ${pos.line}행 ${pos.column}열`),tag("code",hit.snippet));panel.append(go);
              }
              localAt+=40;
              if(localAt<local.length) {
                const more=button("수정 중인 코드 결과 더 보기",()=>{more.remove();showLocal();});panel.append(more);
              }
            }
            showLocal();
          }
          let sliceStarted = performance.now();
          try {
            for (let i=0; i<chapters.length; i++) {
              if (searchOptions.scope === "chapter" && i !== chapter) continue;
              if (performance.now()-sliceStarted > 18) {
                title.textContent = `검색 중 · ${i}/${chapters.length}회차`;
                await new Promise(resolve=>setTimeout(resolve,0));
                if (!current()) return;
                sliceStarted = performance.now();
              }
              const index = viewFor(i);
              const formats = searchOptions.format === "all" ? ["text","code"] : [searchOptions.format];
              const textMatches = new Set();
              for (const format of formats) {
                const matches = window.BookieEffectSearch.find(index[format],search,searchOptions.loose);
                const key = hit => hit.start+"/"+hit.end+"/"+hit.match;
                const hits = format === "code" ? matches.filter(hit=>hit.markup || !textMatches.has(key(hit))) : matches;
                if (format==="code") for (const record of index.pending) {
                  const value=record.html ?? record.customHtml;
                  const span={lo:0,hi:value.length,offset:0,info:{start:record.start,end:record.end}};
                  for (const raw of window.BookieEffectSearch.find({value,caseSensitive:true,spans:[span]},search,searchOptions.loose)) {
                    const pos=window.BookieEditCode.location(value,raw.from);
                    hits.push({...raw,...pos,from:record.from,to:record.to,rawFrom:raw.from,rawTo:raw.to,effect:record});
                  }
                }
                if (format === "text") {
                  const counts=new Map();
                  for (const hit of hits) {
                    textMatches.add(key(hit));
                    const scope=[hit.start,hit.end,hit.effect?.from,hit.effect?.to].join("/");
                    hit.occurrence=counts.get(scope) || 0;
                    counts.set(scope,hit.occurrence+1);
                  }
                }
                if (hits.length) chunks.push({i,index,hits,format});
                n += hits.length;
              }
            }
          } catch(err) {if(current()) panel.append(tag("p",err.message,"be-error")); return;}
          if (!current()) return;
          title.textContent = searchOptions.format === "all" ? "검색 결과" : searchOptions.format === "code" ? "XHTML 검색 결과" : "본문 검색 결과";
          title.append(tag("small"," "+n+"곳"));
          let batch = 0, item = 0;
          function showPage() {
            let shown = 0;
            while (batch < chunks.length && shown < 80) {
              const {i,index,hits,format} = chunks[batch], hit = hits[item++];
              const span = {type:"original",start:hit.start,end:hit.end,from:hit.from,to:hit.to};
              const stage = searchOptions.stage === "current" ? "현재 적용 상태" : "효과 적용 전";
              const position = format === "code" ? `${hit.rawFrom!=null ? "수기 HTML" : "XHTML"} ${hit.line}행 ${hit.column}열` : "본문";
              const result = button("",() => {
                const focus={chapter:i,span,text:format==="text" ? hit.match : undefined,occurrence:hit.occurrence};
                const target = hit.effect || span;
                const enclosing = c => c.start <= target.start && c.end >= target.end &&
                  (c.start !== target.start || (c.from ?? 0) <= (target.from ?? 0)) &&
                  (c.end !== target.end || (c.to ?? rows(i)[c.end].text.length) >= (target.to ?? rows(i)[target.end].text.length));
                const exactEffect=hit.effect && records[i].find(c=>sameSpan(c,hit.effect) && applied(c));
                const existing = exactEffect || records[i].find(c=>enclosing(c) && applied(c)) || records[i].find(enclosing);
                const rangeRows = rows(i).slice(hit.start,hit.end+1);
                if (!existing && rangeRows.some(row=>row.protected) && !rangeRows.every(row=>row.game && row.gameGroup===rangeRows[0].gameGroup)) {
                  if (editSearch) {
                    panel.hidden=true;
                    // The heading locates the chapter. Bind the range editor
                    // to that chapter before it can read a drag from the frame.
                    const items=rows(i);
                    const editable=row=>!row.protected && !!row.text.trim();
                    let first=items.findIndex((row,k)=>k>=hit.start && editable(row));
                    if (first<0) first=items.findLastIndex(editable);
                    if (i!==chapter || original!==null || pendingDraft(editing,editBaseline,rangeInputs,matches) || first<0) parkEditor();
                    chapter=i;
                    if (first>=0) {
                      startEdit(null,{start:first,end:first},focus,false);
                      statusText("원하는 본문을 드래그한 뒤 ‘드래그한 범위 가져오기’를 눌러 주세요.");
                    } else {
                      editing=null;original=null;matches=null;mode="list";showAfter=false;
                      searchFocus=focus;active=span;activeChapter=i;draw();
                      statusText("이 회차에는 범위로 선택할 수 있는 일반 본문이 없어요.");
                    }
                    return;
                  }
                  chapter=i;
                  searchFocus=focus;
                  active = span; activeChapter = i; showAfter = showAfter && searchOptions.stage === "current"; draw();
                  statusText(stage+" · "+position+" · "+rangeLabel(hit)+" — 보호된 구간을 미리보기에 표시했어요.");
                  return;
                }
                const currentDraft = editSearch && editing && chapter===i && enclosing(editing);
                const currentStage = searchOptions.stage === "current" && (!editSearch || showAfter || format==="code");
                if (currentDraft) {
                  panel.hidden = true;searchFocus=focus;
                  if (matches || showAfter!==currentStage) {matches=null;showAfter=currentStage;draw();}
                  else loadPreview();
                } else {
                  if(editSearch) parkEditor();
                  chapter=i; startEdit(existing || null,span,focus,currentStage);
                }
                if (currentStage && !currentDraft && (!existing || !applied(existing))) {
                  // Show the matched book state before previewing a new edit.
                  frame.srcdoc = frameHtml(styleWords(workingPreview(i,records[i].filter(applied)).xhtml),css,resources,span,chapters[i]);
                }
                if (format === "code") {
                  const code = side.querySelector(".be-html");
                  const needle = code?.value.includes(search) ? search : hit.match;
                  const offset = code?.value.indexOf(needle) ?? -1;
                  if (hit.rawFrom!=null && code) window.BookieEditCode.select(code,hit.rawFrom,hit.rawTo);
                  else if (offset >= 0) window.BookieEditCode.select(code,offset,offset+needle.length);
                }
                statusText(stage+" · "+position+" · "+rangeLabel(hit)+(format === "code" ? " — "+hit.match : ""));
              },"be-search-hit");
              result.append(tag("b",(chapters[i].title || (i+1)+"회")+" · "+rangeLabel(hit)+" · "+stage+" · "+position));
              if (format === "text") result.append(tag("span",hit.snippet));
              const snippet = format === "code" ? hit.snippet : window.BookieEffectSearch.codeSample(index.code,hit);
              if (snippet) result.append(tag("code",snippet));
              panel.append(result); shown++;
              if (item === hits.length) {batch++; item=0;}
            }
            if (batch < chunks.length) {
              const more = button("검색 결과 더 보기",()=>{more.remove();showPage();}); panel.append(more);
            }
          }
          showPage();
        } else {
          stats=stats || applicationStats();
          const available=reviewOnly ? stats.reviewKinds : stats.available;
          if (filter && !(appliedOnly ? stats.byKind.has(filter) : available.has(filter)) && !pendingDetection.size) {
            filter="";appliedOnly=false;
          }
          const visible = records.flatMap((items,i) => items.filter(c=>visibleCandidate(c,stats)).map(c => ({i,c})));
          const head = tag("div",null,"be-side-header");
          const title = tag("h3","적용 대상"); title.append(tag("small",String(visible.length)));
          function changeFilter(kind,automatic,review,focusControl) {
            const previousKind=filter;
            filter=kind;appliedOnly=automatic;reviewOnly=review;searchFocus=null;
            const matchesFilter=c=>visibleCandidate(c,stats);
            if (!records[chapter].some(matchesFilter)) {
              const next=records.findIndex(group=>group.some(matchesFilter));
              if (next>=0) chapter=next;
            }
            draw();
            const control=focusControl==="kind" ? [...side.querySelectorAll("[data-auto-kind]")].find(b=>b.dataset.autoKind===(kind || previousKind)) :
              side.querySelector(focusControl);
            control?.focus({preventScroll:true});
          }
          const typesHere=[["original",types.original],...Object.entries(automaticTypes)].filter(([key])=>available.has(key));
          const choices=[["","모든 효과"],...typesHere];
          if (appliedOnly) choices.unshift(["auto-only",automaticTypes[filter]+" 자동 적용만"]);
          const selector=optionList(choices,appliedOnly ? "auto-only" : filter,
            v=>changeFilter(v,false,reviewOnly,'[aria-label="후보 종류"]'),"후보 종류");
          const counts=tag("div",null,"be-auto-summary be-auto-counts");
          counts.setAttribute("role","group");counts.setAttribute("aria-label","전체 회차의 자동 적용 현황");
          counts.append(tag("strong","자동 적용"));
          if (!stats.byKind.size) counts.append(tag("span","없음"));
          for (const [key,items] of stats.byKind) {
            const chosen=appliedOnly && key===filter;
            const pick=button(automaticTypes[key]+" "+items.size+"곳",()=>changeFilter(chosen ? "" : key,!chosen,false,"kind"));
            pick.dataset.autoKind=key;pick.setAttribute("aria-pressed",String(chosen));
            counts.append(pick);
          }
          if (appliedOnly) counts.append(button("전체 보기",()=>changeFilter("",false,false,'[aria-label="후보 종류"]')));
          const only = tag("input"); only.type = "checkbox"; only.checked = reviewOnly;
          const onlyLabel = tag("label",null,"be-review-filter");
          onlyLabel.append(only,document.createTextNode("검토 필요만 보기"));
          only.onchange = () => {
            const keep=(!only.checked || stats.reviewKinds.has(filter)) && !appliedOnly;
            changeFilter(keep ? filter : "",false,only.checked,".be-review-filter input");
          };
          head.append(title,selector,counts,onlyLabel); side.append(head);
          const key=JSON.stringify(appliedOnly ? [filter,reviewOnly,true] : [filter,reviewOnly]);
          const state=listPositions.get(key) || {};
          listPositions.set(key,state);
          function card({i,c},parent) {
            const line = tag("div",null,"be-candidate");
            line.dataset.beCard=cardKey(i,c);
            const inspected = !!(activeChapter === i && active && same(active,c));
            if (inspected) line.classList.add("be-current");
            const box = tag("input"); box.type = "checkbox"; box.checked = applied(c); box.disabled = !c.manual && enabled[autoKey(c)]===false;
            box.setAttribute("aria-label",(chapters[i].title || "")+" "+nameFor(c)+" "+rangeLabel(c)+" 적용");
            box.onchange = () => {
              const choice = {...c,reviewed:true};
              if (markSelected(choice,box.checked,i,c)) { c.selected=choice.selected; c.reviewed = true; delete c.batch; }
              else box.checked = false;
              if (reviewOnly || appliedOnly) draw(); else {const next=applicationStats();fill(next);refreshCount(next);loadPreview();}
            };
            const detail = button("",() => focusCandidate(i,c),"be-summary");
            detail.setAttribute("aria-pressed",String(inspected));
            const sourceText = rows(i)[c.start]?.text || "";
            const excerpt = sourceText.slice(c.from || 0,c.start === c.end ? c.to : undefined);
            detail.append(tag("b",nameFor(c)),tag("small",(chapters[i].title || (i+1)+"회")+" · "+rangeLabel(c)),tag("span",excerpt.slice(0,72)));
            if (c.reason) {
              const pending = needsReview(c);
              detail.append(tag("small",(pending ? "검토 필요 · " : "")+c.reason,pending ? "be-reason" : "be-evidence"));
            }
            const edit = button("수정",() => {chapter = i; startEdit(c);},"be-row-edit");
            line.append(detail,box,edit);
            if (needsReview(c)) line.append(button("제외",() => {
              c.selected = false; c.reviewed = true;
              if (reviewOnly) draw(); else {fill(); refreshCount(); loadPreview();}
            },"be-row-skip"));
            parent.append(line);
          }
          function pageCards(items,parent,initial=80){
            let shown=0;
            function more(size=80){
              const end=Math.min(items.length,shown+size);
              while(shown<end)card(items[shown++],parent);
              if(shown<items.length){
                const next=button("후보 더 보기",()=>{next.remove();more();});
                parent.append(next);
              }
            }
            more(initial);
          }
          if(reviewOnly){
            const buckets=new Map();
            for(const hit of visible){
              const c=hit.c,roles=Object.values(c.roles || c.speakers || {}).map(v=>typeof v==="string"?v:v.header || v.direction || "본문");
              const id=JSON.stringify([autoKey(c),c.reason,c.preset?.label,roles.filter((v,k)=>!k || v!==roles[k-1])]);
              if(!buckets.has(id))buckets.set(id,[]);
              buckets.get(id).push(hit);
            }
            for(const [id,items] of buckets){
              if(items.length===1){card(items[0],side);continue;}
              const group=tag("details"),{i,c}=items[0];
              group.append(tag("summary",nameFor(c)+" "+items.length+"곳 · "+rows(i)[c.start].text.trim().slice(0,50)));
              let populated=false;
              function populate(){
                if(populated)return;
                const anchor=items.findIndex(hit=>state.anchor===cardKey(hit.i,hit.c));
                pageCards(items,group,Math.max(80,anchor+1));populated=true;
              }
              if(state.openGroups?.includes(id)){group.open=true;populate();}
              group.ontoggle=()=>{
                const open=new Set(state.openGroups || []);
                if(group.open){open.add(id);populate();}else open.delete(id);
                state.openGroups=[...open];
              };
              side.append(group);
            }
          }else{
            const anchor=state.anchor ? visible.findIndex(({i,c})=>cardKey(i,c)===state.anchor) : -1;
            pageCards(visible,side,Math.max(80,state.shown || 0,anchor+2));
          }
          n=visible.length;
          restorePanel(panel,state);
        }
        if (!n) panel.append(tag("p",search.trim() ? "일치하는 문단이 없어요." : "이 조건에 해당하는 후보가 없어요."));
      }
      input.oninput = () => {
        lastSearchInput=performance.now();
        if (!editSearch) rememberPanel();
        scanGeneration++;
        search = input.value; searchGeneration++; clearTimeout(inputTimer);
        if (!search.trim()) {fill();return;}
        output.replaceChildren();
        if (editSearch) output.hidden=true;
        inputTimer = setTimeout(()=>{if(input.isConnected) fill();},100);
      };
      input.addEventListener("focus",()=>{scanGeneration++;});
      if (editSearch) {
        input.addEventListener("focus",()=>{if(search.trim()) fill();});
        input.addEventListener("keydown",e=>{if(e.key==="Escape" && !output.hidden){e.preventDefault();e.stopPropagation();output.hidden=true;}});
      } else {refreshCandidates=fill;fill(initialStats);}
    }
    function chosenText() {
      const selection = frame.contentDocument?.getSelection();
      if (!selection?.rangeCount || selection.isCollapsed) throw Error("미리보기 본문에서 대상 범위를 먼저 드래그해 주세요.");
      const range = selection.getRangeAt(0);
      const root = frame.contentDocument;
      if(showAfter){
        const walker=root.createTreeWalker(root.body,NodeFilter.SHOW_TEXT);
        const inside=[];
        for(let n=walker.nextNode();n;n=walker.nextNode()){
          if(!n.data.trim() || !range.intersectsNode(n) || n===range.startContainer && range.startOffset===n.length ||
              n===range.endContainer && !range.endOffset)continue;
          if(n.parentElement.closest("[data-effect-row],[data-effect-start]"))inside.push(n);
        }
        if(!inside.length)throw Error("미리보기 본문에서 범위를 선택해 주세요.");
        function point(n,first){
          const el=n.parentElement.closest("[data-effect-row],[data-effect-start]");
          const a=Number(el.getAttribute("data-effect-start")??el.dataset.effectRow);
          const b=Number(el.getAttribute("data-effect-end")??el.dataset.effectRow);
          const offset=root.createRange();offset.selectNodeContents(el);
          offset.setEnd(n,first ? (n===range.startContainer?range.startOffset:0) : (n===range.endContainer?range.endOffset:n.length));
          const prefix=offset.toString(),visible=el.textContent;
          const lo=Number(el.getAttribute("data-effect-from")??0),hi=Number(el.getAttribute("data-effect-to")??rows(chapter)[b].text.length);
          if(first && !prefix.trim())return [a,lo];
          if(!first && !visible.slice(prefix.length).trim())return [b,hi];
          if(a===b && rows(chapter)[a].text.slice(lo,hi)===visible)return [a,lo+prefix.length];
          // A reformatted block may have merged lines or deliberately removed
          // a sender. Never infer a source character offset by rendered length.
          throw Error("내용을 합치거나 생략한 효과예요. 이 효과를 포함해 선택하거나 적용 전에서 글자 범위를 골라 주세요.");
        }
        const [start,lo]=point(inside[0],true),[end,hi]=point(inside.at(-1),false);
        return {start,end,from:lo||undefined,to:hi===rows(chapter)[end].text.length?undefined:hi};
      }
      const touched = [...root.querySelectorAll("[data-effect-row]")].filter(node => range.intersectsNode(node));
      if (!touched.length) throw Error("선택한 곳에 본문 문단이 없어요.");
      const first = touched[0], last = touched[touched.length - 1];
      let start = Number(first.dataset.effectRow), end = Number(last.dataset.effectRow);
      function offset(node, container, pos, fallback) {
        if (!node.contains(container)) return fallback;
        const part = root.createRange(); part.selectNodeContents(node); part.setEnd(container,pos); return part.toString().length;
      }
      let from = offset(first,range.startContainer,range.startOffset,0);
      let to = offset(last,range.endContainer,range.endOffset,rows(chapter)[end].text.length);
      if (start<end && from>0 && from===rows(chapter)[start].text.length) {start++;from=0;}
      if (start<end && !to && rows(chapter)[end].text.length) {end--;to=rows(chapter)[end].text.length;}
      return {start,end,from:from || undefined,to:to === rows(chapter)[end].text.length ? undefined : to};
    }
    function editPane() {
      function leaveEdit() {
        editing = null; original = null; mode = "list"; showAfter = true; matches = null; searchFocus=null; restoreEditor(); draw();
      }
      listPane(true);
      const auto = button("자동 탐지",leaveEdit,"be-mode"); auto.disabled = true; auto.title = "후보 목록에서 자동 탐지를 설정할 수 있어요.";
      const example = tag("span","예시 지정","be-example be-mode-label"); example.setAttribute("aria-current","step");
      toolbar.append(auto,example);
      const backBar=tag("div",null,"be-editor-back");
      backBar.append(button(parked.length ? "‹ 이전 수정으로 돌아가기" : "‹ 후보 목록",leaveEdit,"be-back"));
      side.append(backBar,tag("h3","선택 구간 수정","be-edit-title"));
      const editorRows = rows(chapter);
      function field(label,input) { const node = tag("label",null,"be-field"); node.append(tag("span",label),input); return node; }
      function switchType(type) {
        // Keep the current draft (even malformed XHTML) when trying another
        // appearance. Restore it only for the range it was written for.
        const {alternatives = {},...previous} = editing;
        alternatives[previous.type] = previous;
        const {start,end,from,to,include,replaceGame} = previous;
        const span = {type,start,end,from,to,preserveText:true};
        const cached = alternatives[type];
        editing = cached && same(cached,span) ? {...cached} :
          {...span,selected:true,...engine.describe(editorRows,start,end,type)};
        Object.assign(editing,{include,replaceGame,alternatives});
        matches = null; showAfter = type !== "original" || editing.html != null;
        draw();
      }
      function changeSpan(span) {
        const candidate = {...editing,...span};
        if (!validSpan(editorRows,candidate)) {statusText("시작·끝 문단과 글자 범위를 확인해 주세요.",true); return false;}
        if (editorRows.slice(candidate.start,candidate.end+1).some(row=>row.protected && !row.game)) {
          statusText("선택한 범위에 보호된 문단이 있어요. 제목·각주 밖의 본문을 드래그해 주세요.",true); return false;
        }
        if(showAfter && !sameSpan(span,editing) && !pendingDraft(editing,editBaseline,rangeInputs,matches)){
          startEdit(null,span,null,true);return true;
        }
        if (!overlaps(editing,candidate)) {
          // A separate passage starts its own example. Keep an unfinished
          // edit available through Back, and keep any committed record in place.
          rangeInputs=null;
          if (pendingDraft(editing,editBaseline,null,matches)) parkEditor();
          scanGeneration++;
          startEdit(null,span,null,false);
          statusText("선택한 원문으로 새 예시를 열었어요.");
          return true;
        }
        try {
          const resized=engine.range.resize(editorRows,editing,span);
          if (!same(editing,resized)) {
            delete resized.presetUndo;
            if (resized.html!=null) resized.html=window.BookieEditCode.format(resized.html);
          }
          editing=resized;
        }
        catch (e) { statusText(e.message,true); return false; }
        scanGeneration++;rangeInputs=null;searchFocus=null;validPreview=null;matches=null;draw();
        statusText("선택한 범위를 반영했어요.");return true;
      }
      const group = tag("div",null,"be-controls");
      group.append(field("효과 종류",optionList(Object.entries(types),editing.type,switchType,"효과 종류")));
      const start = tag("input"), end = tag("input");
      function number(node, index) {node.type = "number";node.min = 1; node.max = editorRows.length;node.value = index+1;}
      number(start,editing.start); number(end,editing.end);
      if (rangeInputs) {start.value=rangeInputs.start;end.value=rangeInputs.end;}
      start.oninput=end.oninput=()=>{
        rangeInputs=start.valueAsNumber===editing.start+1 && end.valueAsNumber===editing.end+1 ? null :
          {start:start.value,end:end.value};
        updateSaveButton();
      };
      group.append(field("시작 문단",start),field("끝 문단",end));
      group.append(button("문단 범위 반영",() => changeSpan({start:start.valueAsNumber-1,end:end.valueAsNumber-1,from:undefined,to:undefined})));
      const pick = button(showAfter ? "본문에서 범위 고르기" : "드래그한 범위 가져오기",() => {
        if (showAfter && frame.contentDocument?.getSelection()?.isCollapsed!==false) {beforeButton.click(); statusText("본문을 드래그한 뒤 범위를 가져와 주세요.");return;}
        try { changeSpan(chosenText()); } catch (e) {statusText(e.message,true);}
      });
      group.append(pick); side.append(group);
      const rangeTools = tag("div",null,"be-controls");
      const neighbors = records[chapter].map((item,index)=>({item,index}))
        .filter(({item,index})=>index !== original && item.type === editing.type && applied(item) && !overlaps(editing,item))
        .sort((a,b)=>a.item.start-b.item.start || (a.item.from || 0)-(b.item.from || 0));
      const before = neighbors.filter(({item})=>item.end <= editing.start).at(-1);
      const after = neighbors.find(({item})=>item.start >= editing.end);
      function rangeAction(action,peer) {
        try {
          const list = records[chapter];
          let parts;
          if (peer) parts = [engine.range.merge(editorRows,editing,peer.item)];
          else {
            if (showAfter) {
              beforeButton.click();
              statusText(action === "split" ? "적용 전 본문에서 나눌 위치에 커서를 놓고 다시 눌러 주세요." : "적용 전 본문에서 뺄 문단을 누르거나 구간을 드래그한 뒤 다시 눌러 주세요.");
              return;
            }
            const selection = engine.range.selection(frame.contentDocument,editorRows,action);
            parts = engine.range.edit(editorRows,editing,action,selection);
          }
          const removed = list.map((item,index)=>({item,index})).filter(({index})=>index === original || index === peer?.index);
          const remaining = list.filter(item=>!removed.some(part=>part.item===item));
          const id = crypto.randomUUID();
          const inserted = parts.map(c=>{
            const next = {...c,manual:true,reviewed:true,selected:editing.include !== false,rangeOp:id};
            delete next.include; delete next.batch; delete next.matchGroup; delete next.alternatives;
            delete next.presetUndo; delete next.presetGroup; delete next.presetExpanded;
            next.reason = action === "split" ? "직접 나눈 구간이에요." : action === "eject" ? "지문을 밖으로 뺀 구간이에요." : "직접 합친 구간이에요.";
            return next;
          });
          workingPreview(chapter,remaining.filter(applied).concat(inserted.map(c=>({...c,selected:true}))));
          const at = removed.length ? removed[0].index : remaining.length;
          remaining.splice(at,0,...inserted);
          rangeUndo = {id,chapter,original,draft:copy(editing),editBaseline,rangeInputs,removed:copy(removed),inserted:copy(inserted)};
          records[chapter] = remaining; active = inserted[0] || null; activeChapter = chapter;searchFocus=null;
          editing = null; original = null; matches = null; mode = "list"; showAfter = true;
          restoreEditor(); draw(); statusText(action === "split" ? "두 구간으로 나눴어요." : action === "eject" ? "선택한 내용을 지문으로 복원했어요." : "두 구간을 한 효과로 합쳤어요.");
        } catch (e) { statusText(e.message,true); }
      }
      for (const [action,label,peer] of [["split","여기서 나누기"],["eject","지문으로 빼기"],["previous","앞 구간과 합치기",before],["next","뒤 구간과 합치기",after]]) {
        const control = button(label,()=>rangeAction(action,peer));
        control.dataset.rangeAction = action;
        if (action === "previous" || action === "next") {
          control.disabled = !peer;
          if (peer) control.title = rangeLabel(peer.item) + " · " + editorRows[peer.item.start].text.slice(0,65);
        } else control.onpointerdown = e => { if (e.button === 0) e.preventDefault(); };
        rangeTools.append(control);
      }
      side.append(rangeTools);
      const include = tag("label",null,"be-check be-include"), includeBox = tag("input");
      includeBox.type = "checkbox"; includeBox.checked = editing.include !== false;
      includeBox.onchange = () => {editing.include = includeBox.checked;updateSaveButton();};
      include.append(includeBox,document.createTextNode("이 구간을 적용 대상에 포함")); side.append(include);
      const excerpt = sourceTextForRange(editorRows,editing);
      const sourceBox=tag("div",null,"be-excerpt");
      sourceBox.append(tag("strong",rangeLabel(editing)+" · 선택한 원문"),tag("p",excerpt,"be-preset-source"));
      side.append(sourceBox);
      if (editorRows.slice(editing.start,editing.end+1).some(row=>row.game)) {
        const permission = tag("label",null,"be-check");
        const replace = tag("input"); replace.type = "checkbox"; replace.checked = !!editing.replaceGame;
        replace.onchange = () => {editing.replaceGame = replace.checked; draw();};
        permission.append(replace,document.createTextNode("선택한 게임 효과를 교체")); side.append(permission);
      }
      if (editing.type === "board") {
        const roleSection = tag("details",null,"be-controls");
        roleSection.append(tag("summary","게시글 문단 역할"));
        const labels = [["category","게시판명"],["title","제목"],["author","작성자"],["body","본문"],["count","댓글 머리말"],["comment","댓글"],["reply","답글"],["reactions","반응"]];
        const inferred = engine.describe(editorRows,editing.start,editing.end,"board").roles || {};
        for (let index = editing.start; index <= editing.end; index++) {
          if (editorRows[index].blank) continue;
          const role = editing.roles?.[index] || inferred[index] || "body";
          const control = optionList(labels,role,value=>{
            try {
              editing = engine.range.setRole(editorRows,editing,index,value);
              matches = null; draw(); side.querySelector(".be-board-roles").open = true;
            } catch (e) { control.value = role; statusText(e.message,true); }
          },(index+1)+"문단 역할");
          control.dataset.roleRow = String(index);
          roleSection.append(field((index+1)+" · "+editorRows[index].text.slice(0,34),control));
        }
        roleSection.classList.add("be-board-roles"); side.append(roleSection);
      }
      if (editing.type === "chat") {
        const speakers = editing.speakers || {};
        const section = tag("div",null,"be-controls");
        const names = [...new Set(Object.values(speakers).filter(s=>!s.nameOnly && !s.header).map(s=>s.name || ""))];
        if (!names.length) names.push("");
        for (const name of names) {
          const labeled = Object.values(speakers).filter(s=>!s.nameOnly && !s.header && (s.name || "") === name);
          const direction = labeled.length && labeled.every(s => s.direction === labeled[0].direction) ? labeled[0].direction : "";
          const select = optionList([["","자동"],["left","상대 · 왼쪽"],["right","나 · 오른쪽"]],direction || "", value => {
            const auto = engine.describe(editorRows,editing.start,editing.end,editing.type).speakers || {};
            editing.directions = {...editing.directions};
            if (value) Object.defineProperty(editing.directions,name,{value,enumerable:true, configurable:true, writable:true});
            else delete editing.directions[name];
            editing.speakers ||= {};
            for (let idx = editing.start; idx <= editing.end; idx++) {
              const s = editing.speakers[idx] || auto[idx];
              if (s?.nameOnly || s?.header || !editorRows[idx].text.trim() || (s?.name || "") !== name) continue;
              if (!value && !auto[idx]) {delete editing.speakers[idx];continue;}
              editing.speakers[idx] = {...(s || {}),direction:value || auto[idx]?.direction};
            }
            delete editing.html; matches = null; draw();
          },"화자 방향");
          section.append(field((name || "이름 없는 메시지") + " 방향",select));
        }
        side.append(section);
      }
      const html = tag("textarea",null,"be-html"); html.spellcheck = false; html.setAttribute("aria-label","선택한 효과 HTML");
      let template = "";
      if (editing.html==null) {
        try { template = engine.markup(editorRows,editing); }
        catch(e) {statusText(e.message,true);}
      }
      html.value = editing.html ?? window.BookieEditCode.format(template);
      if (editing.html==null && editBaseline && editBaseline.generatedHtml==null && editState(editing)===editBaseline.state) {
        editBaseline.generatedHtml=html.value;
      }
      const feedback = tag("div",null,"be-code-feedback");
      feedback.setAttribute("aria-live","polite");
      const continuationNote=tag("p",null,"be-continuation-note");
      continuationNote.hidden=true;
      displayIssue = error => {
        feedback.replaceChildren();html.setAttribute("aria-invalid",String(!!error));
        continuationNote.hidden=true;
        delete html.dataset.errorLine;
        const gutter = side.querySelector(".be-code-gutter");
        gutter?.querySelector(".be-line-error")?.classList.remove("be-line-error");
        if (!error) {
          if (editing?.html) {
            const boundary=engine.continuation(editing.html);
            if (boundary.open.length || boundary.close.length) {
              const notes=[];
              if (boundary.close.length) notes.push("앞 구간에서 연 태그를 여기서 닫아요.");
              if (boundary.open.length) {
                const ends=boundary.open.slice().reverse().map(name=>"</"+name+">").join("");
                notes.push("아래 본문까지 이어져요. 끝낼 구간의 HTML에 "+ends+"를 넣으세요.");
              }
              continuationNote.textContent=notes.join(" "); continuationNote.hidden=false;
            }
          }
          return;
        }
        const pos=window.BookieEditCode.issue(html.value,error);
        feedback.append(tag("span",(error.message || String(error))+" 작성 중인 HTML은 그대로 반영할 수 있어요."));
        if(pos){
          html.dataset.errorLine=String(pos.line);
          gutter?.querySelector('[data-line="'+pos.line+'"]')?.classList.add("be-line-error");
          feedback.append(button(`${pos.line}행 ${pos.column}열로 이동`,()=>window.BookieEditCode.goto(html,pos)));
        }
      };
      html.oninput = () => {
        scanGeneration++;
        editing.html = html.value;
        matches = null;updateSaveButton();
        const results = side.querySelector(".be-matches"); if (results) results.remove();
        showAfter = true;pick.textContent="본문에서 범위 고르기";
        statusText("");loadPreview();
      };
      html.addEventListener("blur",event=>{
        if (event.relatedTarget?.closest(".be-format-tools") || html.closest(".be-field")?.matches(":has(.be-format-tools :active)")) return;
        if (!html.isConnected || !editing || editing.html !== html.value) return;
        const formatted=window.BookieEditCode.format(html.value);
        if (formatted !== html.value) {
          html.value=formatted;
          html.dispatchEvent(new Event("input"));
        }
      });
      if (window.BookieEffectCatalog && window.BookieEffectPresets) {
        function redrawPicker(next,after) {
          const scroll=side.scrollTop;
          editing=next; matches=null; showAfter=after; draw();
          side.scrollTop=scroll;
          side.querySelector('[aria-label="세부 구성"]')?.focus({preventScroll:true});
        }
        function applyPreset(entry,expanded) {
          try {
            const {start,end,from,to,replaceGame,include,presetUndo=[],alternatives,...draft}=editing;
            const raw={start,end,from,to,replaceGame,type:"original",preserveText:true};
            const built=window.BookieEffectPresets.build(entry,engine.markup(editorRows,raw));
            const next={...raw,include,alternatives,selected:true,html:window.BookieEditCode.format(built.html),
              preset:{group:entry.group,label:entry.label,manual:built.manual},presetExpanded:expanded};
            engine.markup(editorRows,next);
            next.presetUndo=[...presetUndo,{draft:copy({...draft,start,end,from,to,replaceGame,include,presetGroup:draft.preset?.group}),after:showAfter}];
            redrawPicker(next,true);
            return true;
          } catch(e) {statusText(e.message,true);return false;}
        }
        function undoPreset() {
          const history=editing.presetUndo.slice(),previous=history.pop();
          redrawPicker({...previous.draft,presetUndo:history,alternatives:editing.alternatives},previous.after);
        }
        side.append(presetPicker(editing,field,applyPreset,undoPreset));
      }
      const codeLabel=tag("div",null,"be-field");
      const codeHeading=tag("div",null,"be-code-heading"),caption=tag("label","효과 HTML");
      html.id="be-effect-html";caption.htmlFor=html.id;codeHeading.append(caption);
      if (window.BookieInlineFormat) codeHeading.append(formatTools(html,msg=>statusText(msg,true)));
      codeLabel.append(codeHeading,codeEditor(html));
      window.BookieEditCode.bindClosingTags?.(html,()=>{
        const stack=[];
        const earlier=records[chapter].filter((c,i)=>i!==original && applied(c) && (c.html ?? c.customHtml)!=null &&
          (c.end<editing.start || c.end===editing.start && (c.to ?? editorRows[c.end].text.length)<=(editing.from || 0)));
        earlier.sort((a,b)=>a.start-b.start || (a.from||0)-(b.from||0));
        for (const c of earlier) {
          let boundaries;
          try { boundaries=engine.continuation(c.html ?? c.customHtml); } catch { return []; }
          for (const name of boundaries.close) if (stack.pop()!==name) return [];
          stack.push(...boundaries.open);
        }
        return stack;
      });
      const arrange=button("코드 자동 정렬",()=>{
        try {
          engine.markup(editorRows,{...editing,html:html.value});
          html.value=window.BookieEditCode.format(html.value);html.dispatchEvent(new Event("input"));html.focus();
        } catch(e) {displayIssue(e);statusText(e.message,true);}
      });
      const controls=tag("div",null,"be-code-tools");controls.append(arrange);
      side.append(codeLabel,controls,feedback,continuationNote);
      function validateRange() {
        if (!validSpan(editorRows,editing)) {statusText("적용할 문단 범위를 확인해 주세요.",true); return false;}
        try {
          // Range and reference boundaries are fixed even when the manually
          // entered HTML is still being written. Validate its syntax at export.
          engine.markup(editorRows,{...editing,type:"original",html:null,customHtml:null});
          return true;
        } catch(e) {
          statusText(e.message || String(e),true);
          displayIssue(e);
          const pos=window.BookieEditCode.issue(html.value,e); if(pos) window.BookieEditCode.goto(html,pos);
          return false;
        }
      }
      let prior = original == null ? null : records[chapter][original];
      const previousGroup=prior && sameSpan(prior,editing) ? prior.matchGroup : null;
      // A group identifies the original approval. The per-application batch
      // token is cleared whenever the user independently edits or excludes a record.
      const groupMember=c=>!!previousGroup && c?.matchGroup===previousGroup;
      const canUpdateMember=c=>groupMember(c) && !!c.batch && applied(c);
      const existingMatch=(i,c)=>records[i].find(other=>sameSpan(other,c) && applied(other)) ||
        records[i].find(other=>same(other,c) || groupMember(other) && sameSpan(other,c));
      const invalidBatchOwner=new Map();
      let pairSearch=!!matches && !!engine.nestedXPair?.(editorRows,editing);
      const untouched=c=>c && !c.manual && !c.reviewed && !c.batch && !c.matchGroup && !c.conversionId && c.customHtml==null && !c.roleOverrides;
      function replacements(i,c,existing) {
        const replace=[];
        let crosses=false, protectedReason="",prefix=null;
        for (const other of records[i]) {
          if (!overlaps(c,other)) continue;
          if((c.pairExample ?? pairSearch) && other.autoGroup==="X" && applied(other)){
            const split=engine.splitAutoXPair(rows(i),other,c);
            if(split?.prefix){prefix={original:other,kept:split.prefix};continue;}
            if(split && other===existing)continue;
          }
          if (containsRange(i,c,other)) {
            if(applied(other) && containsRange(i,other,c)){
              const automaticRoom=other===existing && autoKey(other)==="chat" && !other.manual && !other.reviewed &&
                !other.batch && !other.matchGroup && !other.conversionId && other.customHtml==null && !other.roleOverrides;
              // Editing a complete automatic card can change the same field on
              // other automatic cards. An independently reviewed record stays protected.
              const autoStyle=other===existing && c.fromAutomatic && untouched(other);
              let finished=!automaticRoom && !autoStyle;
              if(canUpdateMember(other)){
                if(!invalidBatchOwner.has(i)){
                  try{engine.renderFinal(chapters[i].xhtml,records[i].filter(applied));invalidBatchOwner.set(i,null);}
                  catch(error){invalidBatchOwner.set(i,error.candidate);}
                }
                finished=invalidBatchOwner.get(i)!==other;
              }
              if(finished)protectedReason="이미 적용한 구간이에요.";
            }
            if(!selected(other) && (other.reviewed || other.manual) && !other.batch && !other.absorbed)protectedReason="직접 제외한 구간이에요.";
            if (other!==existing && applied(other)) replace.push(other);
          } else if (applied(other) || !selected(other) && (other.manual || other.reviewed) && !other.batch && !other.absorbed) crosses=true;
        }
        return {replace,crosses,protectedReason,prefix};
      }
      const draft={...editing,manual:true};
      const includedInDraft=c=>editing.composed && containsRange(chapter,editing,c);
      const intersecting = records[chapter].filter(c=>c!==prior && applied(c) && conflicts(chapter,c,draft) && !includedInDraft(c));
      if (records[chapter].some(c=>c!==prior && applied(c) && engine.canOverlay(editorRows,draft,c))) {
        side.append(tag("p","선택한 문단에 수기 HTML을 적용해요. 나머지 문단은 기존 자동 효과를 유지해요.","be-reason"));
      }
      let replaceOverlaps = false, overlapControl=null;
      if (intersecting.length) {
        const label = tag("label",null,"be-check"), box = tag("input");
        box.type = "checkbox"; box.onchange = () => {replaceOverlaps = box.checked;};
        label.append(box,document.createTextNode(`범위가 겹치는 기존 후보 ${intersecting.length}곳을 제외하고 반영`)); side.append(label);
        overlapControl=label;
      }
      // The comparison replaces both panes. Its return point belongs to the
      // example that opened it, independent of earlier edits parked by search.
      function examplePosition(){
        const {start,end,from,to}=editing;
        const spot=searchFocus?.chapter===chapter && searchFocus.span && overlaps(searchFocus.span,editing)
          ? searchFocus : {span:{start,end,from,to}};
        const doc=frame.contentDocument;
        const rect=doc && previewTarget(doc,editorRows,spot)?.getBoundingClientRect();
        let preview=null;
        if(rect && rect.bottom>=0 && rect.top<doc.defaultView.innerHeight)preview={...spot,y:rect.top};
        else if(doc?.body?.querySelector("[data-effect-row]"))preview=readingPosition(doc,editorRows);
        return {preview,side:side.scrollTop,scroll:html.scrollTop,height:html.style.height,
          start:html.selectionStart,end:html.selectionEnd,direction:html.selectionDirection};
      }
      function returnToExample(message){
        const view=comparisonPositions.get(matches)?.example;
        matches=null;
        resumePosition=view?.preview || null;
        draw();
        if(message)statusText(message);
        if(!view)return;
        const code=side.querySelector("textarea.be-html");
        if(view.height)code.style.height=view.height;
        code.setSelectionRange(view.start,view.end,view.direction);
        code.scrollTop=view.scroll;
        side.scrollTop=view.side;
      }
      function finishEditing(applyMatches) {
        if (!validateRange()) return;
        const next = {...editing,selected:editing.include !== false,manual:true};
        delete next.stopAtEffect;
        delete next.batch; delete next.batchStep; delete next.include; delete next.alternatives;
        delete next.presetUndo; delete next.presetGroup; delete next.presetExpanded;
        if (previousGroup) next.matchGroup=previousGroup;
        else delete next.matchGroup;
        if (!applyMatches) {
          const absorbed=records[chapter].filter(c=>c!==prior && applied(c) && includedInDraft(c));
          if(!replaceOverlaps && next.selected && records[chapter].some(c=>c!==prior && applied(c) && !absorbed.includes(c) && conflicts(chapter,next,c))){
            statusText("겹치는 후보가 이미 선택되어 있어요. 기존 후보를 제외하거나 범위를 조정해 주세요.",true);return;
          }
          if(next.selected)for(const c of absorbed){c.selected=false;c.absorbed=true;}
          if (next.selected && replaceOverlaps) for (const c of intersecting) {c.selected = false; delete c.batch;}
          if (original == null) original=records[chapter].length;
          records[chapter][original]=next;
          prior=next;active=next;activeChapter=chapter;
          editing={...editing,...copy(next)};
          delete editing.batch;delete editing.batchStep;
          editBaseline=draftBaseline(editing,html.value);
          if (next.selected && replaceOverlaps) {overlapControl?.remove();replaceOverlaps=false;}
          matches=null;showAfter=true;pick.textContent="본문에서 범위 고르기";
          updateSaveButton();refreshCount();loadPreview();statusText("이곳에 반영했어요. 계속 수정할 수 있어요.");
          return;
        }
        const targets=matches.filter(hit=>hit.checked);
        if (!targets.length || targets.some(hit=>hit.blocked || hit.unmapped)) return;
        if(targets.some(hit=>hit.editIssue))return statusText("기존 서식을 보존하도록 후보 HTML을 확인해 주세요.",true);
        const changes=[{i:chapter,c:next,existing:prior || existingMatch(chapter,next)},...targets.map(hit=>({i:hit.i,c:{...hit.c,manual:true,selected:true},hit,existing:existingMatch(hit.i,hit.c)}))];
        for (const change of changes) {
          const plan=replacements(change.i,change.c,change.existing);
          if(change.hit && plan.protectedReason)return statusText(plan.protectedReason,true);
          if (change.c.selected && plan.crosses) return statusText("선택 범위 밖까지 이어지는 기존 효과가 있어요. 범위를 확인해 주세요.",true);
          change.replace=change.c.selected ? plan.replace : [];
          if(change.c.selected && plan.prefix){
            change.prefix=plan.prefix;
            if(change.existing===plan.prefix.original)change.existing=null;
          }
          // Every candidate already contains the exact HTML used by its
          // preview, including any nested edits. Only the seed needs composing.
          if(change.replace.length && !change.hit && !next.composed){
            try{
              change.c.html=engine.retainEffects(rows(change.i),change.c,change.replace);
            }catch(error){return statusText(error.message,true);}
          }
        }
        const previous=[], batch=crypto.randomUUID(), matchGroup=previousGroup || batch;
        const span=({type,start,end,from,to})=>({type,start,end,from,to});
        for (const {i,c,existing,replace,prefix} of changes) {
          const owner=span(c);
          if(prefix){
            const step=previous.length;
            previous.push({i,batch,step,before:copy(prefix.original),after:span(prefix.kept),owner});
            records[i][records[i].indexOf(prefix.original)]={...prefix.kept,batch,batchStep:step};
          }
          for (const other of replace) {
            const step=previous.length;
            previous.push({i,batch,step,before:copy(other),after:span(other),owner});
            Object.assign(other,{selected:false,batch,batchStep:step});
          }
          const step=previous.length;
          previous.push({i,batch,step,before:existing ? copy(existing) : null,after:owner,owner});
          delete c.fromAutomatic;delete c.pairExample;
          Object.assign(c,{batch,batchStep:step,matchGroup});
          if (existing) records[i][records[i].indexOf(existing)]=c;
          else records[i].push(c);
        }
        batchUndo=previous;examples=[];
        const added=targets.length;
        // Continue editing the committed seed. A later local edit must update
        // this record, even when the seed was a new selection in the manuscript.
        original=records[chapter].indexOf(next);
        active=next;activeChapter=chapter;
        editing={...editing,...copy(next)};
        editBaseline=draftBaseline(editing);rangeInputs=null;
        showAfter=true;
        returnToExample(`예시와 같은 구성 ${added}곳에 반영했어요.`);
      }
      async function findMatches(previousList=null) {
        if (!validateRange()) return;
        try {
          const searchDraft=editing,stopAtEffect=!!editing.stopAtEffect;
          const results = [];
          const more=examples.filter(v=>v.i!==chapter || !sameSpan(v.c,editing));
          if(more.some(v=>v.i===chapter && overlaps(v.c,editing)))
            return statusText("현재 구간이 추가한 예시의 일부와 겹쳐요. 범위를 조정하거나 예시를 빼 주세요.",true);
          // A second selection may just illustrate another shape. Try the
          // first design on its own text before asking for another manual edit.
          if(more.length && !prior && !editing.composed && editing.type==="original" && !editing.preset &&
             (editing.html==null || html.value===window.BookieEditCode.format(engine.markup(editorRows,{...editing,html:null,customHtml:null})))){
            let fitted;
            for(const v of more){
              const src=rows(v.i);
              const found=engine.similar(editorRows,v.c,src,chapters[chapter].raw,{raw:chapters[v.i].raw}).find(h=>sameSpan(h,editing));
              const candidate=found || {...editing,type:v.c.type};
              const code=found?.html || engine.transfer(src,v.c,editorRows,candidate);
              if(!code)continue;
              const model=engine.exampleModel(src,v.c);
              if(model.audit(editorRows,candidate,code))continue;
              const distance=model.score(editorRows,candidate);
              if(!fitted || fitted.distance>distance)fitted={code,distance};
            }
            if(!fitted)return statusText("추가한 서식을 이 원문에 연결하기 어려워요. 현재 예시의 HTML을 한 번 지정해 주세요.",true);
            editing.html=html.value=window.BookieEditCode.format(fitted.code);showAfter=true;
          }
          pairSearch=!!engine.nestedXPair?.(editorRows,editing);
          const specs=[{i:chapter,c:editing},...more].map(({i,c},n)=>{
            const src=rows(i),raw=chapters[i].raw;
            const post=engine.sourcePosts?.(src).find(p=>p.left===c.start && p.right===c.end);
            if(post && !(c.from>0) && (c.to==null || c.to===src[c.end].text.length))c.sharedFrame=true;
            const pair=!!engine.nestedXPair?.(src,c);
            const detected=engine.detect(src,raw).find(d=>d.start===c.start && d.end===c.end &&
              (d.from??0)===(c.from??0) && (d.to??src[d.end].text.length)===(c.to??src[c.end].text.length));
            const currentPattern=!pair && engine.appliedPattern(src,c,records[i].filter(applied));
            const base=records[i].find(r=>sameSpan(c,r)&&applied(r));
            let before;
            if(base && (c.composed || n || base===prior)){
              try {before=window.BookieEditCode.format(engine.markup(src,base));}catch{}
            }
            const model=engine.exampleModel?.(src,c,before);
            return {src,seed:c,idx:i,raw,pair,detected,currentPattern,model,base};
          });
          const revisiting=!pairSearch && previousGroup && records.some(group=>group.some(c=>c!==prior && groupMember(c)));
          function collect(i,spec,exampleIndex,pool) {
            const {src,seed,idx,raw,pair,detected,currentPattern,model,base}=spec;
            const items=rows(i), existingEffects=records[i].filter(applied);
            let hits=engine.similar(items,seed,src,chapters[i].raw,{sourceType:detected?.type,raw}) || [];
            if(currentPattern){
              const composed=currentPattern(items,existingEffects).filter(c=>!hits.some(h=>h.targetAccounts && overlaps(h,c)));
              hits=[...hits.filter(c=>!composed.some(other=>overlaps(other,c))),...composed].sort((a,b)=>a.start-b.start || a.end-b.end);
            }
            // On a second pass any member can be the example, even when its
            // particular text wouldn't rediscover every previously approved span.
            if (!exampleIndex && revisiting && editing.html!=null && !stopAtEffect) {
              for (const member of records[i].filter(groupMember)) {
                if (member===prior || hits.some(c=>sameSpan(c,member))) continue;
                const {start,end,from,to,replaceGame}=member;
                const c={start,end,from,to,replaceGame,type:editing.type,selected:true,preserveText:true,
                  ...engine.describe(rows(i),start,end,editing.type)};
                c.html=engine.transfer(editorRows,editing,rows(i),c);
                if (c.html!=null && editing.preset) c.preset={...editing.preset};
                for (let j=hits.length-1;j>=0;j--) if (overlaps(hits[j],member)) hits.splice(j,1);
                hits.push(c);
              }
              hits.sort((a,b)=>a.start-b.start || (a.from || 0)-(b.from || 0));
            }
            // A saved example is also a real candidate with its own checkbox.
            if(exampleIndex && idx===i){
              hits=hits.filter(hit=>!overlaps(hit,seed));
              hits.push({...seed,selected:true});
              hits.sort((a,b)=>a.start-b.start || (a.from || 0)-(b.from || 0));
            }
            let previous=null;
            for (let c of hits) {
              const anchor=!!exampleIndex && i===idx && sameSpan(c,seed);
              if(previous && !anchor && overlaps(previous,c))continue;
              if (i === chapter && overlaps(c,editing)) continue;
              if(stopAtEffect && !anchor){
                const barrier=existingEffects.filter(other=>overlaps(c,other)).sort((a,b)=>a.start-b.start || (a.from??0)-(b.from??0))[0];
                if(barrier){
                  const prefix=engine.beforeEffect(items,c,barrier);
                  if(!prefix)c={...c,contextIssue:"시작 위치에 이미 적용한 효과가 있어요."};
                  else {
                    c={...prefix,...engine.describe(items,prefix.start,prefix.end,seed.type)};
                    if(seed.html!=null || seed.customHtml!=null)c.html=engine.transfer(src,seed,items,c);
                  }
                }
              }
              const existing = existingMatch(i,c);
              previous=c;
              if(more.length)c.pairExample=pair;
              let appliedChange=false,styleIssue="";
              if(existing && applied(existing) && untouched(existing) && !c.contextIssue && !stopAtEffect){
                if(anchor)c.fromAutomatic=true;
                else if(model?.style && base && autoKey(base)===autoKey(existing)){
                  const originalHtml=engine.markup(items,existing);
                  const styled=model.style(originalHtml);
                  if(styled.html){
                    c.html=styled.html;c.selected=true;c.fromAutomatic=true;
                    appliedChange=true;
                    delete c.transferIssue;delete c.blockedReason;
                  }else styleIssue=styled.issue;
                }
              }
              const plan=replacements(i,c,existing);
              const current = records[i].find(other=>applied(other) && conflicts(i,other,{...c,manual:true}));
              let blocked=styleIssue || plan.protectedReason || (plan.crosses ? "기존 효과가 이 후보의 범위 밖까지 이어져요." : "") || c.contextIssue || "";
              let layoutLabel="",baseHtml,unmapped=false;
              if (!blocked && (c.blockedReason || c.transferIssue || seed.html!=null && c.html==null)) {
                try {
                  if (c.html==null) {
                    const layout=engine.matchLayout(src,seed,items,c);
                    c.html=layout.html;layoutLabel=layout.label;unmapped=!!layout.unmapped;
                  }
                  c.selected=true;
                  delete c.transferIssue;delete c.blockedReason;
                } catch(err) { blocked=err.message; }
              }
              // Audit the result, not merely the fact that transfer returned HTML.
              // A failed layout gets a second, independent template pass.
              if(!blocked && !appliedChange && !anchor && model && seed.html!=null){
                try {
                  let issue=unmapped ? layoutLabel : model.audit(items,c,c.html);
                  if(issue){
                    const alternate=engine.matchLayout(src,seed,items,c);
                    if(!alternate.unmapped && !model.audit(items,c,alternate.html)){
                      c.html=alternate.html;unmapped=false;layoutLabel=alternate.label;
                    }else{
                      unmapped=true;layoutLabel=issue;
                    }
                  }
                } catch(error){unmapped=true;layoutLabel=error.message;}
              }
              if(!blocked && !unmapped && plan.replace.length && !(anchor && c.composed)){
                try{baseHtml=c.html ?? engine.markup(rows(i),c);c.html=engine.retainEffects(rows(i),{...c,html:baseHtml},plan.replace);
                  layoutLabel="먼저 반영한 서식을 포함해요.";
                }catch(error){blocked=error.message;}
              }
              if(!blocked && !unmapped && baseHtml!=null && model){
                const problem=model.audit(items,c,c.html,true);
                if(problem){unmapped=true;layoutLabel=problem;}
              }
              if(appliedChange)layoutLabel="변경한 서식만 반영해요.";
              if(!blocked && more.length)layoutLabel=(anchor?"직접 추가한 예시":"예시 "+(exampleIndex || specs.length))+(layoutLabel?" · "+layoutLabel:"");
              pool.push({i,c,blocked,current,layoutLabel,baseHtml,unmapped,
                ...(more.length?{anchor,exampleIndex,exampleNumber:exampleIndex||specs.length,distance:model.score(items,c)}:{}),
                checked: !blocked && !unmapped && selected(c)});
            }
          };
          const inspect = i => {
            ensureDetected(i);
            const pool=[];
            specs.forEach((spec,n)=>collect(i,spec,n,pool));
            for(const hit of (more.length?engine.mergeExamples(pool,overlaps):pool))results.push(hit);
          };
          // Small books can show the comparison immediately. Large books
          // yield between chapters so focusing the search field interrupts.
          if (chapters.length<=8) chapters.forEach((_,i)=>inspect(i));
          else if (!await scanChapters(inspect)) return;
          if(editing!==searchDraft || !!editing.stopAtEffect!==stopAtEffect)return;
          if (previousList) {
            const old=new Map(previousList.map(hit=>[cardKey(hit.i,hit.c),hit]));
            for (const hit of results) {
              const was=old.get(cardKey(hit.i,hit.c));
              if (!was) continue;
              if (hit.blocked) continue;
              if (was.repairDraft?.trim()) {
                hit.baseHtml=was.repairDraft;hit.c.html=was.repairDraft;hit.layoutLabel="후보별 수정 서식";hit.layoutEdited=true;hit.unmapped=false;
              } else if ((was.layoutLabel || was.repairable && !was.blocked) && was.c.html!=null) {
                let edited=was.layoutEdited || was.repairable || was.layoutLabel==="후보별 수정 서식";
                if (!edited && outdatedMatches.has(previousList) && (outdatedMatches.get(previousList) ?? 0)<5 &&
                    was.layoutEdited==null && was.c.html!==hit.c.html) {
                  try { edited=was.c.html!==engine.matchLayout(editorRows,editing,rows(hit.i),hit.c,true).html; }
                  catch { edited=true; }
                }
                if (edited) {hit.c.html=was.c.html;hit.baseHtml=was.baseHtml ?? was.c.html;hit.layoutLabel="후보별 수정 서식";hit.layoutEdited=true;hit.unmapped=false;}
              }
              if (!hit.unmapped && !was.unmapped && (!was.blocked || was.repairable)) hit.checked=was.checked;
              if(was.variant!=null && hit.variants && hit.layoutEdited){
                const pos=hit.variants.findIndex(v=>v.number===was.variants?.[was.variant]?.number);
                if(pos>=0){hit.variant=pos;hit.review=false;}
              }
              if(hit.baseHtml!=null && hit.layoutEdited){
                try{
                  const nested=replacements(hit.i,hit.c,existingMatch(hit.i,hit.c)).replace;
                  if(nested.length)hit.c.html=engine.retainEffects(rows(hit.i),{...hit.c,html:hit.baseHtml},nested);
                }
                catch(error){hit.blocked=error.message;hit.checked=false;}
              }
            }
            const state=comparisonPositions.get(previousList);
            if (state) {
              const last=previousList[state.displayed?.[0]];
              const index=last ? results.findIndex(hit=>hit.i===last.i && same(hit.c,last.c)) : -1;
              comparisonPositions.set(results,{...state,displayed:index<0 ? [] : [index]});
            }
          } else {
            comparisonPositions.set(results,{example:examplePosition()});
          }
          matches = results;
          draw(); statusText(`같은 구성 ${matches.length}곳을 찾았어요.`);
        } catch (e) { statusText(e.message,true); }
      }
      function boundaryOption(onChange){
        const box=tag("input"),label=tag("label",null,"be-check be-stop-at-effect");
        box.type="checkbox";box.checked=!!editing.stopAtEffect;
        box.onchange=()=>{scanGeneration++;editing.stopAtEffect=box.checked;onChange?.();};
        label.append(box,document.createTextNode("기존 효과 직전에서 멈춤"));
        label.title="켜면 후보 안에서 처음 만나는 기존 효과 앞까지만 적용해요. 끄면 먼저 꾸민 부분도 기존 HTML 그대로 포함해요.";
        return label;
      }
      const actions = tag("div",null,"be-actions");
      const addExample=button("예시 추가",()=>{
        if(!validateRange())return;
        const c=copy({...editing,html:html.value});
        if(c.include===false)return statusText("제외한 구간은 예시로 추가할 수 없어요.",true);
        if(c.type==="original" && !editing.composed && !prior && !editing.preset &&
            c.html===window.BookieEditCode.format(engine.markup(editorRows,{...c,html:null,customHtml:null})))
          return statusText("예시에 적용할 서식을 먼저 지정해 주세요.",true);
        for(const k of ["presetUndo","alternatives","stopAtEffect","include","batch","batchStep","matchGroup"])delete c[k];
        const samePlace=examples.findIndex(v=>chapter===v.i && sameSpan(c,v.c));
        if(examples.some((v,n)=>n!==samePlace && chapter===v.i && overlaps(c,v.c)))
          return statusText("추가한 예시의 일부와 겹쳐요. 다른 구간을 선택해 주세요.",true);
        const entry={i:chapter,c};
        if(samePlace<0)examples.push(entry);else examples[samePlace]=entry;
        scanGeneration++;editing=null;original=null;matches=null;active=null;mode="list";showAfter=false;
        validPreview=null;editBaseline=null;rangeInputs=null;
        draw();statusText("예시 "+examples.length+"개를 담았어요. 다음 구간을 드래그해 예시를 지정한 뒤 ‘같은 구성 찾기’를 누르세요.");
      });
      addExample.title="현재 원문과 서식을 보관하고 다른 예시를 이어서 지정합니다. 반영 전까지 원고는 그대로입니다.";
      if(engine.exampleModel)actions.append(addExample);
      actions.append(button("이곳만 반영",() => finishEditing(false),"be-primary"),button("같은 구성 찾기",()=>findMatches()),boundaryOption(),button("수정 취소",leaveEdit)); side.append(actions);
      if (matches) {
        if (outdatedMatches.has(matches)) {
          const old=matches;
          queueMicrotask(()=>{if (dialog.isConnected && matches===old) void findMatches(old);});
        }
        const chapterName = i => chapters[i].title || (i+1)+"회";
        const results = tag("section",null,"be-matches be-comparison-list");
        const back = button("‹ 예시 수정",()=>returnToExample(),"be-back");
        backBar.append(back);
        const selectable=hit=>!hit.blocked && !hit.unmapped;
        const boxes=new Map(), resultsHeading=tag("h3");
        const all=tag("input"); all.type="checkbox";
        const allLabel=tag("label",null,"be-check be-match-all");
        allLabel.append(all,document.createTextNode("전체 선택"));
        const limit=boundaryOption(async()=>{
          const old=matches,draft=editing,on=!!editing.stopAtEffect;
          results.inert=true;
          try{await findMatches(old);}
          finally{
            if(matches===old && editing===draft){editing.stopAtEffect=!on;limit.querySelector("input").checked=!on;}
            results.inert=false;
          }
        });
        backBar.append(allLabel,limit);
        const batchButton = button("",()=>{
          if(!matches.some(selectable)){
            returnToExample("새로 반영할 구간이 없어 기존 서식을 유지했어요.");return;
          }
          finishEditing(true);
        },"be-primary");
        function countChecked() {
          const available=matches.filter(selectable);
          const count = available.filter(hit=>hit.checked).length;
          const uncertain=matches.filter(hit=>!hit.blocked && (hit.unmapped || hit.review && !hit.checked)).length;
          resultsHeading.textContent="같은 구성 "+matches.length+"곳 · 적용 가능 "+available.length+"곳"+(uncertain?" · 서식 확인 "+uncertain+"곳":"");
          all.disabled=!matches.length;
          all.checked=count>0 && count===available.length;
          all.indeterminate=count>0 && count<available.length;
          batchButton.textContent = available.length ? `선택한 ${count}곳에 반영` : "기존 서식 유지";
          batchButton.disabled = !!available.length && !count;
        }
        all.onchange=()=>{
          for (const hit of matches) hit.checked=selectable(hit) && all.checked;
          for (const [hit,box] of boxes) box.checked=hit.checked;
          countChecked();showTarget(displayed);
        };
        const list = tag("div",null,"be-match-list"), applyBar = tag("div",null,"be-match-actions");
        applyBar.append(batchButton);
        const skipped=tag("details",null,"be-skipped");
        const protectedCount=matches.filter(hit=>hit.blocked).length;
        skipped.append(tag("summary","전체 선택에서 제외한 "+protectedCount+"곳"));
        results.append(backBar,resultsHeading,list);
        if(protectedCount)results.append(skipped);
        results.append(applyBar);
        side.replaceChildren(results);
        const preview = frame.parentElement;
        const comparison = tag("section",null,"be-comparison be-compare-card");
        comparison.setAttribute("aria-label","후보 미리보기");
        preview.replaceChildren(comparison);
        const inspectButtons = new Map();
        const state=comparisonPositions.get(matches) || {};
        comparisonPositions.set(matches,state);
        let displayed=null;
        function showTarget(hit) {
          displayed=hit;
          state.displayed=hit ? [matches.indexOf(hit)] : [];
          comparison.replaceChildren();
          for (const [item,inspect] of inspectButtons) inspect.setAttribute("aria-pressed",String(item===hit));
          if (!hit) {
            comparison.append(tag("p","다른 구간에서 같은 구성을 찾지 못했어요.","be-reason"));return;
          }
          const {i,c}=hit, items=rows(i);
          const heading=tag("header"), label=tag("strong","효과 적용 미리보기");
          heading.append(label,tag("span",chapterName(i)+" · "+rangeLabel(c)));
          comparison.append(heading);
          if (hit.blocked) comparison.append(tag("p",hit.blocked,"be-reason"));
          try {
            // Compose the same chapter state as a batch apply. For inspection
            // also include the focused candidate, independently of its checkbox.
            let candidates=records[i].filter(applied);
            function previewChange(candidate,existing) {
              const plan=replacements(i,candidate,existing);
              const removed=new Set([...plan.replace,existing]);
              if(plan.prefix)removed.add(plan.prefix.original);
              candidates=candidates.filter(item=>!removed.has(item));
              if(plan.prefix)candidates.push(plan.prefix.kept);
              candidates.push({...candidate,selected:true,manual:true});
            }
            if (i===chapter) {
              if (editing.include!==false) previewChange(editing,prior);
              else candidates=candidates.filter(item=>item!==prior);
            }
            for (const other of matches) {
              if (other.i===i && other!==hit && other.checked && !other.blocked) {
                previewChange(other.c,existingMatch(i,other.c));
              }
            }
            const transferable=selectable(hit);
            if (transferable) previewChange(c,existingMatch(i,c));
            const result=workingPreview(i,candidates);
            const issue=result.issues.find(({candidate})=>same(candidate,c));
            if (!transferable || issue) label.textContent=hit.blocked && !issue?"현재 적용 상태 · 전체 선택 제외":"효과 미리보기 불가 · 현재 문맥";
            if(hit.unmapped)label.textContent="서식 연결 필요 · 현재 적용 상태";
            if (issue) comparison.append(tag("p",issue.error.message,"be-reason"));
            const raw=c.html ?? c.customHtml;
            if (raw!=null) {
              const boundary=issue ? null : engine.continuation(raw);
              if (issue || boundary.open.length || boundary.close.length) {
                const details=tag("details",null,"be-snippet");
                details.append(tag("summary","적용할 HTML"),tag("pre",raw));comparison.append(details);
              }
            }
            const iframe=tag("iframe",null,"be-compare-frame");
            iframe.setAttribute("sandbox","allow-same-origin");
            iframe.title=label.textContent+" · "+chapterName(i)+" · "+rangeLabel(c);
            iframe.onload=()=>{
              const doc=iframe.contentDocument,view=doc?.defaultView;
              if (!iframe.isConnected || !view) return;
              doc.addEventListener("click",e=>{if (e.target.closest?.("a")) e.preventDefault();});
              const focus=doc.querySelector("[data-be-active]");
              if (!focus) return;
              // Keep the whole chapter and its CSS sibling relationships.
              // Start three readable paragraphs earlier, keeping the effect on
              // screen even when the preceding paragraphs are especially long.
              let first=c.start, count=0;
              while (first>0 && count<3) if (!items[--first].blank) count++;
              const before=previewTarget(doc,items,{span:{start:first,end:first}});
              const top=focus.getBoundingClientRect().top;
              const offset=Math.max(0,Math.min(top-(before?.getBoundingClientRect().top ?? top),view.innerHeight*0.45));
              view.scrollTo(0,view.scrollY+top-offset-12);
            };
            iframe.srcdoc=frameHtml(styleWords(result.xhtml),css,resources,{...c,selected:true},chapters[i]);
            comparison.append(iframe);
          } catch(err) {
            label.textContent="효과 미리보기 불가";
            comparison.append(tag("p",err.message,"be-reason"));
          }
        }
        const restored=matches[state.displayed?.[0]];
        showTarget(restored || matches.find(hit=>!hit.blocked) || matches[0]);
        let shown = 0;
        function moreMatches(size=80) {
          const limit = Math.min(matches.length,shown+size);
          for (; shown<limit; shown++) {
            const hit = matches[shown], item = tag("div",null,"be-match");
            item.dataset.beCard=cardKey(hit.i,hit.c);
            const box = tag("input"); box.type = "checkbox"; box.checked = hit.checked; box.disabled = !selectable(hit);
            boxes.set(hit,box);
            const heading = chapterName(hit.i)+" · "+rangeLabel(hit.c)+(hit.c.stoppedAtEffect?" · 기존 효과 직전":"");
            box.setAttribute("aria-label",heading+" 일괄 반영");
            item.append(box,tag("strong",heading));
            box.onchange = () => {hit.checked=box.checked;countChecked();showTarget(hit);};
            item.append(tag("p",sourceTextForRange(rows(hit.i),hit.c),"be-match-source"));
            if (hit.blocked) item.append(tag("small",hit.blocked,"be-reason"));
            if (hit.layoutLabel) {
              const evidence=tag("small",hit.layoutLabel,hit.unmapped||hit.review?"be-check-result":"be-evidence");
              item.append(evidence);
              const details=tag("details",null,"be-match-repair"), code=tag("textarea");
              code.setAttribute("aria-label",heading+" 후보 HTML");
              code.value=hit.c.html;
              if(hit.variants?.length>1){
                const choose=optionList(hit.variants.map((v,k)=>[String(k),"예시 "+v.number]),String(hit.variant ?? 0),value=>{
                  hit.variant=Number(value);
                  const v=hit.variants[hit.variant];
                  hit.c.html=code.value=v.html;hit.baseHtml=v.baseHtml;
                  hit.layoutEdited=true;hit.review=false;hit.editIssue=null;
                  code.setCustomValidity("");
                  evidence.textContent=hit.layoutLabel="예시 "+v.number+" 선택";
                  box.checked=hit.checked=true;
                  countChecked();showTarget(hit);
                },heading+" 적용 예시");
                item.append(choose);
              }
              details.append(tag("summary","이 후보의 HTML 수정"),code);
              details.ontoggle=()=>{if (details.open && details.isConnected) showTarget(hit);};
              code.oninput=()=>{
                hit.layoutEdited=true;hit.review=false;
                const nested=replacements(hit.i,hit.c,existingMatch(hit.i,hit.c)).replace;
                if(nested.length){
                  try{
                    const layout={...hit.c,html:code.value};
                    hit.c.html=engine.retainEffects(rows(hit.i),layout,nested);
                    hit.baseHtml=code.value;code.setCustomValidity("");hit.editIssue=null;
                  }catch(error){code.setCustomValidity(error.message);hit.editIssue=error.message;}
                }else hit.c.html=code.value;
                if(hit.unmapped && code.value.trim() && !hit.editIssue){
                  hit.unmapped=false;hit.checked=true;box.disabled=false;box.checked=true;
                  evidence.textContent=hit.layoutLabel="후보별 수정 서식";countChecked();
                }
                showTarget(hit);if(hit.editIssue)statusText(hit.editIssue,true);
              };
              item.append(details);
            }
            const inspect = button("결과 보기",()=>showTarget(hit));
            inspect.setAttribute("aria-pressed",String(displayed===hit)); inspectButtons.set(hit,inspect);
            item.addEventListener("click",e=>{
              if (!e.target.closest("input,button,details")) showTarget(hit);
            });
            item.append(inspect); (hit.blocked?skipped:list).append(item);
          }
          if (shown<matches.length) {
            const more = button("후보 더 보기",()=>{more.remove();moreMatches();});
            more.classList.add("be-more-matches");
            list.append(more);
          }
        }
        moreMatches(Math.max(80,state.shown || 0)); countChecked();restorePanel(side,state);
      }
    }
    const result = new Promise(resolve=>{done=resolve;});
    initial(); dialog.showModal(); return result;
  }
  window.BookieEffectEditor = {open};
})();
