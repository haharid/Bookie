// Bookie 4.0.118 — session-scoped TOC exclusions and read-only source previews.
(function(){
  const excluded=new Map();
  const expanded=new Set();
  const pages=new Map();
  const pageSize=200;
  const tocPageSize=500;
  let tocPage=0;
  let exclusionsOpen=false;

  function sourceApi(){return window.BookieEditableFrontPreview;}
  function refAt(index){return sourceApi()?.tocRefFromCombinedIndex(index);}
  function keyAt(index,prefix=false){
    const ref=refAt(index);
    return ref ? (prefix ? "prefix:" : "chapter:")+ref.refKey : "";
  }
  function isExcluded(index){
    const ref=refAt(index);
    return !!ref && excluded.has(ref.refKey);
  }
  function rememberExcluded(index){
    const ref=refAt(index);
    if(ref && selectedIndexes.includes(index)) excluded.set(ref.refKey,ref);
  }
  function forgetExcluded(index){
    const ref=refAt(index);
    if(ref) excluded.delete(ref.refKey);
  }
  function currentExclusions(){
    const api=sourceApi();
    return [...excluded.values()].map(ref=>({
      ...ref,index:api?.combinedIndexFromTocRef(ref)
    })).filter(ref=>Number.isInteger(ref.index) && String(lines[ref.index] || "").trim())
      .sort((a,b)=>a.index-b.index);
  }
  function reset(){
    excluded.clear();expanded.clear();pages.clear();exclusionsOpen=false;
    tocPage=0;
  }
  function add(index){
    if(!Number.isInteger(index) || !String(lines[index] || "").trim() || !refAt(index)) return;
    forgetExcluded(index);
    sourceApi().addSingleTocLine(index);
  }

  // A removed first heading has no earlier chapter to carry its body in the EPUB.
  function checkExportCoverage(){
    const files=sourceApi()?.getTocSourceFiles() || [];
    const uncovered=currentExclusions().filter(ref=>{
      const file=files.find(item=>item.key===ref.key);
      return file && !selectedIndexes.some(index=>index>=file.start && index<=ref.index);
    });
    if(!uncovered.length) return true;
    const names=[...new Set(uncovered.map(ref=>ref.fileName))].join(", ");
    const message=`제외한 첫 목차의 본문이 빠질 수 있어 EPUB 생성을 멈췄어요.\n${names}\n‘제외한 목차’에서 복원하거나, ‘목차 앞 본문 보기’에서 본문 시작 줄을 목차로 추가해 주세요.`;
    const panel=document.getElementById("tocPanel");
    const arrow=document.getElementById("tocArrow");
    if(panel) panel.classList.remove("closed");
    if(arrow) arrow.textContent="▾";
    exclusionsOpen=true;
    renderToc();
    if(typeof log==="function") log(message);
    alert(message);
    return false;
  }

  function tocWindow(){
    tocPage=Math.min(tocPage,Math.max(0,Math.ceil(selectedIndexes.length/tocPageSize)-1));
    return {start:tocPage*tocPageSize,end:Math.min((tocPage+1)*tocPageSize,selectedIndexes.length)};
  }
  function tocPagingHtml(){
    if(selectedIndexes.length<=tocPageSize) return "";
    const range=tocWindow();
    return `<div class="tocBodyPaging">
      <button type="button" ${range.start===0 ? "disabled" : ""} onclick="BookieTocReview.changeTocPage(-1)">이전 목차</button>
      <span>${range.start+1}–${range.end} / ${selectedIndexes.length}개</span>
      <button type="button" ${range.end===selectedIndexes.length ? "disabled" : ""} onclick="BookieTocReview.changeTocPage(1)">다음 목차</button></div>`;
  }
  function changeTocPage(direction){
    tocPage=Math.max(0,tocPage+direction);
    renderToc();
    document.getElementById("tocPreview").scrollTop=0;
  }

  // Source order and source-file boundaries apply even after TOC drag reordering.
  function bodyRange(index,prefix=false){
    const file=sourceApi()?.getTocSourceFiles().find(item=>index>=item.start && index<item.end);
    if(!file) return null;
    let end=file.end;
    for(const selected of selectedIndexes){
      if((prefix ? selected>=index : selected>index) && selected<end) end=selected;
    }
    const merged=!prefix && typeof getTitleSubtitleMergeAt==="function" ? getTitleSubtitleMergeAt(index) : null;
    const start=prefix ? index : (merged ? merged.subtitleIndex+1 : index+1);
    return {start:Math.min(start,end),end,file};
  }
  function previewHtml(index,prefix=false,label="본문 보기"){
    const key=keyAt(index,prefix);
    return `<details id="toc-${prefix ? "prefix" : "body"}-${index}" class="tocBodyPreview${prefix ? "" : " tocInlineBody"}" data-review-start="${index}" data-review-prefix="${prefix ? 1 : 0}"
      ${expanded.has(key) ? "open" : ""} ontoggle="BookieTocReview.toggleBody(this)">
      <summary${prefix ? "" : " hidden"}>${esc(label)}</summary><div class="tocBodyContent"></div></details>`;
  }
  function bodyButtonHtml(index){
    const open=expanded.has(keyAt(index));
    return `<button type="button" class="tocBodyToggle" id="toc-body-toggle-${index}"
      aria-controls="toc-body-${index}" aria-expanded="${open}"
      onclick="BookieTocReview.toggleFromButton(this)">${open ? "본문 접기" : "본문 보기"}</button>`;
  }
  function toggleFromButton(button){
    const details=document.getElementById(button.getAttribute("aria-controls"));
    if(!details) return;
    details.open=!details.open;
    toggleBody(details);
  }
  function beforeHtml(){
    let html="";
    const entries=currentExclusions();
    if(entries.length){
      html+=`<details class="tocExcluded" ${exclusionsOpen ? "open" : ""}
        ontoggle="BookieTocReview.toggleExclusions(this)">
        <summary>제외한 목차 (${entries.length})</summary>
        <p class="tocReviewHint">자동으로 다시 추가하지 않아요. 복원하면 제외 기록도 해제돼요.<br>제외 기록은 현재 작업에서만 기억하며, 전체 초기화·페이지 새로고침 시 지워져요.</p>
        <div class="tocExcludedList">`;
      for(const ref of entries){
        html+=`<div class="tocExcludedRow"><div><span class="tocExcludedTitle">${esc(lines[ref.index])}</span>
          <small>${esc(ref.fileName || "")} · ${ref.sourceIndex+1}번째 줄</small></div>
          <button type="button" onclick="BookieTocReview.add(${ref.index})">복원</button></div>`;
      }
      html+="</div></details>";
    }
    for(const file of sourceApi()?.getTocSourceFiles() || []){
      if(file.start>=file.end) continue;
      const range=bodyRange(file.start,true);
      if(range && range.end>range.start && lines.slice(range.start,range.end).some(line=>String(line).trim())){
        html+=previewHtml(file.start,true,`목차 앞 본문 보기 · ${file.fileName}`);
      }
    }
    return html;
  }
  function renderBody(details){
    const index=Number(details.dataset.reviewStart);
    const prefix=details.dataset.reviewPrefix==="1";
    const content=details.querySelector(".tocBodyContent");
    const range=bodyRange(index,prefix);
    if(!content || !range) return;
    const key=keyAt(index,prefix);
    const total=range.end-range.start;
    const maxPage=Math.max(0,Math.ceil(total/pageSize)-1);
    const page=Math.min(pages.get(key) || 0,maxPage);
    pages.set(key,page);
    const start=range.start+page*pageSize;
    const end=Math.min(start+pageSize,range.end);
    let html=`<p class="tocReviewHint">${esc(range.file.fileName)} · 본문 줄 오른쪽에서 목차로 추가할 수 있어요.</p>`;
    html+='<div class="tocBodyLines">';
    if(!total) html+='<p class="tocReviewHint">이 목차 다음에 본문이 없어요.</p>';
    for(let i=start;i<end;i++){
      const line=String(lines[i] || "");
      if(!line.trim()){
        html+='<div class="tocBodyBlank" aria-hidden="true"></div>';
        continue;
      }
      const ref=refAt(i);
      html+=`<div class="tocBodyLine" data-body-line="${i}">
        <span class="tocBodyNumber">${ref ? ref.sourceIndex+1 : i+1}</span>
        <span class="tocBodyText">${esc(line)}</span>
        <button type="button" onclick="BookieTocReview.add(${i})">${isExcluded(i) ? "목차로 복원" : "목차로 추가"}</button></div>`;
    }
    html+="</div>";
    if(total>pageSize){
      html+=`<div class="tocBodyPaging">
        <button type="button" ${page===0 ? "disabled" : ""} onclick="BookieTocReview.changePage(this,-1)">이전 ${pageSize}줄</button>
        <span>${page+1} / ${maxPage+1}</span>
        <button type="button" ${page===maxPage ? "disabled" : ""} onclick="BookieTocReview.changePage(this,1)">다음 ${pageSize}줄</button></div>`;
    }
    content.innerHTML=html;
  }
  function toggleBody(details){
    // Ignore queued toggle events from nodes replaced by renderToc().
    if(!details.isConnected) return;
    const key=keyAt(Number(details.dataset.reviewStart),details.dataset.reviewPrefix==="1");
    if(details.open){expanded.add(key);renderBody(details);}
    else expanded.delete(key);
    if(details.dataset.reviewPrefix!=="1"){
      const button=document.getElementById(`toc-body-toggle-${details.dataset.reviewStart}`);
      if(button){
        button.setAttribute("aria-expanded",String(details.open));
        button.textContent=details.open ? "본문 접기" : "본문 보기";
      }
    }
  }
  function changePage(button,direction){
    const details=button.closest(".tocBodyPreview");
    if(!details) return;
    const key=keyAt(Number(details.dataset.reviewStart),details.dataset.reviewPrefix==="1");
    pages.set(key,Math.max(0,(pages.get(key) || 0)+direction));
    renderBody(details);
  }
  function afterRender(box){
    box.querySelectorAll(".tocBodyPreview[open]").forEach(renderBody);
  }

  window.BookieTocReview={
    isExcluded,rememberExcluded,forgetExcluded,currentExclusions,reset,add,
    checkExportCoverage,tocWindow,tocPagingHtml,changeTocPage,
    sourceLoaded(){tocPage=0;},
    bodyRange,previewHtml,beforeHtml,afterRender,toggleBody,changePage,
    bodyButtonHtml,toggleFromButton,
    toggleExclusions(details){if(details.isConnected) exclusionsOpen=details.open;}
  };
})();
