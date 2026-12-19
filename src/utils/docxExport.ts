import {
  BorderStyle,
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import type { VocabularyItem } from '../types';

function formatWordDisplay(item: VocabularyItem): string {
  const base = item.article ? `${item.article} ${item.word}` : item.word;
  const details: string[] = [];
  if (item.plural) details.push(`Pl.: ${item.plural}`);
  if (item.praeteritum || item.perfekt) {
    const forms = [item.praeteritum, item.perfekt].filter(Boolean).join(' / ');
    details.push(forms);
  }
  if (item.prepositionCase) details.push(item.prepositionCase);
  return details.length > 0 ? `${base}\n(${details.join(' · ')})` : base;
}

function buildCellParagraphs(text: string, bold = false, color = '1E293B'): Paragraph[] {
  return text.split('\n').map(
    (line, idx) =>
      new Paragraph({
        spacing: { before: idx === 0 ? 40 : 20, after: 40 },
        children: [
          new TextRun({
            text: line,
            bold: bold && idx === 0,
            size: idx === 0 ? 22 : 18,
            color: idx === 0 ? color : '475569',
            font: 'Calibri',
          }),
        ],
      })
  );
}

export async function exportVocabularyToDocx(
  items: VocabularyItem[],
  titleLabel: string,
  filenameSlug: string
): Promise<void> {
  const headerRow = new TableRow({
    tableHeader: true,
    children: [
      { label: 'Wort', width: 28 },
      { label: 'Bedeutung', width: 27 },
      { label: 'Beispiel', width: 45 },
    ].map(
      (col) =>
        new TableCell({
          width: { size: col.width, type: WidthType.PERCENTAGE },
          shading: {
            type: ShadingType.CLEAR,
            color: 'auto',
            fill: '1D4ED8',
          },
          margins: { top: 120, bottom: 120, left: 140, right: 140 },
          children: [
            new Paragraph({
              children: [
                new TextRun({
                  text: col.label,
                  bold: true,
                  color: 'FFFFFF',
                  size: 23,
                  font: 'Calibri',
                }),
              ],
            }),
          ],
        })
    ),
  });

  const dataRows = items.map((item, idx) => {
    const fill = idx % 2 === 1 ? 'F8FAFC' : 'FFFFFF';
    const wordText = formatWordDisplay(item);
    const meaningText = item.tip ? `${item.meaning}\nTip: ${item.tip}` : item.meaning;
    const exampleText = item.exampleTranslation
      ? `${item.example}\n(${item.exampleTranslation})`
      : item.example;

    const articleColor =
      item.article === 'der'
        ? '1D4ED8'
        : item.article === 'die' || item.article === 'die (Pl.)'
          ? 'BE123C'
          : item.article === 'das'
            ? '047857'
            : '0F172A';

    return new TableRow({
      children: [
        new TableCell({
          width: { size: 28, type: WidthType.PERCENTAGE },
          shading: { type: ShadingType.CLEAR, color: 'auto', fill },
          margins: { top: 100, bottom: 100, left: 140, right: 140 },
          children: buildCellParagraphs(wordText, true, articleColor),
        }),
        new TableCell({
          width: { size: 27, type: WidthType.PERCENTAGE },
          shading: { type: ShadingType.CLEAR, color: 'auto', fill },
          margins: { top: 100, bottom: 100, left: 140, right: 140 },
          children: buildCellParagraphs(meaningText, false, '0F172A'),
        }),
        new TableCell({
          width: { size: 45, type: WidthType.PERCENTAGE },
          shading: { type: ShadingType.CLEAR, color: 'auto', fill },
          margins: { top: 100, bottom: 100, left: 140, right: 140 },
          children: buildCellParagraphs(exampleText, false, '1E293B'),
        }),
      ],
    });
  });

  const table = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: {
      top: { style: BorderStyle.SINGLE, size: 6, color: 'CBD5E1' },
      bottom: { style: BorderStyle.SINGLE, size: 6, color: 'CBD5E1' },
      left: { style: BorderStyle.SINGLE, size: 6, color: 'CBD5E1' },
      right: { style: BorderStyle.SINGLE, size: 6, color: 'CBD5E1' },
      insideHorizontal: { style: BorderStyle.SINGLE, size: 4, color: 'E2E8F0' },
      insideVertical: { style: BorderStyle.SINGLE, size: 4, color: 'E2E8F0' },
    },
    rows: [headerRow, ...dataRows],
  });

  const today = new Date().toISOString().slice(0, 10);
  const doc = new Document({
    sections: [
      {
        properties: {},
        children: [
          new Paragraph({
            heading: HeadingLevel.HEADING_1,
            spacing: { after: 80 },
            children: [
              new TextRun({
                text: `B2 Beruf Wortliste — ${titleLabel}`,
                bold: true,
                color: '1E3A8A',
                size: 32,
                font: 'Calibri',
              }),
            ],
          }),
          new Paragraph({
            spacing: { after: 220 },
            children: [
              new TextRun({
                text: `Exported on ${today} · ${items.length} ${items.length === 1 ? 'word' : 'words'} · Deutsch B2 Beruf (Englisch)`,
                color: '64748B',
                size: 20,
                font: 'Calibri',
              }),
            ],
          }),
          table,
        ],
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  const safeSlug = filenameSlug
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  anchor.href = url;
  anchor.download = `b2-beruf-wortliste-${safeSlug || 'export'}-${today}.docx`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
