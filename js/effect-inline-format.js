// Edit raw XHTML at text-node boundaries so tags, attributes and references keep
// their original spelling. The enclosing fragment may still be open in a draft.
(() => {
  "use strict";
  const tags={bold:"strong",italic:"em",underline:"u"};
  const equivalents={bold:["b","strong"],italic:["i","em"],underline:["u"]};
  const opaque=new Set(["script","style","head","textarea","svg","math"]);
  const nonPhrasing=new Set(["table","thead","tbody","tfoot","tr","ol","ul"]);
  const entity=/&(?:#\d+|#x[\da-f]+|[\p{L}_:][\p{L}\p{N}_.:-]*);/giu;

  function appearance(command,value) {
    if (Object.hasOwn(tags,command)) {
      const name=tags[command];
      return {open:"<"+name+">",close:"</"+name+">",names:equivalents[command]};
    }
    let property;
    value=String(value ?? "").trim();
    if (command==="color") {
      if (!/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(value)) throw Error("적용할 글자색을 선택해 주세요.");
      property="color";
    } else if (command==="size") {
      const size=/^(\d*\.?\d+)(px|pt|em|rem|%)?$/i.exec(value);
      if (!size || !Number.isFinite(Number(size[1])) || Number(size[1])<=0) throw Error("글자 크기에 0보다 큰 값을 입력해 주세요.");
      value=size[1]+(size[2] || "px").toLowerCase();
      property="font-size";
    } else throw Error("적용할 글자 서식을 선택해 주세요.");
    return {open:'<span style="'+property+': '+value+'">',close:"</span>",property};
  }

  function splitsCharacter(source,i) {
    const left=source.charCodeAt(i-1),right=source.charCodeAt(i);
    return left>=0xd800 && left<=0xdbff && right>=0xdc00 && right<=0xdfff;
  }

  function apply(source,start,end,command,value) {
    if (!Number.isInteger(start) || !Number.isInteger(end) || start<0 || end>source.length || start>=end) {
      throw Error("효과 HTML에서 서식을 적용할 본문을 먼저 드래그해 주세요.");
    }
    if (splitsCharacter(source,start) || splitsCharacter(source,end)) throw Error("문자 전체를 선택해 주세요.");
    const style=appearance(command,value), stack=[], runs=[];
    function selectText(from,to,cdata=false) {
      const lo=Math.max(start,from),hi=Math.min(end,to);
      if (lo>=hi || stack.some(t=>opaque.has(t.name)) || nonPhrasing.has(stack.at(-1)?.name)) return;
      const selected=source.slice(lo,hi);
      // Keep spaces in a paragraph (including spaces between inline elements).
      // Leave indentation between block elements outside the formatting.
      const onlyLayoutSpace=/^[\t\n\r ]+$/;
      if (onlyLayoutSpace.test(selected) && onlyLayoutSpace.test(source.slice(from,to)) &&
          !stack.some(t=>/^(?:p|h[1-6]|span|em|i|strong|b|u|a|code|pre|td|th|li|rt)$/.test(t.name))) return;
      if (!cdata && (from<lo || hi<to)) {
        for (const m of source.slice(from,to).matchAll(entity)) {
          const left=from+m.index,right=left+m[0].length;
          if (left<lo && lo<right || left<hi && hi<right) throw Error("문자 참조는 &부터 ;까지 함께 선택해 주세요.");
        }
      }
      const parent=stack.at(-1);
      let replaceFrom=lo,open=style.open,close=style.close;
      if (style.names?.some(name=>stack.some(t=>t.name===name))) {
        open=""; close="";
      } else if (style.property && parent?.name==="span") {
        const original=source.slice(parent.start,parent.end);
        if (original===open) {open="";close="";}
        else if (!cdata && parent.end===lo && source.startsWith("</span>",hi) &&
                 new RegExp('^<span style="'+style.property+': [^";]+">$').test(original)) {
          // A complete previously styled run can change size or color without
          // accumulating relative sizes or touching an unselected sibling.
          replaceFrom=parent.start;close="";
        }
      }
      if (cdata && open) {open="]]>"+open+"<![CDATA[";close="]]>"+close+"<![CDATA[";}
      runs.push({replaceFrom,lo,hi,open,close});
    }
    let cursor=0;
    for (const token of window.BookieEditCode.markupTokens(source)) {
      selectText(cursor,token.start);
      if (token.start>=end) {cursor=end;break;}
      if (token.kind==="cdata" && token.complete) selectText(token.start+9,token.end-3,true);
      if (token.kind==="open" && token.complete && !token.selfClosing) stack.push(token);
      if (token.kind==="close" && token.complete) {
        const i=stack.findLastIndex(t=>t.name===token.name);
        if (i>=0) stack.length=i;
      }
      cursor=token.end;
      if (cursor>=end) break;
    }
    selectText(cursor,source.length);
    if (!runs.length) throw Error("효과 HTML에서 태그 사이의 본문 글자를 선택해 주세요.");
    let output="",at=0,first,last;
    for (const run of runs) {
      output+=source.slice(at,run.replaceFrom)+run.open;
      first ??= output.length;
      output+=source.slice(run.lo,run.hi);
      last=output.length;
      output+=run.close;
      at=run.hi;
    }
    return {value:output+source.slice(at),start:first,end:last};
  }
  window.BookieInlineFormat={apply};
})();
