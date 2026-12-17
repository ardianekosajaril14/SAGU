import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  AlignmentType,
  BorderStyle,
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import * as XLSX from 'xlsx';
import JSZip from 'jszip';
import type { DocumentExportConfig, Student, UserProfile } from '../types/sagu';

export interface PrintableSection {
  heading: string;
  paragraphs?: string[];
  table?: {
    headers: string[];
    rows: Array<Array<string | number>>;
  };
}

export interface PrintableDocumentPayload {
  title: string;
  subtitle?: string;
  metaLines?: string[];
  sections: PrintableSection[];
  excelSheetName?: string;
}

export function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function buildDefaultExportConfig(profile?: UserProfile | null): DocumentExportConfig {
  const today = new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  return {
    orientation: 'portrait',
    marginMm: 15,
    showKopSekolah: true,
    showSignatures: true,
    approvalPlace: profile?.city || 'Indonesia',
    approvalDate: today,
  };
}

export function buildPdfBlob(
  payload: PrintableDocumentPayload,
  profile: UserProfile | null,
  config: DocumentExportConfig,
): Blob {
  const doc = new jsPDF({
    orientation: config.orientation,
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = Math.max(10, Math.min(30, config.marginMm || 15));
  let y = margin;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - margin) {
      doc.addPage();
      y = margin;
    }
  };

  if (config.showKopSekolah) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.text((profile?.schoolName || 'SATUAN PENDIDIKAN').toUpperCase(), pageWidth / 2, y, {
      align: 'center',
    });
    y += 5;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    const schoolSub = [
      profile?.npsn ? `NPSN: ${profile.npsn}` : '',
      profile?.educationLevel ? `Jenjang: ${profile.educationLevel}` : '',
      profile?.schoolAddress || '',
    ]
      .filter(Boolean)
      .join(' | ');
    if (schoolSub) {
      doc.text(schoolSub, pageWidth / 2, y, { align: 'center', maxWidth: pageWidth - margin * 2 });
      y += 5;
    }

    doc.setLineWidth(0.7);
    doc.line(margin, y, pageWidth - margin, y);
    y += 1.2;
    doc.setLineWidth(0.2);
    doc.line(margin, y, pageWidth - margin, y);
    y += 7;
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(payload.title.toUpperCase(), pageWidth / 2, y, {
    align: 'center',
    maxWidth: pageWidth - margin * 2,
  });
  y += 6;

  if (payload.subtitle) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text(payload.subtitle, pageWidth / 2, y, {
      align: 'center',
      maxWidth: pageWidth - margin * 2,
    });
    y += 6;
  }

  const identityLines: string[] = [
    ...(payload.metaLines || []),
    `Guru: ${profile?.displayName || '-'} ${profile?.nip ? `(NIP. ${profile.nip})` : ''}`,
    `Tahun Pelajaran: ${profile?.activeAcademicYear || '-'} · Semester: ${profile?.activeSemester || '-'}`,
  ];

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  for (const line of identityLines) {
    ensureSpace(6);
    doc.text(line, margin, y, { maxWidth: pageWidth - margin * 2 });
    y += 4.8;
  }
  y += 3;

  for (const section of payload.sections) {
    ensureSpace(12);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.text(section.heading, margin, y);
    y += 5.5;

    if (section.paragraphs && section.paragraphs.length > 0) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      for (const p of section.paragraphs) {
        const lines = doc.splitTextToSize(p || '-', pageWidth - margin * 2) as string[];
        for (const l of lines) {
          ensureSpace(5);
          doc.text(l, margin, y);
          y += 4.6;
        }
        y += 1.5;
      }
    }

    if (section.table && section.table.headers.length > 0) {
      ensureSpace(18);
      autoTable(doc, {
        startY: y,
        head: [section.table.headers],
        body: section.table.rows.map((r) => r.map((c) => String(c ?? ''))),
        margin: { left: margin, right: margin },
        styles: {
          fontSize: 8.5,
          cellPadding: 2.2,
          overflow: 'linebreak',
        },
        headStyles: {
          fillColor: [15, 41, 74],
          textColor: [255, 255, 255],
          fontStyle: 'bold',
        },
        alternateRowStyles: {
          fillColor: [248, 250, 252],
        },
      });
      const finalY = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY;
      y = (finalY ?? y + 12) + 6;
    }
  }

  if (config.showSignatures) {
    ensureSpace(36);
    y += 4;
    const leftX = margin;
    const rightX = pageWidth - margin - 65;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.text('Mengetahui,', leftX, y);
    doc.text(`${config.approvalPlace || 'Indonesia'}, ${config.approvalDate}`, rightX, y);
    y += 5;
    doc.text('Kepala Sekolah', leftX, y);
    doc.text('Guru Mata Pelajaran / Kelas', rightX, y);
    y += 20;

    doc.setFont('helvetica', 'bold');
    doc.text(profile?.headmasterName || '_______________________', leftX, y);
    doc.text(profile?.displayName || '_______________________', rightX, y);
    y += 4.5;
    doc.setFont('helvetica', 'normal');
    doc.text(
      profile?.headmasterNip ? `NIP. ${profile.headmasterNip}` : 'NIP. -',
      leftX,
      y,
    );
    doc.text(profile?.nip ? `NIP. ${profile.nip}` : 'NIP. -', rightX, y);
  }

  return doc.output('blob');
}

export async function buildDocxBlob(
  payload: PrintableDocumentPayload,
  profile: UserProfile | null,
  config: DocumentExportConfig,
): Promise<Blob> {
  const children: Array<Paragraph | Table> = [];

  if (config.showKopSekolah) {
    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [
          new TextRun({
            text: (profile?.schoolName || 'SATUAN PENDIDIKAN').toUpperCase(),
            bold: true,
            size: 28,
          }),
        ],
      }),
    );
    const schoolSub = [
      profile?.npsn ? `NPSN: ${profile.npsn}` : '',
      profile?.schoolAddress || '',
    ]
      .filter(Boolean)
      .join(' | ');
    if (schoolSub) {
      children.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [new TextRun({ text: schoolSub, size: 18 })],
          border: {
            bottom: { color: '0F294A', space: 6, style: BorderStyle.DOUBLE, size: 12 },
          },
          spacing: { after: 200 },
        }),
      );
    }
  }

  children.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      heading: HeadingLevel.HEADING_1,
      children: [new TextRun({ text: payload.title.toUpperCase(), bold: true, size: 26 })],
      spacing: { after: 100 },
    }),
  );

  if (payload.subtitle) {
    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [new TextRun({ text: payload.subtitle, size: 20 })],
        spacing: { after: 160 },
      }),
    );
  }

  const metaLines = [
    ...(payload.metaLines || []),
    `Guru: ${profile?.displayName || '-'}`,
    `Tahun Pelajaran: ${profile?.activeAcademicYear || '-'} | Semester: ${profile?.activeSemester || '-'}`,
  ];

  for (const m of metaLines) {
    children.push(
      new Paragraph({
        children: [new TextRun({ text: m, size: 20 })],
        spacing: { after: 60 },
      }),
    );
  }

  for (const section of payload.sections) {
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        children: [new TextRun({ text: section.heading, bold: true, size: 22 })],
        spacing: { before: 220, after: 100 },
      }),
    );

    if (section.paragraphs) {
      for (const p of section.paragraphs) {
        children.push(
          new Paragraph({
            children: [new TextRun({ text: p || '-', size: 20 })],
            spacing: { after: 100 },
          }),
        );
      }
    }

    if (section.table && section.table.headers.length > 0) {
      const headerRow = new TableRow({
        children: section.table.headers.map(
          (h) =>
            new TableCell({
              shading: { fill: '0F294A' },
              children: [
                new Paragraph({
                  children: [new TextRun({ text: h, bold: true, color: 'FFFFFF', size: 18 })],
                }),
              ],
            }),
        ),
      });

      const bodyRows = section.table.rows.map(
        (row) =>
          new TableRow({
            children: row.map(
              (cell) =>
                new TableCell({
                  children: [
                    new Paragraph({
                      children: [new TextRun({ text: String(cell ?? ''), size: 18 })],
                    }),
                  ],
                }),
            ),
          }),
      );

      children.push(
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [headerRow, ...bodyRows],
        }),
      );
    }
  }

  if (config.showSignatures) {
    children.push(
      new Paragraph({
        spacing: { before: 400 },
        children: [
          new TextRun({
            text: `Mengetahui, Kepala Sekolah (${profile?.headmasterName || '-'})          |          ${config.approvalPlace}, ${config.approvalDate} — Guru (${profile?.displayName || '-'})`,
            size: 19,
          }),
        ],
      }),
    );
  }

  const doc = new Document({
    sections: [
      {
        properties: {},
        children,
      },
    ],
  });

  return Packer.toBlob(doc);
}

export function buildExcelBlob(payload: PrintableDocumentPayload): Blob {
  const wb = XLSX.utils.book_new();
  let added = 0;

  payload.sections.forEach((sec, idx) => {
    if (sec.table && sec.table.headers.length > 0) {
      const aoa = [sec.table.headers, ...sec.table.rows];
      const ws = XLSX.utils.aoa_to_sheet(aoa);
      const sheetTitle = (sec.heading || `Sheet_${idx + 1}`).replace(/[\\/?*[\]:]/g, '').slice(0, 28) || `Data_${idx + 1}`;
      XLSX.utils.book_append_sheet(wb, ws, sheetTitle);
      added++;
    }
  });

  if (added === 0) {
    const aoa: Array<Array<string>> = [[payload.title]];
    for (const sec of payload.sections) {
      aoa.push([sec.heading]);
      for (const p of sec.paragraphs || []) {
        aoa.push([p]);
      }
    }
    const ws = XLSX.utils.aoa_to_sheet(aoa);
    XLSX.utils.book_append_sheet(wb, ws, payload.excelSheetName || 'Dokumen');
  }

  const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  return new Blob([out], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
}

export async function downloadPdfDocument(
  payload: PrintableDocumentPayload,
  profile: UserProfile | null,
  config: DocumentExportConfig,
) {
  const blob = buildPdfBlob(payload, profile, config);
  const safeName = payload.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  triggerBlobDownload(blob, `${safeName}.pdf`);
}

export async function downloadWordDocument(
  payload: PrintableDocumentPayload,
  profile: UserProfile | null,
  config: DocumentExportConfig,
) {
  const blob = await buildDocxBlob(payload, profile, config);
  const safeName = payload.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  triggerBlobDownload(blob, `${safeName}.docx`);
}

export function downloadExcelDocument(payload: PrintableDocumentPayload) {
  const blob = buildExcelBlob(payload);
  const safeName = payload.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  triggerBlobDownload(blob, `${safeName}.xlsx`);
}

export async function downloadZipBundle(
  zipName: string,
  files: Array<{ filename: string; blob: Blob }>,
) {
  const zip = new JSZip();
  for (const f of files) {
    zip.file(f.filename, f.blob);
  }
  const content = await zip.generateAsync({ type: 'blob' });
  triggerBlobDownload(content, `${zipName}.zip`);
}

export async function parseStudentsFromExcel(
  file: File,
  defaultClassId: string,
  defaultClassName: string,
): Promise<Array<Omit<Student, 'id' | 'ownerId'>>> {
  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(buffer, { type: 'array' });
  const sheet = wb.Sheets[wb.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });

  return rows
    .map((row) => {
      const fullName = String(
        row['Nama Lengkap'] || row['Nama'] || row['fullName'] || row['NAMA'] || '',
      ).trim();
      if (!fullName) return null;

      const rawGender = String(row['Jenis Kelamin'] || row['JK'] || row['gender'] || 'L')
        .trim()
        .toUpperCase();
      const gender: 'L' | 'P' = rawGender.startsWith('P') ? 'P' : 'L';

      return {
        classId: defaultClassId,
        className: String(row['Kelas'] || defaultClassName || ''),
        nisn: String(row['NISN'] || row['nisn'] || '').trim(),
        nis: String(row['NIS'] || row['nis'] || '').trim(),
        fullName,
        gender,
        birthPlace: String(row['Tempat Lahir'] || row['birthPlace'] || '').trim(),
        birthDate: String(row['Tanggal Lahir'] || row['birthDate'] || '').trim(),
        address: String(row['Alamat'] || row['address'] || '').trim(),
        phone: String(row['No Telepon'] || row['Telepon'] || row['phone'] || '').trim(),
        parentName: String(row['Wali Murid'] || row['Nama Wali'] || row['parentName'] || '').trim(),
        parentPhone: String(row['Telepon Wali'] || row['parentPhone'] || '').trim(),
        status: 'aktif' as const,
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);
}
