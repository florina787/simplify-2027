// Builds the board briefing "The four tests" as a Word file and as Markdown (for the README) from one content file.
// Usage (from the repository root):
//   node docs/board/build_four_tests.js                      -> the four tests briefing
//   node docs/board/build_four_tests.js interview_playbook   -> the interview playbook
//   node docs/board/build_four_tests.js agenda               -> the tool agenda and the 11 features
const fs = require('fs');
const path = require('path');
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, ShadingType, BorderStyle,
  AlignmentType, LevelFormat, HeadingLevel, PageBreak, Footer, PageNumber,
} = require('docx');
const DOCS = {
  four_tests: ['./four_tests_content', 'Simplify2027_Four_Tests_Board_Brief.docx', 'FOUR_TESTS.md'],
  interview_playbook: ['./interview_playbook_content', 'Simplify2027_Interview_Playbook.docx', 'INTERVIEW_PLAYBOOK.md'],
  agenda: ['./agenda_content', 'Simplify2027_Tool_Agenda_and_Features.docx', 'TOOL_AGENDA.md'],
};
const [MOD, DOCX_NAME, MD_NAME] = DOCS[process.argv[2] || 'four_tests'];
const C = require(MOD);

const OUT_DIR = __dirname;
const DOCX = path.join(OUT_DIR, DOCX_NAME);
const MD = path.join(OUT_DIR, MD_NAME);
const FONT = 'Arial', NAVY = '1F2A44', GOLD = 'B8892E', GREY = '555555';
const PAGE_W = 12240, MARGIN = 1440, TEXT_W = PAGE_W - 2 * MARGIN; // US Letter, 1" margins -> 9360 DXA

// "**bold**" and "`code`" inline markup -> runs
function runs(text, base = {}) {
  const out = [];
  const re = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  let last = 0, m;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(new TextRun({ text: text.slice(last, m.index), ...base }));
    const t = m[0];
    if (t.startsWith('**')) out.push(new TextRun({ text: t.slice(2, -2), bold: true, ...base }));
    else out.push(new TextRun({ text: t.slice(1, -1), font: 'Consolas', ...base }));
    last = m.index + t.length;
  }
  if (last < text.length) out.push(new TextRun({ text: text.slice(last), ...base }));
  return out;
}

const border = { style: BorderStyle.SINGLE, size: 4, color: 'C9CED6' };
const borders = { top: border, bottom: border, left: border, right: border };

function table({ widths, head, rows }) {
  const total = widths.reduce((a, b) => a + b, 0);
  const cell = (txt, w, isHead) => new TableCell({
    width: { size: w, type: WidthType.DXA }, borders,
    shading: isHead ? { fill: 'E9EDF3', type: ShadingType.CLEAR, color: 'auto' } : undefined,
    margins: { top: 60, bottom: 60, left: 100, right: 100 },
    children: [new Paragraph({ spacing: { before: 0, after: 0 }, children: runs(String(txt), { size: 18, bold: isHead || undefined, color: isHead ? NAVY : undefined }) })],
  });
  return new Table({
    width: { size: total, type: WidthType.DXA }, columnWidths: widths,
    rows: [new TableRow({ tableHeader: true, children: head.map((h, i) => cell(h, widths[i], true)) }),
           ...rows.map(r => new TableRow({ cantSplit: true, children: r.map((c, i) => cell(c, widths[i], false)) }))],
  });
}

function toDocx() {
  const children = [];
  children.push(new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun(C.title)] }));
  children.push(new Paragraph({ spacing: { after: 120 }, children: [new TextRun({ text: C.subtitle, size: 26, color: NAVY })] }));
  children.push(new Paragraph({ spacing: { after: 240 }, border: { bottom: { style: BorderStyle.SINGLE, size: 8, color: GOLD, space: 6 } },
    children: [new TextRun({ text: C.meta, size: 18, color: GREY, italics: true })] }));
  let numInstance = 0;
  for (const [i, b] of C.blocks.entries()) {
    // A page break just before a heading becomes "page break before" on the heading, so a full page never leaves a blank one.
    if (b.pagebreak) { const nx = C.blocks[i + 1]; if (!(nx && nx.h1)) children.push(new Paragraph({ children: [new PageBreak()] })); }
    else if (b.h1) children.push(new Paragraph({ heading: HeadingLevel.HEADING_1, pageBreakBefore: !!(C.blocks[i - 1] && C.blocks[i - 1].pagebreak), children: [new TextRun(b.h1)] }));
    else if (b.h2) children.push(new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun(b.h2)] }));
    else if (b.h3) children.push(new Paragraph({ heading: HeadingLevel.HEADING_3, children: [new TextRun(b.h3)] }));
    else if (b.p) children.push(new Paragraph({ spacing: { after: 120 }, children: runs(b.p) }));
    else if (b.note) children.push(new Paragraph({ spacing: { after: 120 }, children: runs(b.note, { italics: true, color: GREY, size: 20 }) }));
    else if (b.say) children.push(new Paragraph({
      spacing: { before: 60, after: 160 }, indent: { left: 240, right: 120 },
      shading: { fill: 'FBF6EA', type: ShadingType.CLEAR, color: 'auto' },
      border: { left: { style: BorderStyle.SINGLE, size: 18, color: GOLD, space: 8 } },
      children: [new TextRun({ text: 'Say: ', bold: true, color: GOLD }), ...runs(b.say, { italics: true })],
    }));
    else if (b.bullets) b.bullets.forEach(t => children.push(new Paragraph({ numbering: { reference: 'bul', level: 0 }, spacing: { after: 60 }, children: runs(t) })));
    else if (b.numbered) { const inst = ++numInstance; b.numbered.forEach(t => children.push(new Paragraph({ numbering: { reference: 'num', level: 0, instance: inst }, spacing: { after: 60 }, children: runs(t) }))); }
    else if (b.table) { children.push(table(b.table)); children.push(new Paragraph({ spacing: { after: 120 }, children: [] })); }
  }
  const H = (size, color, before, after) => ({ run: { font: FONT, size, bold: true, color }, paragraph: { spacing: { before, after }, keepNext: true, keepLines: true } });
  return new Document({
    creator: 'Simplify 2027', title: C.title, description: C.subtitle,
    styles: {
      default: { document: { run: { font: FONT, size: 22 } } },
      paragraphStyles: [
        { id: 'Title', name: 'Title', basedOn: 'Normal', next: 'Normal', run: { font: FONT, size: 44, bold: true, color: NAVY }, paragraph: { spacing: { before: 0, after: 120 }, keepNext: true } },
        { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true, ...H(32, NAVY, 240, 140), paragraph: { spacing: { before: 240, after: 140 }, keepNext: true, keepLines: true, outlineLevel: 0 } },
        { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true, ...H(26, NAVY, 220, 100), paragraph: { spacing: { before: 220, after: 100 }, keepNext: true, keepLines: true, outlineLevel: 1 } },
        { id: 'Heading3', name: 'Heading 3', basedOn: 'Normal', next: 'Normal', quickFormat: true, ...H(23, GOLD, 180, 80), paragraph: { spacing: { before: 180, after: 80 }, keepNext: true, keepLines: true, outlineLevel: 2 } },
      ],
    },
    numbering: { config: [
      { reference: 'bul', levels: [{ level: 0, format: LevelFormat.BULLET, text: '•', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 270 } } } }] },
      { reference: 'num', levels: [{ level: 0, format: LevelFormat.DECIMAL, text: '%1.', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 300 } } } }] },
    ] },
    sections: [{
      properties: { page: { size: { width: PAGE_W, height: 15840 }, margin: { top: MARGIN, bottom: MARGIN, left: MARGIN, right: MARGIN } } },
      footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [
        new TextRun({ text: 'Simplify 2027 · Independent case study prototype · synthetic data · page ', size: 16, color: GREY }),
        new TextRun({ children: [PageNumber.CURRENT], size: 16, color: GREY })] })] }) },
      children,
    }],
  });
}

function toMarkdown() {
  const md = [];
  const cellMd = s => String(s).replace(/\|/g, '\\|');
  md.push(`# ${C.title}`, '', `**${C.subtitle}**`, '', `_${C.meta}_`, '');
  for (const b of C.blocks) {
    if (b.pagebreak) continue;
    if (b.h1) md.push(`## ${b.h1}`, '');
    else if (b.h2) md.push(`### ${b.h2}`, '');
    else if (b.h3) md.push(`#### ${b.h3}`, '');
    else if (b.p) md.push(b.p, '');
    else if (b.note) md.push(`_${b.note}_`, '');
    else if (b.say) md.push(`> **Say:** _${b.say}_`, '');
    else if (b.bullets) md.push(...b.bullets.map(t => `- ${t}`), '');
    else if (b.numbered) md.push(...b.numbered.map((t, i) => `${i + 1}. ${t}`), '');
    else if (b.table) {
      const { head, rows } = b.table;
      md.push(`| ${head.map(cellMd).join(' | ')} |`, `|${head.map(() => '---').join('|')}|`, ...rows.map(r => `| ${r.map(cellMd).join(' | ')} |`), '');
    }
  }
  return md.join('\n');
}

(async () => {
  fs.writeFileSync(DOCX, await Packer.toBuffer(toDocx()));
  fs.writeFileSync(MD, toMarkdown());
  console.log('wrote', path.relative(process.cwd(), DOCX), 'and', path.relative(process.cwd(), MD));
})();
