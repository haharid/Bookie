// The editor works one TOC entry at a time, even when several entries share an EPUB file.
const BookieEffectExport = (() => {
  function bodyParts(xhtml) {
    const open = /<body\b[^>]*>/i.exec(xhtml);
    const end = xhtml.lastIndexOf("</body>");
    if (!open || end < open.index) throw new Error("회차 본문을 열 수 없어요.");
    const start = open.index + open[0].length;
    return {head:xhtml.slice(0,start), body:xhtml.slice(start,end), tail:xhtml.slice(end)};
  }

  function prepare(files, entries) {
    const chapters = [];
    const byFile = new Map();
    for (const entry of entries) {
      if (!byFile.has(entry.filename)) byFile.set(entry.filename,[]);
      byFile.get(entry.filename).push(entry);
    }
    const ranges = files.map(file => {
      const {head,body,tail} = bodyParts(file.xhtml);
      const headings = [...body.matchAll(/<h1(?:\s+id="ch\d+")?>/g)];
      const first = chapters.length;
      const expected = byFile.get(file.filename) || [];
      if (headings.length !== expected.length) throw new Error("회차 제목과 목차 수가 달라요.");
      for (let i=0; i<headings.length; i++) {
        const start = i === 0 ? 0 : headings[i].index;
        const end = headings[i+1]?.index ?? body.length;
        chapters.push({...expected[i], xhtml:head + body.slice(start,end) + tail});
      }
      return {file,head,tail,first,count:expected.length};
    });
    return {chapters, assemble(output) {
      if (!Array.isArray(output) || output.length !== chapters.length) throw new Error("저장할 회차가 누락됐어요.");
      return ranges.map(({file,head,tail,first,count}) => {
        const pieces = output.slice(first,first+count);
        if (pieces.every((piece,i) => piece === chapters[first+i].xhtml)) return file;
        const parts=pieces.map(bodyParts),glyphCss=window.BookieEffects?.glyphCss;
        // Multiple TOC entries share the original file head. A later entry may
        // introduce the stylesheet for its platform logo and control symbols.
        const styledHead=glyphCss && parts.find(part=>part.head.includes(glyphCss))?.head;
        const xhtml = (styledHead || head) + parts.map(part=>part.body).join("") + tail;
        checkChapter(file.xhtml,xhtml,chapters[first].title);
        return {...file,xhtml};
      });
    }};
  }

  function checkChapter(original,edited,title) {
    const parse = s => new DOMParser().parseFromString(s,"application/xhtml+xml");
    const doc = parse(edited);
    if (doc.querySelector("parsererror")) throw new Error(title + "의 효과 HTML을 확인해 주세요.");
    const previous = parse(original);
    const count = (nodes,attr) => {
      const counts = new Map();
      for (const node of nodes) {
        const value = node.getAttribute(attr);
        counts.set(value,(counts.get(value) || 0) + 1);
      }
      return counts;
    };
    const ids = count(doc.querySelectorAll("[id]"),"id");
    const oldIds = count(previous.querySelectorAll("[id]"),"id");
    for (const [id,n] of ids) {
      if (n > Math.max(1,oldIds.get(id) || 0)) throw new Error(title + "에 중복 ID가 있어요: " + id);
    }
    for (const id of oldIds.keys()) {
      if (!ids.has(id)) throw new Error(title + "의 연결 대상이 사라졌어요: " + id);
    }
    const links = count(doc.querySelectorAll("a[href]"),"href");
    for (const [href,n] of count(previous.querySelectorAll("a[href]"),"href")) {
      if ((links.get(href) || 0) < n) throw new Error(title + "의 기존 링크를 확인해 주세요: " + href);
    }
  }

  async function key(chapters,title,author,css) {
    const bytes = new TextEncoder().encode(JSON.stringify([title,author,css,chapters.map(c=>[c.filename,c.xhtml,c.raw])]));
    const digest = await crypto.subtle.digest("SHA-256",bytes);
    return Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,"0")).join("");
  }

  async function validateNewLinks(zip,original,edited) {
    const changed = edited.filter((file,i) => file.xhtml !== original[i].xhtml);
    if (!changed.length) return;
    const parse = value => new DOMParser().parseFromString(value,"application/xhtml+xml");
    const sources = new Map(edited.map(file => [file.filename,file.xhtml]));
    const documents = new Map();
    const idsIn = async path => {
      if (!documents.has(path)) {
        const text = sources.get(path) ?? await zip.file("OEBPS/" + path).async("string");
        documents.set(path,new Set(Array.from(parse(text).querySelectorAll("[id]"),el => el.id)));
      }
      return documents.get(path);
    };
    for (const [i,file] of edited.entries()) {
      if (file.xhtml === original[i].xhtml) continue;
      const references = text => {
        const doc = parse(text);
        return Array.from(doc.querySelectorAll("body [href],body [src]"),el => el.getAttribute("href") ?? el.getAttribute("src"));
      };
      const previous = new Set(references(original[i].xhtml));
      for (const ref of new Set(references(file.xhtml))) {
        if (previous.has(ref)) continue;
        const url = new URL(ref,"https://bookie.invalid/OEBPS/" + file.filename);
        const path = decodeURIComponent(url.pathname.slice("/OEBPS/".length));
        if (url.origin !== "https://bookie.invalid" || !url.pathname.startsWith("/OEBPS/") ||
            !zip.file("OEBPS/" + path) || (url.hash && !(await idsIn(path)).has(decodeURIComponent(url.hash.slice(1))))) {
          throw new Error(file.filename + "에서 연결 대상을 찾을 수 없어요: " + ref);
        }
      }
    }
  }
  return {prepare,key,validateNewLinks};
})();
