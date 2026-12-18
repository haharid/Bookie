// Bookie 3.4.2 - Paragraph Engine v2
// Keeps the existing Stable paragraph HTML output while splitting the logic into small reusable rules.

const BookieParagraphEngine = {
  normalizeParagraphGapValue(value){
    const number = Number(value);
    return Number.isFinite(number) && number >= 2 ? Math.floor(number) : 2;
  },

  protectSpecialSymbolLines(raw){
    const lines=String(raw || "").split("\n");
    const withProtectedAtB=lines.map((line,index)=>{
      if(line.trim()!=="@b") return line;
      const before=index>0 ? "\n" : "";
      const after=index<lines.length-1 ? "\n" : "";
      return `${before}@b${after}`;
    }).join("\n");

    return withProtectedAtB.replace(
      /\n([@\]#※▶▷◆■□★☆]+)\n/g,
      "\n\n$1\n\n"
    );
  },

  markStarBreaks(raw){
    return String(raw || "").replace(
      /(^|\n)(\*\s*\*\s*\*|\*\*\*)(\n|$)/g,
      "\n[[STAR_BREAK]]\n"
    );
  },

  normalizeParagraphBreakRules(rules){
    const sourceRules=Array.isArray(rules) && rules.length
      ? rules
      : [{source:"***",output:"* * *",matchStars:true,isDefault:true}];

    return sourceRules.map(rule=>{
      const source=String(rule?.source || "").trim();
      const output=String(rule?.output ?? rule?.replacement ?? source).trim() || source;
      return {
        source,
        output,
        matchStars:!!rule?.matchStars
      };
    }).filter(rule=>rule.source);
  },

  paragraphBreakRuleMatches(line,rule){
    const text=String(line || "").trim();
    if(rule.matchStars) return text.replace(/\s+/gu,"")==="***";
    return text===rule.source;
  },

  markParagraphBreaks(raw,rules){
    const normalizedRules=this.normalizeParagraphBreakRules(rules);
    const breaks=[];
    const html=String(raw || "").split("\n").map(line=>{
      const rule=normalizedRules.find(item=>this.paragraphBreakRuleMatches(line,item));
      if(!rule) return line;
      const token=`[[BOOKIE_PARAGRAPH_BREAK_${breaks.length}]]`;
      breaks.push({token,output:rule.output});
      return token;
    }).join("\n");

    return {html,breaks};
  },

  protectFootnoteLinks(raw){
    const protectedLinks = [];

    const html = String(raw || "").replace(
      /<a\b[^>]*(?:epub:type=["']noteref["']|href=["'](?:footnotes\.xhtml)?#fn\d+["'])[^>]*>[\s\S]*?<\/a>/g,
      function(match){
        const key = `[[FOOTNOTE_LINK_${protectedLinks.length}]]`;
        protectedLinks.push(match);
        return key;
      }
    );

    return {
      html,
      protectedLinks
    };
  },

  normalizeStraightQuotePairs(raw){
    return String(raw || "")
      .replace(/"([^"\n]*)"/g, "“$1”")
      .replace(/'([^'\n]*)'/g, "‘$1’");
  },

  normalizeLeadingHyphens(raw){
    return String(raw || "")
      .split("\n")
      .map(line=>{
        const matched = line.match(/^[ \t]*-(.*)$/);
        if(!matched) return line;

        const content = matched[1].replace(/^[ \t]+/, "");
        return content ? `– ${content}` : "–";
      })
      .join("\n");
  },

  normalizeTextRules(raw){
    let output = String(raw || "");
    output = this.normalizeStraightQuotePairs(output);
    output = this.normalizeLeadingHyphens(output);
    return output;
  },

  protectReplyLines(raw){
    const replies = [];
    const html = String(raw || "")
      .split("\n")
      .map(line=>{
        // A line of initials can be the entire comment. Only explicit
        // arrows may change, without moving the surrounding letters or gaps.
        if(/^[\sㄴ↳└⌞⤷]+$/u.test(line)) return line.replace(/[↳└⌞]/gu, "⤷");

        // Stop at a spoken "ㄴㄴ" or "ㄴㄷ". Spaced single letters still
        // denote nesting, and a real arrow need not be separated by a space.
        const matched = line.match(/^[ \t\u3000]*((?:(?:[↳└⌞⤷]|ㄴ(?![ㄴㄷ]))[ \t\u3000]*)+)(.*)$/u);
        if(!matched) return line;

        if(/^ㄴ[ㄴㄷ]/u.test(matched[2])){
          return line.slice(0, line.length - matched[2].length).replace(/[ㄴ↳└⌞]/gu, "⤷") + matched[2];
        }
        const markerCount = (matched[1].match(/[ㄴ↳└⌞⤷]/gu) || []).length;
        const content = matched[2].trim();
        const key = `[[BOOKIE_REPLY_LINE_${replies.length}]]`;

        replies.push({
          key,
          arrows: "⤷".repeat(markerCount),
          content
        });

        return key;
      })
      .join("\n");

    return { html, replies };
  },

  restoreFootnoteLinks(html, protectedLinks){
    let output = String(html || "");

    protectedLinks.forEach((link, index)=>{
      output = output.replace(`[[FOOTNOTE_LINK_${index}]]`, link);
    });

    return output;
  },

  restoreReplyLines(html, replies, escapeFn){
    let output = String(html || "");

    replies.forEach(reply=>{
      const escapedKey = reply.key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const safeContent = reply.content
        ? ` ${this.escapeHtml(reply.content, escapeFn)}`
        : "";
      const replacement = `</p><p>${reply.arrows}${safeContent}</p><p>`;

      output = output.replace(new RegExp(`[ \\t]*${escapedKey}[ \\t]*`, "g"), replacement);
    });

    return output;
  },

  escapeHtml(raw, escapeFn){
    if(typeof escapeFn === "function"){
      return escapeFn(raw);
    }

    if(typeof esc === "function"){
      return esc(raw);
    }

    return String(raw || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  },

  applyParagraphBreaks(html, paragraphGap){
    const normalGap = this.normalizeParagraphGapValue(paragraphGap);
    return String(html || "").replace(/\n{2,}/g, run=>{
      return run.length > normalGap
        ? '</p><p class="txt"><br/></p><p>'
        : '</p><p>';
    });
  },

  preserveSingleLineBreaks(html){
    return String(html || "").replace(/\n/g, '</p><p>');
  },

  restoreStarBreaks(html){
    return String(html || "").replace(
      /\[\[STAR_BREAK\]\]/g,
      '</p><p style="text-align: center;">* * *</p><p>'
    );
  },

  restoreParagraphBreaks(html,breaks,escapeFn){
    let output=String(html || "");
    (breaks || []).forEach(item=>{
      const safeText=this.escapeHtml(item.output,escapeFn);
      output=output.replace(
        item.token,
        `</p><p style="text-align: center;">${safeText}</p><p>`
      );
    });
    return this.restoreStarBreaks(output);
  },

  normalizeParagraphTags(html){
    return String(html || "")
      .replace(/<p><\/p>/g, "")
      .replace(/<p>\s*<p>/g, "<p>")
      .replace(/<\/p>\s*<\/p>/g, "</p>")
      .replace(/<br\/><\/p><p><br\/><\/p><p style="text-align: center;">/g, '</p><p class="txt"><br/></p><p style="text-align: center;">')
      .replace(/<p><br\/><\/p><br\/><p>/g, '<p class="txt"><br/></p><p>');
  },

  createReport(before, after, options = {}){
    return {
      engine: "ParagraphEngine",
      version: "2.0",
      beforeLength: before.length,
      afterLength: after.length,
      diff: after.length - before.length,
      changed: before !== after,
      paragraphGap: options.paragraphGap
    };
  },

  build(raw, options = {}){
    const before = String(raw || "");
    const paragraphGap = this.normalizeParagraphGapValue(options.paragraphGap);

    let output = before;
    output = this.protectSpecialSymbolLines(output);
    const paragraphBreakResult=this.markParagraphBreaks(output,options.paragraphBreakRules);
    output = paragraphBreakResult.html;

    const protectedResult = this.protectFootnoteLinks(output);
    output = this.normalizeTextRules(protectedResult.html);

    const replyResult = this.protectReplyLines(output);
    output = this.escapeHtml(replyResult.html, options.escapeFn);

    output = this.applyParagraphBreaks(output, paragraphGap);
    output = this.preserveSingleLineBreaks(output);
    output = this.restoreParagraphBreaks(output,paragraphBreakResult.breaks,options.escapeFn);
    output = this.normalizeParagraphTags(output);
    output = `<p>${output}</p>`;
    output = this.restoreReplyLines(output, replyResult.replies, options.escapeFn);
    output = this.restoreFootnoteLinks(output, protectedResult.protectedLinks);
    output = this.normalizeParagraphTags(output);

    return {
      html: output,
      report: this.createReport(before, output, { paragraphGap })
    };
  }
};
