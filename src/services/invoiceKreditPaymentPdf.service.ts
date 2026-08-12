/**
 * invoicePaymentPdfService.ts
 * Service untuk generate PDF bukti pembayaran cicilan (invoice-payment.ejs)
 * menggunakan PDFKit, mereplikasi invoice-payment.ejs + invoice-payment.css.
 *
 * Ukuran halaman: 9.5in x 5.5in
 * Konversi satuan: 1 css px = 0.75 pt (96px/inch -> 72pt/inch)
 */

import PDFDocument from "pdfkit";
import { paginate } from "../helpers/paginate";

/* ==========================================================
 * TYPES
 * ========================================================== */
export interface InvoicePaymentCompany {
  name: string;
  address: string;
  phone: string;
}

export interface InvoicePaymentMeta {
  noTransaksi: string;
  tglPenjualan: string;
}

export interface InvoicePaymentCustomer {
  nama: string;
  noWa?: string | null;
}

export interface InvoicePaymentKasir {
  nama: string;
}

export interface InvoicePaymentInstallment {
  cicilanKe: number;
  tagihan: number;
  jatuhTempo: string;
  status: string;
}

export type MetodePembayaran = "CASH" | "TRANSFER" | "QRIS" | string;

export interface InvoicePaymentItem {
  dibayar: number;
  metodePembayaran: MetodePembayaran;
  tanggal: string;
}

export interface InvoicePaymentData {
  company: InvoicePaymentCompany;
  meta: InvoicePaymentMeta;
  customer: InvoicePaymentCustomer;
  kasir: InvoicePaymentKasir;
  installment: InvoicePaymentInstallment;
  items: InvoicePaymentItem[];
}

interface TableColumn {
  label: string;
  pct: number;
  align: "left" | "center" | "right";
}

interface InfoRowSpec {
  label: string;
  value: string;
  bold?: boolean;
}

/* ==========================================================
 * KONSTANTA & HELPER KONVERSI
 * ========================================================== */
const PX_TO_PT = 0.75;
const px = (v: number): number => v * PX_TO_PT;

const PAGE_WIDTH = 9.5 * 72;
const PAGE_HEIGHT = 5.5 * 72;
const PADDING = px(24);
const CONTENT_WIDTH = PAGE_WIDTH - PADDING * 2;

const FONT_REGULAR = "Helvetica";
const FONT_BOLD = "Helvetica-Bold";
const FONT_ITALIC = "Helvetica-Oblique";

const COLOR_BLACK = "#000000";

const FS_BASE = px(12);
const FS_BRAND = px(28);
const FS_ADDR = px(10);
const FS_TIPE_INVOICE = px(18);
const FS_NOTES_TITLE = px(12);
const FS_NOTES_LI = px(11);
const FS_PAGE_NO = px(10);

// Header: kiri 60%, kanan 40% (text-align: left, TIDAK di-center seperti template kredit)
const LEFT_HEADER_WIDTH = CONTENT_WIDTH * 0.6;
const RIGHT_HEADER_WIDTH = CONTENT_WIDTH * 0.4;
const HEADER_MARGIN_BOTTOM = px(10);

const INFO_LABEL_WIDTH = px(120);
const INFO_COLON_WIDTH = px(10);
const INFO_ROW_GAP = px(2.5);
const INFO_ROW_LINE_HEIGHT = FS_BASE * 1.4;

// .invoice-info { margin-top: 15px } -- collapse dengan .header margin-bottom(10px) => max(10,15)=15px
const INVOICE_INFO_MARGIN_TOP = Math.max(HEADER_MARGIN_BOTTOM, px(15));

// .invoice-info { gap: 2px } -- flex gap TIDAK collapse dengan margin milik <hr>
const INVOICE_INFO_FLEX_GAP = px(2);
const HR_MARGIN = px(8); // <hr style="margin-top:8px; margin-bottom:8px">
const GAP_GRID_TO_HR = INVOICE_INFO_FLEX_GAP + HR_MARGIN;
const GAP_HR_TO_GRID2 = HR_MARGIN + INVOICE_INFO_FLEX_GAP;

const GRID_COLUMN_WIDTH = CONTENT_WIDTH / 2; // grid-template-columns: 1fr 1fr, full width (bukan 80%)

const TABLE_MARGIN_TOP = px(14);

/**
 * PENTING: total lebar kolom asli di CSS (6% + 14% + 14% + 14% = 48%) TIDAK
 * berjumlah 100%. Karena <table> tidak pakai table-layout:fixed, browser akan
 * meredistribusi lebar secara auto-layout (hasil render sebenarnya bisa beda
 * dari angka ini). Di sini proporsinya di-skalakan supaya totalnya 100%
 * dengan rasio yang sama (6:14:14:14) -- sesuaikan bila hasil visual asli
 * Anda ternyata berbeda.
 */
const TABLE_COLUMNS: TableColumn[] = [
  { label: "No", pct: 12.5, align: "center" },
  { label: "Dibayar", pct: 29.1667, align: "right" },
  { label: "Mtd. Bayar", pct: 29.1667, align: "center" },
  { label: "Tgl. Bayar", pct: 29.1666, align: "center" },
];

const THEAD_HEIGHT = px(30);
const TABLE_ROW_HEIGHT = px(24);
const CELL_PAD_X = px(4);

const NOTES_MARGIN_TOP = px(20); // inline style overrides .notes class-nya (14px)
const NOTES_TITLE_MARGIN_BOTTOM = px(6);
const NOTES_LI_LINE_HEIGHT = FS_NOTES_LI * 1.4;
const NOTES_LI_INDENT = px(18);

const SIGNATURE_MARGIN_TOP = px(20);
const SIGNATURE_BOX_WIDTH = px(200);
const SIGNATURE_SPACE_HEIGHT = px(65);
const SIGNATURE_LABEL_HEIGHT = px(14);

/**
 * PENTING: nilai maxRows & lastPageMaxRows di bawah ini PERKIRAAN.
 * Sesuaikan dengan nilai paginate() yang sudah Anda uji cocok di controller Anda.
 */
const ROWS_PER_PAGE = 14;
const ROWS_LAST_PAGE = 10;

/* ==========================================================
 * HELPER FORMAT
 * ========================================================== */
export function formatRupiah(num: number | null | undefined): string {
  if (num === null || num === undefined || Number.isNaN(Number(num)))
    return "-";
  return `Rp${Number(num).toLocaleString("id-ID")}`;
}

export function formatPhoneNumber(noWa: string | null | undefined): string {
  return noWa || "-";
}

function metodePembayaranLabelOf(metode: MetodePembayaran): string {
  if (metode === "CASH") return "Tunai";
  if (metode === "TRANSFER") return "Transfer";
  if (metode === "QRIS") return "QRIS";
  return "";
}

/* ==========================================================
 * PAGINASI ITEM (generic)
 * ========================================================== */

function paginateItems(items: InvoicePaymentItem[]): InvoicePaymentItem[][] {
  return paginate(items, ROWS_PER_PAGE, ROWS_LAST_PAGE);
}

/* ==========================================================
 * GAMBAR: BORDER LUAR (4 sisi terpisah, supaya dash tidak
 * bertumpuk di sudut seperti kalau pakai rect() satu path)
 * ========================================================== */
function drawOuterBorder(doc: PDFKit.PDFDocument): void {
  const x0 = 0.5;
  const y0 = 0.5;
  const x1 = PAGE_WIDTH - 0.5;
  const y1 = PAGE_HEIGHT - 0.5;

  const sides: Array<[number, number, number, number]> = [
    [x0, y0, x1, y0], // atas
    [x1, y0, x1, y1], // kanan
    [x1, y1, x0, y1], // bawah
    [x0, y1, x0, y0], // kiri
  ];

  sides.forEach(([sx, sy, ex, ey]) => {
    doc
      .save()
      .dash(3, { space: 2 })
      .lineWidth(0.75)
      .strokeColor(COLOR_BLACK)
      .moveTo(sx, sy)
      .lineTo(ex, ey)
      .stroke()
      .undash()
      .restore();
  });
}

/* ==========================================================
 * GAMBAR: SATU INFO ROW
 * ========================================================== */
function drawInfoRow(
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  label: string,
  value: string,
  rowWidth: number,
  boldValue = false,
): void {
  doc.font(FONT_BOLD).fontSize(FS_BASE).fillColor(COLOR_BLACK);
  doc.text(label, x, y, { width: INFO_LABEL_WIDTH, lineBreak: false });

  doc.font(FONT_REGULAR).fontSize(FS_BASE);
  doc.text(":", x + INFO_LABEL_WIDTH, y, {
    width: INFO_COLON_WIDTH,
    align: "center",
    lineBreak: false,
  });

  doc.font(boldValue ? FONT_BOLD : FONT_REGULAR);
  doc.text(value, x + INFO_LABEL_WIDTH + INFO_COLON_WIDTH, y, {
    width: rowWidth - INFO_LABEL_WIDTH - INFO_COLON_WIDTH,
    lineBreak: false,
  });
}

function drawInfoColumn(
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  rows: InfoRowSpec[],
  colWidth: number,
): number {
  let cursorY = y;
  rows.forEach((row, i) => {
    drawInfoRow(doc, x, cursorY, row.label, row.value, colWidth, row.bold);
    cursorY += INFO_ROW_LINE_HEIGHT;
    if (i < rows.length - 1) cursorY += INFO_ROW_GAP;
  });
  return cursorY - y;
}

function drawTwoColumnGrid(
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  colWidth: number,
  leftRows: InfoRowSpec[],
  rightRows: InfoRowSpec[],
): number {
  const leftHeight = drawInfoColumn(doc, x, y, leftRows, colWidth);
  const rightHeight = drawInfoColumn(doc, x + colWidth, y, rightRows, colWidth);
  return Math.max(leftHeight, rightHeight);
}

/* ==========================================================
 * GAMBAR: HEADER
 * ========================================================== */
function drawHeader(doc: PDFKit.PDFDocument, data: InvoicePaymentData): number {
  const { company } = data;

  const x0 = PADDING;
  const y0 = PADDING;

  /* ---------- KIRI (60%) ---------- */
  let cursorY = y0;

  doc.font(FONT_BOLD).fontSize(FS_BRAND).fillColor(COLOR_BLACK);
  doc.text(company.name, x0, cursorY, {
    width: LEFT_HEADER_WIDTH,
    lineBreak: false,
  });
  cursorY += FS_BRAND * 1.2;

  doc.font(FONT_REGULAR).fontSize(FS_ADDR);
  doc.text(company.address, x0, cursorY, {
    width: LEFT_HEADER_WIDTH,
    lineBreak: false,
  });
  cursorY = doc.y + px(1); // .address margin-bottom: 1px

  doc.text(`Telp : ${company.phone}`, x0, cursorY, {
    width: LEFT_HEADER_WIDTH,
    lineBreak: false,
  });
  const leftBottomY = doc.y;

  /* ---------- KANAN (40%, text-align:left -> TIDAK di-center) ---------- */
  const xRight = PADDING + CONTENT_WIDTH - RIGHT_HEADER_WIDTH;

  doc.font(FONT_BOLD).fontSize(FS_TIPE_INVOICE).fillColor(COLOR_BLACK);
  doc.text("Invoice Pembayaran Kredit", xRight, y0, {
    width: RIGHT_HEADER_WIDTH,
  });
  const rightBottomY = doc.y;

  return Math.max(leftBottomY, rightBottomY);
}

/* ==========================================================
 * GAMBAR: HR (section divider)
 * ========================================================== */
function drawHr(doc: PDFKit.PDFDocument, y: number): number {
  doc
    .save()
    .lineWidth(0.75)
    .strokeColor(COLOR_BLACK)
    .moveTo(PADDING, y)
    .lineTo(PADDING + CONTENT_WIDTH, y)
    .stroke()
    .restore();

  return y;
}

/* ==========================================================
 * GAMBAR: INVOICE INFO (grid transaksi + hr + grid cicilan)
 * ========================================================== */
function drawInvoiceInfo(
  doc: PDFKit.PDFDocument,
  y: number,
  data: InvoicePaymentData,
): number {
  const { meta, customer, kasir, installment } = data;

  const startY = y + INVOICE_INFO_MARGIN_TOP;

  const grid1LeftRows: InfoRowSpec[] = [
    { label: "No. Transaksi", value: meta.noTransaksi },
    { label: "Tgl. Transaksi", value: meta.tglPenjualan },
    { label: "Kasir", value: kasir.nama },
  ];
  const grid1RightRows: InfoRowSpec[] = [
    { label: "Pelanggan", value: customer.nama, bold: true },
    { label: "Tlp.", value: formatPhoneNumber(customer.noWa) },
  ];

  const grid1Height = drawTwoColumnGrid(
    doc,
    PADDING,
    startY,
    GRID_COLUMN_WIDTH,
    grid1LeftRows,
    grid1RightRows,
  );
  const grid1BottomY = startY + grid1Height;

  const hrY = grid1BottomY + GAP_GRID_TO_HR;
  drawHr(doc, hrY);

  const grid2StartY = hrY + GAP_HR_TO_GRID2;

  const grid2LeftRows: InfoRowSpec[] = [
    { label: "Cicilan Ke", value: String(installment.cicilanKe) },
    { label: "Tagihan", value: formatRupiah(installment.tagihan) },
  ];
  const grid2RightRows: InfoRowSpec[] = [
    { label: "Jatuh Tempo", value: installment.jatuhTempo },
    { label: "Status", value: installment.status },
  ];

  const grid2Height = drawTwoColumnGrid(
    doc,
    PADDING,
    grid2StartY,
    GRID_COLUMN_WIDTH,
    grid2LeftRows,
    grid2RightRows,
  );

  return grid2StartY + grid2Height;
}

/* ==========================================================
 * GAMBAR: TABEL
 * ========================================================== */
function getColumnX(colIndex: number): number {
  let x = PADDING;
  for (let i = 0; i < colIndex; i++) {
    x += (TABLE_COLUMNS[i].pct / 100) * CONTENT_WIDTH;
  }
  return x;
}

function getColumnWidth(colIndex: number): number {
  return (TABLE_COLUMNS[colIndex].pct / 100) * CONTENT_WIDTH;
}

function drawTableHeader(doc: PDFKit.PDFDocument, y: number): number {
  doc.font(FONT_BOLD).fontSize(FS_BASE).fillColor(COLOR_BLACK);

  TABLE_COLUMNS.forEach((col, i) => {
    const x = getColumnX(i);
    const w = getColumnWidth(i);
    doc.text(col.label, x + CELL_PAD_X, y + px(6), {
      width: w - CELL_PAD_X * 2,
      align: col.align,
      lineBreak: false,
    });
  });

  const lineY = y + THEAD_HEIGHT;
  doc
    .save()
    .lineWidth(1.125)
    .strokeColor(COLOR_BLACK)
    .moveTo(PADDING, lineY)
    .lineTo(PADDING + CONTENT_WIDTH, lineY)
    .stroke()
    .restore();

  return lineY;
}

function drawTableRow(
  doc: PDFKit.PDFDocument,
  y: number,
  item: InvoicePaymentItem,
  rowOffset: number,
  index: number,
): number {
  doc.font(FONT_REGULAR).fontSize(FS_BASE).fillColor(COLOR_BLACK);

  const cells: string[] = [
    String(rowOffset + index + 1),
    formatRupiah(item.dibayar),
    metodePembayaranLabelOf(item.metodePembayaran),
    item.tanggal,
  ];

  cells.forEach((val, i) => {
    const x = getColumnX(i);
    const w = getColumnWidth(i);
    doc.text(val, x + CELL_PAD_X, y + px(5), {
      width: w - CELL_PAD_X * 2,
      align: TABLE_COLUMNS[i].align,
      lineBreak: false,
    });
  });

  const lineY = y + TABLE_ROW_HEIGHT;
  doc
    .save()
    .lineWidth(0.75)
    .strokeColor(COLOR_BLACK)
    .dash(2, { space: 1.5 })
    .moveTo(PADDING, lineY)
    .lineTo(PADDING + CONTENT_WIDTH, lineY)
    .stroke()
    .undash()
    .restore();

  return lineY;
}

/* ==========================================================
 * GAMBAR: CATATAN (hanya halaman terakhir)
 * ========================================================== */
function drawNotes(doc: PDFKit.PDFDocument, y: number): number {
  let cursorY = y + NOTES_MARGIN_TOP;

  doc.font(FONT_BOLD).fontSize(FS_NOTES_TITLE).fillColor(COLOR_BLACK);
  doc.text("Catatan", PADDING, cursorY, { lineBreak: false });
  cursorY += FS_NOTES_TITLE * 1.2 + NOTES_TITLE_MARGIN_BOTTOM;

  doc.font(FONT_REGULAR).fontSize(FS_NOTES_LI);
  doc.text("1.", PADDING, cursorY, {
    width: NOTES_LI_INDENT,
    lineBreak: false,
  });
  doc.text(
    "Dokumen ini merupakan bukti pembayaran cicilan sesuai rincian di atas.",
    PADDING + NOTES_LI_INDENT,
    cursorY,
    { width: CONTENT_WIDTH - NOTES_LI_INDENT, lineBreak: false },
  );

  return cursorY + NOTES_LI_LINE_HEIGHT;
}

/* ==========================================================
 * GAMBAR: TANDA TANGAN
 * ========================================================== */
function drawSignature(doc: PDFKit.PDFDocument, y: number): void {
  const box1X = PADDING;
  const box2X = PADDING + CONTENT_WIDTH - SIGNATURE_BOX_WIDTH;

  const boxes: Array<{ x: number; label: string }> = [
    { x: box1X, label: "Diketahui oleh" },
    { x: box2X, label: "Diterima oleh" },
  ];

  boxes.forEach(({ x, label }) => {
    doc.font(FONT_REGULAR).fontSize(FS_BASE).fillColor(COLOR_BLACK);
    doc.text(label, x, y, {
      width: SIGNATURE_BOX_WIDTH,
      align: "center",
      lineBreak: false,
    });

    const lineY = y + SIGNATURE_LABEL_HEIGHT + SIGNATURE_SPACE_HEIGHT;
    doc
      .save()
      .lineWidth(0.75)
      .strokeColor(COLOR_BLACK)
      .moveTo(x, lineY)
      .lineTo(x + SIGNATURE_BOX_WIDTH, lineY)
      .stroke()
      .restore();
  });
}

/* ==========================================================
 * GAMBAR: NOMOR HALAMAN
 * ========================================================== */
function drawPageNumber(
  doc: PDFKit.PDFDocument,
  pageIndex: number,
  totalPages: number,
): void {
  doc.font(FONT_REGULAR).fontSize(FS_PAGE_NO).fillColor(COLOR_BLACK);
  doc.text(
    `Halaman ${pageIndex + 1}/${totalPages}`,
    PAGE_WIDTH - PADDING - px(80),
    px(10),
    {
      width: px(80),
      align: "right",
      lineBreak: false,
    },
  );
}

/* ==========================================================
 * FUNGSI UTAMA SERVICE
 * ========================================================== */
export function invoiceKreditPaymentPdf(
  data: InvoicePaymentData,
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        size: [PAGE_WIDTH, PAGE_HEIGHT],
        margin: 0,
        bufferPages: true,
      });

      const chunks: Buffer[] = [];
      doc.on("data", (chunk: Buffer) => chunks.push(chunk));
      doc.on("end", () => resolve(Buffer.concat(chunks)));
      doc.on("error", reject);

      const pages = paginateItems(data.items);
      const totalPages = pages.length;

      pages.forEach((pageItems, pageIndex) => {
        if (pageIndex > 0)
          doc.addPage({ size: [PAGE_WIDTH, PAGE_HEIGHT], margin: 0 });

        const isLastPage = pageIndex === totalPages - 1;
        const rowOffset = pages
          .slice(0, pageIndex)
          .reduce((n, p) => n + p.length, 0);

        drawOuterBorder(doc);

        const headerBottomY = drawHeader(doc, data);
        const invoiceInfoBottomY = drawInvoiceInfo(doc, headerBottomY, data);

        const tableStartY = invoiceInfoBottomY + TABLE_MARGIN_TOP;
        let y = drawTableHeader(doc, tableStartY);

        pageItems.forEach((item, i) => {
          y = drawTableRow(doc, y, item, rowOffset, i);
        });

        if (isLastPage) {
          const afterNotesY = drawNotes(doc, y);
          drawSignature(doc, afterNotesY + SIGNATURE_MARGIN_TOP);
        }

        drawPageNumber(doc, pageIndex, totalPages);
      });

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}

export default invoiceKreditPaymentPdf;
