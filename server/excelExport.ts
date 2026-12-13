import ExcelJS from 'exceljs';
import fs from 'fs';
import path from 'path';
import { DATA_DIR, listRegistrations } from './db.ts';

export const EXCEL_FILE_PATH = path.resolve(
  DATA_DIR,
  'national-conference-registrations.xlsx'
);

const TRACK_LABELS: Record<string, string> = {
  civic: '01. Civic Architecture & Urban Futures',
  climate: '02. Clean Grids & Climate Economics',
  digital: '03. Public AI & Digital Commons',
  culture: '04. Cultural Heritage & Creative Arts',
};

function formatFileSize(bytes: number | null): string {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export async function syncExcelWorkbook(): Promise<string> {
  const rows = listRegistrations();
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'National Conference 2027 Secretariat';
  workbook.created = new Date();
  workbook.modified = new Date();

  const sheet = workbook.addWorksheet('Registrations', {
    views: [{ state: 'frozen', ySplit: 1 }],
  });

  sheet.columns = [
    { header: 'Registration Code', key: 'code', width: 20 },
    { header: 'Full Name', key: 'fullName', width: 24 },
    { header: 'Email Address', key: 'email', width: 30 },
    { header: 'Phone Number', key: 'phone', width: 18 },
    { header: 'Organization / University', key: 'organization', width: 28 },
    { header: 'Role / Designation', key: 'jobTitle', width: 24 },
    { header: 'Paper Submitted', key: 'hasPaper', width: 16 },
    { header: 'Paper Title', key: 'paperTitle', width: 36 },
    { header: 'Submission Track', key: 'paperTrack', width: 34 },
    { header: 'Abstract', key: 'paperAbstract', width: 45 },
    { header: 'Uploaded File Name', key: 'fileName', width: 28 },
    { header: 'File Size', key: 'fileSize', width: 14 },
    { header: 'Confirmation Email Sent At', key: 'emailSentAt', width: 24 },
    { header: 'Registered At', key: 'createdAt', width: 24 },
  ];

  const headerRow = sheet.getRow(1);
  headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
  headerRow.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF1D4ED8' },
  };
  headerRow.alignment = { vertical: 'middle', horizontal: 'left' };
  headerRow.height = 24;

  for (const row of rows) {
    sheet.addRow({
      code: row.registration_code,
      fullName: row.full_name,
      email: row.email,
      phone: row.phone,
      organization: row.organization,
      jobTitle: row.job_title,
      hasPaper: row.has_paper ? 'Yes' : 'No',
      paperTitle: row.paper_title || '',
      paperTrack: row.paper_track
        ? TRACK_LABELS[row.paper_track] || row.paper_track
        : '',
      paperAbstract: row.paper_abstract || '',
      fileName: row.paper_file_name || '',
      fileSize: formatFileSize(row.paper_file_size),
      emailSentAt: row.email_sent_at,
      createdAt: row.created_at,
    });
  }

  sheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: Math.max(1, rows.length + 1), column: 14 },
  };

  // Second sheet: Summary metrics
  const summarySheet = workbook.addWorksheet('Summary');
  summarySheet.columns = [
    { header: 'Metric', key: 'metric', width: 38 },
    { header: 'Value', key: 'value', width: 26 },
  ];
  const sumHeader = summarySheet.getRow(1);
  sumHeader.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
  sumHeader.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF059669' },
  };
  sumHeader.height = 24;

  const totalPapers = rows.filter((r) => r.has_paper === 1).length;
  summarySheet.addRow({
    metric: 'Total Registered Delegates',
    value: rows.length,
  });
  summarySheet.addRow({
    metric: 'Total Paper Presentations Uploaded',
    value: totalPapers,
  });
  summarySheet.addRow({
    metric: 'Attendee-Only Registrations',
    value: rows.length - totalPapers,
  });

  for (const [trackId, label] of Object.entries(TRACK_LABELS)) {
    summarySheet.addRow({
      metric: `Papers in ${label}`,
      value: rows.filter((r) => r.has_paper === 1 && r.paper_track === trackId)
        .length,
    });
  }

  summarySheet.addRow({
    metric: 'Workbook Last Organized',
    value: new Date().toISOString(),
  });

  const tempPath = `${EXCEL_FILE_PATH}.tmp`;
  await workbook.xlsx.writeFile(tempPath);
  fs.renameSync(tempPath, EXCEL_FILE_PATH);
  return EXCEL_FILE_PATH;
}
