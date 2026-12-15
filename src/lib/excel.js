// Ekspor Excel (ExcelJS) untuk laporan & master customer.
import ExcelJS from 'exceljs';

const HEADER_FILL = 'F58E43';

export function newWorkbook() {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'B&B SAMPLE DELIVERY';
  wb.created = new Date();
  return wb;
}

export function styleHeaderRow(row) {
  row.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
  row.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: HEADER_FILL } };
  row.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
  row.height = 22;
}

export function autoWidth(sheet, widths) {
  widths.forEach((w, i) => {
    sheet.getColumn(i + 1).width = w;
  });
}

export function xlsxResponse(buffer, filename) {
  return new Response(buffer, {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Cache-Control': 'no-store',
    },
  });
}
