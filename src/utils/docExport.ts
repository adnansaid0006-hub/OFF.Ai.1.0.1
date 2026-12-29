import {
  AlignmentType,
  BorderStyle,
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  ShadingType,
  TextRun,
} from 'docx';
import {jsPDF} from 'jspdf';
import {isRtlText, stripHindi} from './storage';
import type {CvData} from './types';

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, 1500);
}

export function sanitizeFilename(name: string, ext: string): string {
  const clean = name
    .replace(/[^a-zA-Z0-9 _-]/g, '')
    .trim()
    .replace(/\s+/g, '_')
    .slice(0, 48);
  return `${clean || 'OFF_Ai_Document'}.${ext}`;
}

export async function exportMarkdownToDocx(title: string, content: string, filename?: string): Promise<void> {
  const safeContent = stripHindi(content);
  const lines = safeContent.split('\n');
  const children: Paragraph[] = [
    new Paragraph({
      heading: HeadingLevel.TITLE,
      spacing: {after: 240},
      children: [new TextRun({text: stripHindi(title) || 'OFF.Ai Document', bold: true, size: 34, color: '111827'})],
    }),
  ];

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) {
      children.push(new Paragraph({text: '', spacing: {after: 80}}));
      continue;
    }
    const rtl = isRtlText(line);
    if (line.startsWith('### ')) {
      children.push(
        new Paragraph({
          heading: HeadingLevel.HEADING_3,
          bidirectional: rtl,
          spacing: {before: 180, after: 80},
          children: [new TextRun({text: line.slice(4), bold: true, size: 24, color: '1F2937'})],
        }),
      );
    } else if (line.startsWith('## ')) {
      children.push(
        new Paragraph({
          heading: HeadingLevel.HEADING_2,
          bidirectional: rtl,
          spacing: {before: 220, after: 100},
          children: [new TextRun({text: line.slice(3), bold: true, size: 28, color: '9F1239'})],
        }),
      );
    } else if (line.startsWith('# ')) {
      children.push(
        new Paragraph({
          heading: HeadingLevel.HEADING_1,
          bidirectional: rtl,
          spacing: {before: 240, after: 120},
          children: [new TextRun({text: line.slice(2), bold: true, size: 32, color: '111827'})],
        }),
      );
    } else if (/^[-*•]\s+/.test(line)) {
      children.push(
        new Paragraph({
          bullet: {level: 0},
          bidirectional: rtl,
          spacing: {after: 60},
          children: [new TextRun({text: line.replace(/^[-*•]\s+/, '').replace(/\*\*/g, ''), size: 22})],
        }),
      );
    } else {
      children.push(
        new Paragraph({
          bidirectional: rtl,
          alignment: rtl ? AlignmentType.RIGHT : AlignmentType.LEFT,
          spacing: {after: 100},
          children: [new TextRun({text: line.replace(/\*\*/g, ''), size: 22, color: '1F2937'})],
        }),
      );
    }
  }

  const doc = new Document({
    sections: [{properties: {}, children}],
  });
  const blob = await Packer.toBlob(doc);
  triggerDownload(blob, filename || sanitizeFilename(title, 'docx'));
}

// Render RTL Urdu / Pashto text to an offscreen canvas image so jsPDF shows crisp native shaping
function renderRtlTextToCanvas(text: string, title: string): string {
  const width = 1240;
  const pad = 80;
  const measureCanvas = document.createElement('canvas');
  measureCanvas.width = width;
  measureCanvas.height = 100;
  const mctx = measureCanvas.getContext('2d')!;
  mctx.font = '32px "Noto Nastaliq Urdu", "Segoe UI", Arial, sans-serif';

  const wrapped: string[] = [];
  const paragraphs = stripHindi(text).split('\n');
  for (const p of paragraphs) {
    const clean = p.replace(/[#*_`]/g, '').trim();
    if (!clean) {
      wrapped.push('');
      continue;
    }
    const words = clean.split(' ');
    let line = '';
    for (const w of words) {
      const candidate = line ? `${line} ${w}` : w;
      if (mctx.measureText(candidate).width > width - pad * 2) {
        wrapped.push(line);
        line = w;
      } else {
        line = candidate;
      }
    }
    if (line) wrapped.push(line);
  }

  const lineHeight = 56;
  const height = Math.max(400, 170 + wrapped.length * lineHeight + 80);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = '#9f1239';
  ctx.fillRect(0, 0, width, 12);

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 38px "Plus Jakarta Sans", "Noto Nastaliq Urdu", sans-serif';
  ctx.direction = isRtlText(title) ? 'rtl' : 'ltr';
  ctx.textAlign = isRtlText(title) ? 'right' : 'left';
  ctx.fillText(stripHindi(title) || 'OFF.Ai Document', isRtlText(title) ? width - pad : pad, 90);

  ctx.fillStyle = '#1f2937';
  ctx.font = '30px "Noto Nastaliq Urdu", "Segoe UI", Arial, sans-serif';
  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  let y = 165;
  for (const l of wrapped) {
    if (l) ctx.fillText(l, width - pad, y);
    y += lineHeight;
  }

  return canvas.toDataURL('image/png');
}

export async function exportMarkdownToPdf(title: string, content: string, filename?: string): Promise<void> {
  const safeContent = stripHindi(content);
  const pdf = new jsPDF({unit: 'pt', format: 'a4'});
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();

  if (isRtlText(safeContent)) {
    const imgData = renderRtlTextToCanvas(safeContent, title);
    const props = pdf.getImageProperties(imgData);
    const imgW = pageWidth - 40;
    const imgH = (props.height * imgW) / props.width;
    let remaining = imgH;
    let posY = 20;
    pdf.addImage(imgData, 'PNG', 20, posY, imgW, imgH);
    remaining -= pageHeight - 40;
    while (remaining > 0) {
      pdf.addPage();
      posY -= pageHeight - 40;
      pdf.addImage(imgData, 'PNG', 20, posY, imgW, imgH);
      remaining -= pageHeight - 40;
    }
    pdf.save(filename || sanitizeFilename(title, 'pdf'));
    return;
  }

  // Standard Latin / Roman Urdu / English PDF
  pdf.setFillColor(190, 18, 60);
  pdf.rect(0, 0, pageWidth, 8, 'F');

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(18);
  pdf.setTextColor(15, 23, 42);
  const titleLines = pdf.splitTextToSize(stripHindi(title) || 'OFF.Ai Document', pageWidth - 96);
  pdf.text(titleLines, 48, 56);

  let y = 56 + titleLines.length * 22 + 12;
  pdf.setDrawColor(226, 232, 240);
  pdf.line(48, y - 6, pageWidth - 48, y - 6);
  y += 14;

  const lines = safeContent.split('\n');
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) {
      y += 8;
      continue;
    }
    const isHeading = line.startsWith('#');
    const clean = line.replace(/^#{1,4}\s+/, '').replace(/\*\*/g, '').replace(/`/g, '');
    pdf.setFont('helvetica', isHeading ? 'bold' : 'normal');
    pdf.setFontSize(isHeading ? 12.5 : 10.5);
    pdf.setTextColor(isHeading ? 159 : 31, isHeading ? 18 : 41, isHeading ? 57 : 55);

    const wrapped = pdf.splitTextToSize(clean, pageWidth - 96);
    for (const wl of wrapped) {
      if (y > pageHeight - 52) {
        pdf.addPage();
        y = 52;
      }
      pdf.text(wl, 48, y);
      y += isHeading ? 18 : 15;
    }
    if (isHeading) y += 4;
  }

  pdf.save(filename || sanitizeFilename(title, 'pdf'));
}

// 4 Static CV Templates Export — PDF
export function exportCvToPdf(cv: CvData): void {
  const pdf = new jsPDF({unit: 'pt', format: 'a4'});
  const pw = pdf.internal.pageSize.getWidth();
  const ph = pdf.internal.pageSize.getHeight();
  const margin = 48;

  const templateAccent: Record<CvData['template'], [number, number, number]> = {
    'modern-blue': [29, 78, 216],
    'classic-formal': [17, 24, 39],
    'minimal-clean': [71, 85, 105],
    'creative-header': [15, 23, 42],
  };
  const [r, g, b] = templateAccent[cv.template];
  const fontFamily = cv.template === 'classic-formal' ? 'times' : 'helvetica';

  let y = 52;

  if (cv.template === 'creative-header') {
    pdf.setFillColor(15, 23, 42);
    pdf.rect(0, 0, pw, 122, 'F');
    pdf.setFillColor(225, 29, 72);
    pdf.rect(0, 122, pw, 4, 'F');

    pdf.setFont(fontFamily, 'bold');
    pdf.setFontSize(26);
    pdf.setTextColor(255, 255, 255);
    pdf.text(cv.fullName || 'Your Name', margin, 58);

    pdf.setFont(fontFamily, 'normal');
    pdf.setFontSize(13);
    pdf.setTextColor(253, 164, 175);
    pdf.text(cv.title || 'Professional Title', margin, 80);

    pdf.setFontSize(9.5);
    pdf.setTextColor(226, 232, 240);
    pdf.text([cv.email, cv.phone, cv.location].filter(Boolean).join('   |   '), margin, 104);
    y = 158;
  } else if (cv.template === 'modern-blue') {
    pdf.setFillColor(29, 78, 216);
    pdf.rect(0, 0, pw, 10, 'F');
    pdf.setFont(fontFamily, 'bold');
    pdf.setFontSize(25);
    pdf.setTextColor(29, 78, 216);
    pdf.text(cv.fullName || 'Your Name', margin, 56);
    pdf.setFont(fontFamily, 'normal');
    pdf.setFontSize(12.5);
    pdf.setTextColor(51, 65, 85);
    pdf.text(cv.title || 'Professional Title', margin, 76);
    pdf.setFontSize(9.5);
    pdf.setTextColor(100, 116, 139);
    pdf.text([cv.email, cv.phone, cv.location].filter(Boolean).join('  •  '), margin, 95);
    pdf.setDrawColor(191, 219, 254);
    pdf.line(margin, 108, pw - margin, 108);
    y = 134;
  } else if (cv.template === 'classic-formal') {
    pdf.setFont(fontFamily, 'bold');
    pdf.setFontSize(24);
    pdf.setTextColor(17, 24, 39);
    pdf.text(cv.fullName || 'Your Name', pw / 2, 54, {align: 'center'});
    pdf.setFont(fontFamily, 'italic');
    pdf.setFontSize(12);
    pdf.setTextColor(55, 65, 81);
    pdf.text(cv.title || 'Professional Title', pw / 2, 72, {align: 'center'});
    pdf.setFont(fontFamily, 'normal');
    pdf.setFontSize(9.5);
    pdf.text([cv.email, cv.phone, cv.location].filter(Boolean).join('  |  '), pw / 2, 88, {align: 'center'});
    pdf.setDrawColor(17, 24, 39);
    pdf.setLineWidth(1);
    pdf.line(margin, 102, pw - margin, 102);
    y = 126;
  } else {
    pdf.setFont(fontFamily, 'bold');
    pdf.setFontSize(22);
    pdf.setTextColor(15, 23, 42);
    pdf.text(cv.fullName || 'Your Name', margin, 56);
    pdf.setFont(fontFamily, 'normal');
    pdf.setFontSize(11);
    pdf.setTextColor(71, 85, 105);
    pdf.text(cv.title || 'Professional Title', margin, 74);
    pdf.setFontSize(9);
    pdf.setTextColor(100, 116, 139);
    pdf.text([cv.email, cv.phone, cv.location].filter(Boolean).join('  /  '), margin, 90);
    pdf.setDrawColor(226, 232, 240);
    pdf.line(margin, 104, pw - margin, 104);
    y = 130;
  }

  const sections: Array<{label: string; body: string}> = [
    {label: 'Professional Summary', body: cv.summary},
    {label: 'Experience', body: cv.experience},
    {label: 'Education', body: cv.education},
    {label: 'Skills', body: cv.skills},
    {label: 'Languages', body: cv.languages},
  ];

  for (const sec of sections) {
    if (!sec.body.trim()) continue;
    if (y > ph - 90) {
      pdf.addPage();
      y = 52;
    }
    pdf.setFont(fontFamily, 'bold');
    pdf.setFontSize(11.5);
    pdf.setTextColor(r, g, b);
    pdf.text(sec.label.toUpperCase(), margin, y);
    y += 6;
    pdf.setDrawColor(r, g, b);
    pdf.setLineWidth(cv.template === 'minimal-clean' ? 0.5 : 0.8);
    pdf.line(margin, y, pw - margin, y);
    y += 16;

    pdf.setFont(fontFamily, 'normal');
    pdf.setFontSize(10.2);
    pdf.setTextColor(31, 41, 55);
    for (const para of sec.body.split('\n')) {
      const clean = para.trim();
      if (!clean) {
        y += 6;
        continue;
      }
      const wrapped = pdf.splitTextToSize(clean, pw - margin * 2);
      for (const wl of wrapped) {
        if (y > ph - 48) {
          pdf.addPage();
          y = 52;
        }
        pdf.text(wl, margin, y);
        y += 14.5;
      }
    }
    y += 14;
  }

  pdf.save(sanitizeFilename(`${cv.fullName || 'Resume'}_${cv.template}`, 'pdf'));
}

// 4 Static CV Templates Export — DOCX
export async function exportCvToDocx(cv: CvData): Promise<void> {
  const accentHex =
    cv.template === 'modern-blue'
      ? '1D4ED8'
      : cv.template === 'creative-header'
        ? '0F172A'
        : cv.template === 'minimal-clean'
          ? '475569'
          : '111827';
  const font = cv.template === 'classic-formal' ? 'Times New Roman' : 'Calibri';

  const headerParagraphs: Paragraph[] =
    cv.template === 'creative-header'
      ? [
          new Paragraph({
            shading: {type: ShadingType.SOLID, color: '0F172A', fill: '0F172A'},
            spacing: {before: 120, after: 40},
            children: [new TextRun({text: cv.fullName || 'Your Name', bold: true, size: 42, color: 'FFFFFF', font})],
          }),
          new Paragraph({
            shading: {type: ShadingType.SOLID, color: '0F172A', fill: '0F172A'},
            spacing: {after: 40},
            children: [new TextRun({text: cv.title || 'Professional Title', size: 24, color: 'FDA4AF', font})],
          }),
          new Paragraph({
            shading: {type: ShadingType.SOLID, color: '0F172A', fill: '0F172A'},
            spacing: {after: 200},
            children: [
              new TextRun({
                text: [cv.email, cv.phone, cv.location].filter(Boolean).join('  |  '),
                size: 19,
                color: 'E2E8F0',
                font,
              }),
            ],
          }),
        ]
      : [
          new Paragraph({
            alignment: cv.template === 'classic-formal' ? AlignmentType.CENTER : AlignmentType.LEFT,
            spacing: {after: 40},
            children: [new TextRun({text: cv.fullName || 'Your Name', bold: true, size: 40, color: accentHex, font})],
          }),
          new Paragraph({
            alignment: cv.template === 'classic-formal' ? AlignmentType.CENTER : AlignmentType.LEFT,
            spacing: {after: 40},
            children: [new TextRun({text: cv.title || 'Professional Title', italics: cv.template === 'classic-formal', size: 24, color: '475569', font})],
          }),
          new Paragraph({
            alignment: cv.template === 'classic-formal' ? AlignmentType.CENTER : AlignmentType.LEFT,
            border: {bottom: {color: accentHex, space: 6, style: BorderStyle.SINGLE, size: 8}},
            spacing: {after: 200},
            children: [
              new TextRun({
                text: [cv.email, cv.phone, cv.location].filter(Boolean).join('  |  '),
                size: 19,
                color: '64748B',
                font,
              }),
            ],
          }),
        ];

  const sectionDefs: Array<{label: string; body: string}> = [
    {label: 'PROFESSIONAL SUMMARY', body: cv.summary},
    {label: 'EXPERIENCE', body: cv.experience},
    {label: 'EDUCATION', body: cv.education},
    {label: 'SKILLS', body: cv.skills},
    {label: 'LANGUAGES', body: cv.languages},
  ];

  const bodyParagraphs: Paragraph[] = [];
  for (const s of sectionDefs) {
    if (!s.body.trim()) continue;
    bodyParagraphs.push(
      new Paragraph({
        border: {bottom: {color: accentHex, space: 4, style: BorderStyle.SINGLE, size: 4}},
        spacing: {before: 200, after: 100},
        children: [new TextRun({text: s.label, bold: true, size: 22, color: accentHex, font})],
      }),
    );
    for (const line of s.body.split('\n')) {
      if (!line.trim()) continue;
      bodyParagraphs.push(
        new Paragraph({
          spacing: {after: 60},
          children: [new TextRun({text: line.trim(), size: 21, color: '1F2937', font})],
        }),
      );
    }
  }

  const doc = new Document({
    sections: [{properties: {}, children: [...headerParagraphs, ...bodyParagraphs]}],
  });
  const blob = await Packer.toBlob(doc);
  triggerDownload(blob, sanitizeFilename(`${cv.fullName || 'Resume'}_${cv.template}`, 'docx'));
}
