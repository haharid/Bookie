// All editions opened in the same Chrome/Edge profile use this database.
// Book drafts and generated CSS files are deliberately stored elsewhere.
(() => {
  "use strict";
  const databaseName="bookie.user-effect-templates";
  const objectStore="preferences", recordKey="defaults";
  const backupType="bookie-effect-templates";
  const keyOf=({group,label})=>JSON.stringify([group,label]);
  const builtin=(group,label)=>window.BookieEffectCatalog.groups[group]?.find?.(entry=>entry.label===label);
  const views=new WeakMap(), entryCache=new Map();
  let database=null, opening=null, channel=null, error=null;
  let current={revision:0,entries:new Map(),preferences:[]};
  const storageError=()=>Error("사용자 서식 저장소를 열 수 없어요. 같은 브라우저 프로필에서 사이트 데이터 저장 권한을 확인해 주세요.");

  function connect() {
    if (database) return Promise.resolve(database);
    if (!opening) opening=new Promise((resolve,reject)=>{
      const request=indexedDB.open(databaseName,1);
      request.onupgradeneeded=()=>request.result.createObjectStore(objectStore);
      request.onerror=()=>reject(storageError());
      request.onsuccess=()=>{
        database=request.result;
        database.onversionchange=()=>{database.close();database=null;};
        resolve(database);
      };
    }).finally(()=>{opening=null;});
    return opening;
  }

  function readRecord(record) {
    if (record===undefined) return {revision:0,entries:new Map(),preferences:[]};
    if (!record || !Number.isSafeInteger(record.revision) || record.revision<0 || !Array.isArray(record.templates)) {
      throw Error("저장된 사용자 서식의 형식을 확인해 주세요.");
    }
    const entries=new Map();
    for (const item of record.templates) {
      if (!item || typeof item.group!=="string" || typeof item.label!=="string" ||
          typeof item.source!=="string" || (item.baseline!=null && typeof item.baseline!=="string") ||
          (item.baseLabel!=null && (typeof item.baseLabel!=="string" ||
            !["manual","default","prefix"].includes(item.mode) || typeof item.prefix!=="string")) ||
          entries.has(keyOf(item))) throw Error("저장된 사용자 서식을 읽을 수 없어요.");
      entries.set(keyOf(item),item);
    }
    const preferences=record.preferences ?? [];
    if (!Array.isArray(preferences)) throw storageError();
    return {revision:record.revision,entries,preferences};
  }

  const sourceOf=(state,entry)=>state.entries.get(keyOf(entry))?.source ?? null;
  const baselineOf=(state,entry)=>state.entries.get(keyOf(entry))?.baseline ?? null;
  const displayName=(state,entry)=>state.preferences.find(p=>p.group===entry.group && p.kind==="name" && p.key===entry.label)?.value || entry.label;
  function autoDefault(state,group,scope="all") {
    const pick=state.preferences.find(p=>p.group===group && p.kind==="default" && p.key===scope);
    return !pick ? null : builtin(group,pick.value) || view(state).variants(group).find(e=>e.label===pick.value) || null;
  }
  function view(state) {
    let result=views.get(state);
    if (result) return result;
    const byGroup=new Map(), byBase=new Map(), prefixes=[];
    for (const def of state.entries.values()) {
      if (!def.baseLabel) continue;
      const base=builtin(def.group,def.baseLabel);
      if (!base) continue;
      // Stable identity keeps unsaved example edits open across unrelated saves.
      const key=keyOf(def);
      let entry=entryCache.get(key);
      if (!entry || entry.baseLabel!==def.baseLabel || entry.mode!==def.mode || entry.prefix!==def.prefix) {
        entry=Object.freeze({...base,label:def.label,baseLabel:def.baseLabel,mode:def.mode,prefix:def.prefix});
        entryCache.set(key,entry);
      }
      if (!byGroup.has(def.group)) byGroup.set(def.group,[]);
      byGroup.get(def.group).push(entry);
      if (def.mode==="manual") continue;
      const parent=keyOf(base);
      if (!byBase.has(parent)) byBase.set(parent,{prefixes:[],fallback:null});
      if (def.mode==="default") byBase.get(parent).fallback=entry;
      else {byBase.get(parent).prefixes.push(entry);prefixes.push(entry);}
    }
    for (const choices of byBase.values()) choices.prefixes.sort((a,b)=>b.prefix.length-a.prefix.length);
    result=Object.freeze({revision:String(state.revision),
      autoDefault:(group,scope)=>autoDefault(state,group,scope),get:entry=>sourceOf(state,entry),baseline:entry=>baselineOf(state,entry),
      variants:group=>(byGroup.get(group) || []).slice(),prefixVariants:()=>prefixes.slice(),
      hasAutomatic:entry=>byBase.has(keyOf(entry)),
      choose(entry,sourceLines=[]) {
        const choices=byBase.get(keyOf(entry));
        if (!choices) return entry;
        if (!choices.prefixes.length) return choices.fallback;
        const lines=typeof sourceLines==="string" ? sourceLines.split(/\r?\n/) : sourceLines;
        let match=null;
        for (const source of lines) {
          const line=source.trimStart();
          const candidate=choices.prefixes.find(v=>line.startsWith(v.prefix));
          // On equal specificity the first marked source line wins, even
          // after importing the same settings in a different file order.
          if (candidate && (!match || candidate.prefix.length>match.prefix.length)) match=candidate;
        }
        return match || choices.fallback || entry;
      }
    });
    views.set(state,result);return result;
  }
  const snapshot=()=>view(current);
  function accept(next) {
    if (next.revision>=current.revision) current=next;
    error=null;
  }

  async function refresh() {
    const db=await connect();
    const next=await new Promise((resolve,reject)=>{
      const tx=db.transaction(objectStore,"readonly");
      const request=tx.objectStore(objectStore).get(recordKey);
      tx.onabort=()=>reject(storageError());
      tx.oncomplete=()=>{
        try {resolve(readRecord(request.result));} catch(e) {reject(e);}
      };
    });
    accept(next);
  }
  function sync() {return refresh().catch(e=>{error=e instanceof Error ? e : storageError();});}

  // One read/write transaction reads the latest settings and merges just the
  // requested variants. IndexedDB serializes competing writers across tabs.
  async function commit(update) {
    const db=await connect();
    const next=await new Promise((resolve,reject)=>{
      const tx=db.transaction(objectStore,"readwrite");
      const store=tx.objectStore(objectStore);
      const request=store.get(recordKey);
      let state,problem;
      request.onsuccess=()=>{
        try {
          state=readRecord(request.result);
          if (update(state.entries,state.preferences)) {
            state.revision++;
            store.put({revision:state.revision,templates:[...state.entries.values()],preferences:state.preferences},recordKey);
          }
        } catch(e) {problem=e;tx.abort();}
      };
      tx.onabort=()=>reject(problem || Error("사용자 서식을 저장할 수 없어요. 저장 공간과 브라우저의 사이트 데이터 설정을 확인해 주세요."));
      tx.oncomplete=()=>resolve(state);
    });
    accept(next);
    channel?.postMessage(next.revision);
  }

  function checkLayout(entry,source,baseline) {
    const found=builtin(entry.group,entry.baseLabel ?? entry.label);
    if (!found) throw Error("이 버전에 없는 예문 구성이에요. "+entry.group+" · "+entry.label);
    if (source===null) return null;
    const stock=baseline ?? window.BookieEffectCatalog.exampleMarkup(found);
    if (typeof source!=="string" || typeof stock!=="string") throw Error("예문 HTML과 원문 필드를 확인해 주세요.");
    window.BookieUserTemplate.validate(found,source,stock);
    return stock;
  }
  function conflict(entry) {
    throw Error(entry.group+" · "+entry.label+" 서식이 다른 창에서 바뀌었어요. 예문을 다시 열어 확인해 주세요.");
  }
  function rule(mode="manual",value="") {
    if (!["manual","default","prefix"].includes(mode)) throw Error("새 구성의 적용 방식을 골라 주세요.");
    if (mode!=="prefix") return {mode,prefix:""};
    if (typeof value!=="string" || !value.trim() || /[\r\n]/.test(value)) throw Error("원문 한 줄의 시작 표식을 입력해 주세요.");
    return {mode,prefix:value.trim()};
  }
  function checkName(group,name) {
    if (typeof name!=="string" || !name.trim() || /[\r\n]/.test(name)) throw Error("새 구성의 이름을 입력해 주세요.");
    const label=name.trim();
    if (builtin(group,label)) throw Error("같은 이름의 제공 구성이 있어요. 다른 이름을 입력해 주세요.");
    return label;
  }
  function family(a,b) {return a.group===b.group && a.baseLabel===b.baseLabel;}
  function defaultLabel(entries,def) {
    for (const item of entries.values()) if (item.mode==="default" && family(item,def)) return item.label;
    return null;
  }
  function installRule(entries,def,expectedDefault) {
    if (def.mode==="manual") return;
    for (const item of entries.values()) {
      if (!family(item,def) || item.label===def.label) continue;
      if (def.mode==="prefix" && item.mode==="prefix" && item.prefix===def.prefix) {
        throw Error("이 원문 시작 표식은 ‘"+item.label+"’ 구성에서 사용하고 있어요.");
      }
      if (def.mode==="default" && item.mode==="default") {
        if (item.label!==expectedDefault) conflict(def);
        entries.set(keyOf(item),{...item,mode:"manual",prefix:""});
      }
    }
  }
  async function write(update) {
    try {await commit(update);} catch(e) {await sync();throw e;}
  }
  async function set(entry,source,expected,baseMarkup) {
    await ready;
    const key=keyOf(entry), original=current.entries.get(key);
    const def=original?.baseLabel ? original : entry;
    if (entry.baseLabel && !original?.baseLabel) conflict(entry);
    // Resetting the copied design keeps its name and recognition rule.
    if (source===null && def.baseLabel) {
      const base=builtin(def.group,def.baseLabel);
      if (!base) throw Error("이 구성의 기준 예문을 찾을 수 없어요.");
      baseMarkup=window.BookieEffectCatalog.exampleMarkup(base);
      source=window.BookieUserTemplate.source(base,baseMarkup);
    }
    const expectedBase=baselineOf(current,entry);
    const baseline=checkLayout(def,source,baseMarkup===undefined ? expectedBase : baseMarkup);
    if (expected===undefined) expected=sourceOf(current,entry);
    await write(entries=>{
      const prior=entries.get(key);
      if (prior?.baseLabel!==original?.baseLabel) conflict(entry);
      if ((prior?.source ?? null)===source && (prior?.baseline ?? null)===baseline) return false;
      if ((prior?.source ?? null)!==expected || (prior?.baseline ?? null)!==expectedBase) conflict(entry);
      if (source===null) entries.delete(key);
      else entries.set(key,{...prior,group:entry.group,label:entry.label,source,baseline});
      return true;
    });
  }
  async function createVariant(entry,options) {
    await ready;
    const group=entry.group, baseLabel=entry.baseLabel ?? entry.label;
    const base=builtin(group,baseLabel);
    if (!base) throw Error("복사할 기준 예문을 찾을 수 없어요.");
    const label=checkName(group,options.label), supplied=sourceOf(current,entry);
    const oldBase=options.baseline===undefined ? baselineOf(current,entry) : options.baseline;
    const source=options.source ?? supplied ?? window.BookieUserTemplate.source(base,oldBase);
    const baseline=checkLayout(base,source,oldBase);
    const def={group,label,baseLabel,...rule(options.mode,options.prefix),source,baseline};
    const expectedDefault=defaultLabel(current.entries,def);
    await write((entries,prefs)=>{
      if (entries.has(keyOf(def)) || prefs.some(p=>p.kind==="name" && p.group===group && p.value===label)) throw Error("같은 이름의 구성이 있어요. 다른 이름을 입력해 주세요.");
      installRule(entries,def,expectedDefault);
      entries.set(keyOf(def),def);return true;
    });
    return view(current).variants(group).find(item=>item.label===label);
  }
  async function setRule(entry,options) {
    await ready;
    const key=keyOf(entry), previous=current.entries.get(key);
    if (!previous?.baseLabel) throw Error("새로 저장한 구성의 적용 방식을 변경할 수 있어요.");
    const changes=rule(options.mode,options.prefix), expectedDefault=defaultLabel(current.entries,previous);
    await write(entries=>{
      const prior=entries.get(key);
      if (!prior || prior.baseLabel!==previous.baseLabel) conflict(entry);
      if (prior.mode===changes.mode && prior.prefix===changes.prefix) return false;
      if (prior.mode!==(entry.mode ?? previous.mode) || prior.prefix!==(entry.prefix ?? previous.prefix)) conflict(entry);
      const def={...prior,...changes};
      installRule(entries,def,expectedDefault);entries.set(key,def);return true;
    });
    return view(current).variants(entry.group).find(item=>item.label===entry.label);
  }

  function updatePreference(entries,prefs,item) {
    const {group,kind,key,value}=item || {};
    if (typeof group!=="string" || typeof key!=="string" || typeof value!=="string" || value!==value.trim() || /[\r\n]/.test(value))
      throw Error("구성 이름과 기본 설정을 확인해 주세요.");
    const labels=(window.BookieEffectCatalog.groups[group] || []).map(e=>e.label);
    for (const entry of entries.values()) if(entry.group===group && entry.baseLabel) labels.push(entry.label);
    if (kind==="name") {
      if (!labels.includes(key)) throw Error("이름을 변경할 구성을 찾을 수 없어요.");
      if (value && labels.some(label=>label!==key && (label===value || displayName({preferences:prefs},{group,label})===value)))
        throw Error("이 효과에 같은 이름의 구성이 있어요.");
    } else if (kind!=="default" || !(key==="all" || group==="문자" && ["in","out"].includes(key)) || value && !labels.includes(value)) {
      throw Error("자동 탐지 기본으로 사용할 구성을 확인해 주세요.");
    }
    const i=prefs.findIndex(p=>p.group===group && p.kind===kind && p.key===key);
    if ((prefs[i]?.value || "")===value) return false;
    if (i!==-1) prefs.splice(i,1);
    if (value) prefs.push({group,kind,key,value});
    return true;
  }
  async function preference(group,kind,key,value) {
    await ready;
    await write((entries,prefs)=>updatePreference(entries,prefs,{group,kind,key,value}));
  }
  async function rename(entry,name) {
    const value=name.trim();
    if (!value) throw Error("구성 이름을 입력해 주세요.");
    return preference(entry.group,"name",entry.label,value===entry.label ? "" : value);
  }
  async function setAutoDefault(group,scope,entry) {
    await ready;
    await write((entries,prefs)=>{
      let changed=updatePreference(entries,prefs,{group,kind:"default",key:scope,value:entry?.label || ""});
      if (entry && group==="문자" && scope==="all") {
        for (const key of ["in","out"]) {
          if (updatePreference(entries,prefs,{group,kind:"default",key,value:""})) changed=true;
        }
      }
      return changed;
    });
  }
  function exportJSON() {
    if (error) throw error;
    const templates=[...current.entries.values()];
    return JSON.stringify({type:backupType,version:current.preferences.length ? 3 : templates.some(item=>item.baseLabel) ? 2 : 1,templates,...(current.preferences.length && {preferences:current.preferences})},null,2);
  }
  function sameDefinition(a,b) {
    return a===b || !!a && !!b && a.source===b.source && a.baseline===b.baseline &&
      a.baseLabel===b.baseLabel && a.mode===b.mode && a.prefix===b.prefix;
  }
  async function importJSON(text) {
    await ready;
    let data;
    try {data=JSON.parse(text.replace(/^\uFEFF/,""));} catch {throw Error("북키 사용자 서식 JSON 파일을 확인해 주세요.");}
    if (data?.type!==backupType || ![1,2,3].includes(data.version) || !Array.isArray(data.templates)) throw Error("북키 사용자 서식 백업 파일을 선택해 주세요.");
    const preferences=data.version===3 ? data.preferences : [];
    if (!Array.isArray(preferences)) throw Error("백업 파일의 구성 설정을 확인해 주세요.");
    const changes=[],seen=new Set(),defaults=new Set();
    for (const item of data.templates) {
      if (!item || typeof item.group!=="string" || typeof item.label!=="string" || typeof item.source!=="string") {
        throw Error("백업 파일의 구성 이름과 예문 HTML을 확인해 주세요.");
      }
      let def={group:item.group,label:item.label,source:item.source};
      if (item.baseLabel!=null) {
        if (data.version<2 || typeof item.baseLabel!=="string" || !item.baseLabel) throw Error("백업 파일의 기준 구성 이름을 확인해 주세요.");
        def={...def,label:checkName(item.group,item.label),baseLabel:item.baseLabel,...rule(item.mode,item.prefix)};
      }
      def.baseline=checkLayout(def,def.source,item.baseline);
      const key=keyOf(def), parent=JSON.stringify([def.group,def.baseLabel]);
      if (seen.has(key)) throw Error("백업 파일에 같은 구성이 두 번 들어 있어요. "+item.group+" · "+item.label);
      if (def.mode==="default" && defaults.has(parent)) throw Error("같은 기준 구성의 자동 기본값이 백업 파일에 두 개 있어요.");
      if (def.mode==="default") defaults.add(parent);
      seen.add(key);
      changes.push({key,def,expected:current.entries.get(key),expectedDefault:defaultLabel(current.entries,def)});
    }
    await write((entries,prefs)=>{
      let changed=false;
      for (const {key,def,expected} of changes) {
        const prior=entries.get(key);
        if (sameDefinition(def,prior)) continue;
        if (!sameDefinition(expected,prior)) conflict(def);
        if (prior && prior.baseLabel!==def.baseLabel) throw Error("같은 이름으로 다른 기준 예문을 사용하는 구성이 있어요. "+def.label);
        entries.set(key,def);changed=true;
      }
      // Validate the merged set, allowing a backup to exchange two prefix
      // rules without ever leaving half the import committed.
      for (const {def,expectedDefault} of changes) if (def.baseLabel) installRule(entries,def,expectedDefault);
      // Remove imported keys before validation so a backup may swap two names.
      const savedPrefs=prefs.slice();
      for (const p of preferences) {
        const idx=prefs.findIndex(item=>item.key===p.key && item.kind===p.kind && item.group===p.group);
        if (idx!==-1) prefs.splice(idx,1);
      }
      for (const p of preferences) updatePreference(entries,prefs,p);
      return changed || JSON.stringify(savedPrefs)!==JSON.stringify(prefs);
    });
    return changes.length+preferences.length;
  }

  try {
    channel=new BroadcastChannel(databaseName);
    channel.onmessage=event=>{if (event.data!==current.revision) sync();};
  } catch {}
  window.addEventListener("focus",sync);
  window.addEventListener("pageshow",event=>{if(event.persisted) sync();});
  const ready=sync();
  window.BookieTemplateStore={ready,get:entry=>sourceOf(current,entry),baseline:entry=>baselineOf(current,entry),snapshot,set,exportJSON,importJSON,
    variants:group=>view(current).variants(group),prefixVariants:()=>view(current).prefixVariants(),
    choose:(entry,lines)=>view(current).choose(entry,lines),hasAutomatic:entry=>view(current).hasAutomatic(entry),
    createVariant,setRule,rename,displayName:entry=>displayName(current,entry),autoDefault:(group,scope)=>autoDefault(current,group,scope),
    setAutoDefault,
    get revision(){return String(current.revision);},get error(){return error;}};
})();
