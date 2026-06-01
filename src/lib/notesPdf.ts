import { jsPDF } from 'jspdf';
import { format } from 'date-fns';

export interface ExportNote {
  id: string;
  title: string;
  content: string;
  priority: 'low' | 'med' | 'high';
  remindAt: string | null;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

const PRIMARY: [number, number, number] = [15, 27, 61]; // navy
const MUTED: [number, number, number] = [110, 116, 130];
const ACCENT: [number, number, number] = [59, 111, 160];

const sanitizeFilename = (s: string) =>
  s.replace(/[\\/:*?"<>|]+/g, '').replace(/\s+/g, '_').slice(0, 60) || 'notes';

const priorityLabel = (p: string) =>
  p === 'high' ? 'High Priority' : p === 'med' ? 'Medium Priority' : 'Low Priority';

function drawCover(doc: jsPDF, title: string, subtitle: string, count: number) {
  const w = doc.internal.pageSize.getWidth();
  const h = doc.internal.pageSize.getHeight();

  // Background band
  doc.setFillColor(...PRIMARY);
  doc.rect(0, 0, w, h * 0.45, 'F');

  // Brand
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('NAVADHYAY', 20, 24);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text('My Notes • Exported Notebook', 20, 30);

  // Title
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(28);
  const wrapped = doc.splitTextToSize(title, w - 40);
  doc.text(wrapped, 20, h * 0.45 - 24);

  // Subtitle
  doc.setTextColor(...MUTED);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.text(subtitle, 20, h * 0.45 + 14);

  doc.setFontSize(10);
  doc.text(`${count} note${count === 1 ? '' : 's'} • Generated ${format(new Date(), 'd MMM yyyy, HH:mm')}`, 20, h * 0.45 + 22);

  // Decorative line
  doc.setDrawColor(...ACCENT);
  doc.setLineWidth(0.8);
  doc.line(20, h * 0.45 + 30, 80, h * 0.45 + 30);

  // Footer
  doc.setTextColor(...MUTED);
  doc.setFontSize(8);
  doc.text('navadhyay.lovable.app', 20, h - 14);
}

function ensureSpace(doc: jsPDF, y: number, needed: number, margin = 20): number {
  const h = doc.internal.pageSize.getHeight();
  if (y + needed > h - margin) {
    doc.addPage();
    return margin + 6;
  }
  return y;
}

function drawNote(doc: jsPDF, note: ExportNote, startY: number): number {
  const w = doc.internal.pageSize.getWidth();
  const margin = 20;
  let y = startY;

  // Priority strip
  const stripColor: [number, number, number] =
    note.priority === 'high' ? [220, 38, 38] : note.priority === 'med' ? [245, 158, 11] : [148, 163, 184];
  doc.setFillColor(...stripColor);
  doc.rect(margin, y, 3, 8, 'F');

  // Title
  doc.setTextColor(...PRIMARY);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  const titleLines = doc.splitTextToSize(note.title || 'Untitled', w - margin * 2 - 8);
  doc.text(titleLines, margin + 8, y + 6);
  y += titleLines.length * 6 + 4;

  // Meta
  doc.setTextColor(...MUTED);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  const meta: string[] = [priorityLabel(note.priority), `Updated ${format(new Date(note.updatedAt), 'd MMM yyyy')}`];
  if (note.remindAt) meta.push(`Remind: ${format(new Date(note.remindAt), 'd MMM yyyy')}`);
  doc.text(meta.join('  •  '), margin + 8, y);
  y += 6;

  // Tags
  if (note.tags && note.tags.length) {
    doc.setTextColor(...ACCENT);
    doc.setFontSize(9);
    const tagStr = note.tags.map((t) => `#${t}`).join('  ');
    const tagLines = doc.splitTextToSize(tagStr, w - margin * 2 - 8);
    doc.text(tagLines, margin + 8, y);
    y += tagLines.length * 5 + 2;
  }

  // Divider
  doc.setDrawColor(230, 232, 238);
  doc.setLineWidth(0.3);
  doc.line(margin, y, w - margin, y);
  y += 6;

  // Content
  doc.setTextColor(40, 44, 56);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  const content = note.content?.trim() || '(no content)';
  const lines = doc.splitTextToSize(content, w - margin * 2);
  for (const line of lines) {
    y = ensureSpace(doc, y, 6);
    doc.text(line, margin, y);
    y += 5.5;
  }
  return y + 10;
}

function addPageNumbers(doc: jsPDF) {
  const pages = doc.getNumberOfPages();
  const w = doc.internal.pageSize.getWidth();
  const h = doc.internal.pageSize.getHeight();
  for (let i = 2; i <= pages; i++) {
    doc.setPage(i);
    doc.setTextColor(...MUTED);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text(`${i - 1} / ${pages - 1}`, w - 20, h - 10, { align: 'right' });
    doc.text('Navadhyay • My Notes', 20, h - 10);
  }
}

export function buildNotesPdf(notes: ExportNote[], opts: { title?: string; subtitle?: string }): jsPDF {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const title = opts.title || (notes.length === 1 ? notes[0].title || 'Untitled Note' : 'My Notebook');
  const subtitle = opts.subtitle || (notes.length === 1 ? 'A note from your Navadhyay notebook' : 'A collection of notes from Navadhyay');

  drawCover(doc, title, subtitle, notes.length);

  // Notes pages
  doc.addPage();
  let y = 24;
  doc.setTextColor(...PRIMARY);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(notes.length === 1 ? 'Note' : 'Notes', 20, y);
  y += 8;

  notes.forEach((n, idx) => {
    y = ensureSpace(doc, y, 40);
    y = drawNote(doc, n, y);
    if (idx < notes.length - 1) {
      doc.setDrawColor(220, 224, 232);
      doc.setLineWidth(0.2);
      doc.line(20, y - 4, doc.internal.pageSize.getWidth() - 20, y - 4);
    }
  });

  addPageNumbers(doc);
  // PDF metadata
  doc.setProperties({
    title,
    subject: subtitle,
    author: 'Navadhyay',
    creator: 'Navadhyay Notes',
    keywords: notes.flatMap((n) => n.tags || []).join(', '),
  });

  return doc;
}

export async function exportNotesToPdf(
  notes: ExportNote[],
  opts: { title?: string; subtitle?: string; share?: boolean } = {},
): Promise<{ shared: boolean; filename: string }> {
  if (!notes.length) throw new Error('No notes to export');
  const doc = buildNotesPdf(notes, opts);
  const baseTitle = opts.title || (notes.length === 1 ? notes[0].title || 'note' : 'my-notebook');
  const filename = `${sanitizeFilename(baseTitle)}_${format(new Date(), 'yyyyMMdd')}.pdf`;
  const blob = doc.output('blob');

  // Try Web Share API with files
  if (opts.share && typeof navigator !== 'undefined' && 'share' in navigator) {
    try {
      const file = new File([blob], filename, { type: 'application/pdf' });
      const nav = navigator as Navigator & { canShare?: (d: { files: File[] }) => boolean };
      if (nav.canShare && nav.canShare({ files: [file] })) {
        await (navigator as Navigator & { share: (d: ShareData & { files?: File[] }) => Promise<void> }).share({
          files: [file],
          title: opts.title || 'My Notes',
          text: opts.subtitle || 'Shared from Navadhyay',
        });
        return { shared: true, filename };
      }
    } catch (err) {
      // user cancelled or share failed — fall back to download
      if ((err as Error).name === 'AbortError') return { shared: false, filename };
    }
  }

  // Fallback: trigger download
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
  return { shared: false, filename };
}
