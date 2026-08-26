/**
 * invoicePaymentPdfService.ts
 * Service untuk generate PDF bukti pembayaran cicilan (invoice-payment.ejs)
 * menggunakan PDFKit, mereplikasi invoice-payment.ejs + invoice-payment.css
 * (versi terbaru: brand besar + JAVAFON, customer-info di kanan, dst).
 *
 * Ukuran halaman: 9.5in x 5.5in
 * Konversi satuan: 1 css px = 0.75 pt (96px/inch -> 72pt/inch)
 */

import PDFDocument from "pdfkit";
import { paginate } from "../helpers/paginate";
import { PAYMENT_METHOD_TYPE } from "../types/constant.types";
import { formatPhoneNumber } from "../helpers/helpers";
import { formatRupiah } from "../helpers/currency";

/* ==========================================================
 * TYPES
 * ========================================================== */

interface InvoicePaymentCompany {
  name: string;
  address: string;
  phone: string;
}

interface InvoicePaymentMeta {
  noTransaksi: string;
  tglPenjualan: string;
}

interface InvoicePaymentCustomer {
  nama: string;
  noWa?: string | null;
}

interface InvoicePaymentKasir {
  nama: string;
}

interface InvoicePaymentInstallment {
  cicilanKe: number;
  tagihan: number;
  jatuhTempo: string;
  status: string;
}

interface InvoicePaymentItem {
  dibayar: number;
  metodePembayaran: PAYMENT_METHOD_TYPE;
  tanggal: string;
}

interface InvoicePaymentData {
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

/*
 * .invoice { padding: 2rem; } -> 1rem = 16px -> 2rem = 32px
 */
const PADDING = px(32);
const CONTENT_WIDTH = PAGE_WIDTH - PADDING * 2;

/*
 * .header { margin-top: -20px; }
 */
const HEADER_MARGIN_TOP_NEGATIVE = px(20);

const FONT_REGULAR = "Helvetica";
const FONT_BOLD = "Helvetica-Bold";

const COLOR_BLACK = "#000000";

/* =========================================================
 * FONT SIZE (mengikuti CSS terbaru invoice-payment.css)
 * ========================================================= */

const FS_BASE = px(16);
const FS_BRAND = px(30);
const FS_KET = px(15);
const FS_ADDR = px(12);
const FS_DOCUMENT_TITLE = px(18);
const FS_TABLE_HEADER = px(14);
const FS_TABLE_BODY = px(16);
const FS_NOTES_TITLE = px(14);
const FS_NOTES_LI = px(14);
const FS_PAGE_NO = px(12);
const FS_SIGN = px(16);

/* =========================================================
 * HEADER
 *
 * .left-header { width: 60%; }
 * .right-header { width: 40%; }
 * ========================================================= */

const LEFT_HEADER_WIDTH = CONTENT_WIDTH * 0.6;
const RIGHT_HEADER_WIDTH = CONTENT_WIDTH * 0.4;

/* =========================================================
 * BRAND
 *
 * .brand { gap: 14px; }
 * .brand-divider { height: 30px; }
 * ========================================================= */

const BRAND_GAP = px(14);
const BRAND_DIVIDER_HEIGHT = px(30);
const BRAND_DIVIDER_WIDTH = 0.75;

/* =========================================================
 * SPACING antar elemen header
 * ========================================================= */

const KET_MARGIN_TOP = px(7); // .ket { margin-top: 7px; }
const ADDRESS_MARGIN_TOP = px(1); // .address { margin-top: 1px; }
const DOCUMENT_INFO_MARGIN_TOP = px(15); // .document-info { margin-top: 15px; }
const CUSTOMER_INFO_MARGIN_TOP = px(15); // .customer-info { margin-top: 15px; }
const CUSTOMER_NAME_MARGIN_TOP = px(2); // .customer-name { margin-top: 2px; }
const KASIR_ROW_MARGIN_TOP = px(6); // .kasir-row { margin-top: 6px; }

/* =========================================================
 * INFO ROW
 *
 * grid-template-columns: 130px 10px 1fr;
 * gap: 4px; line-height: 1.4
 * ========================================================= */

const INFO_LABEL_WIDTH = px(130);
const INFO_COLON_WIDTH = px(10);
const INFO_ROW_GAP = px(4);
const INFO_ROW_LINE_HEIGHT = FS_BASE * 1.4;

/* =========================================================
 * SECTION DIVIDER
 *
 * .section-divider {
 *   margin-top: 4px;
 *   margin-bottom: 8px;
 * }
 * ========================================================= */

const DIVIDER_MARGIN_TOP = px(4);
const DIVIDER_MARGIN_BOTTOM = px(8);

/* =========================================================
 * INSTALLMENT INFO (.credit-info)
 *
 * width: 100%; grid-template-columns: 1fr 1fr;
 * column-gap: 24px; margin-top: 4px;
 * ========================================================= */

const CREDIT_INFO_WIDTH = CONTENT_WIDTH;
const CREDIT_COLUMN_GAP = px(24);
const CREDIT_COLUMN_WIDTH = (CREDIT_INFO_WIDTH - CREDIT_COLUMN_GAP) / 2;
const CREDIT_INFO_MARGIN_TOP = px(4);

/* =========================================================
 * TABLE
 *
 * .payment-table { margin-top: 14px; table-layout: fixed; }
 *
 * columns (%):
 * No 10, Dibayar 30, Mtd. Bayar 30, Tgl. Bayar 30
 * ========================================================= */

const TABLE_COLUMNS: TableColumn[] = [
  { label: "No", pct: 10, align: "center" },
  { label: "Dibayar", pct: 30, align: "right" },
  { label: "Mtd. Bayar", pct: 30, align: "center" },
  { label: "Tgl. Bayar", pct: 30, align: "center" },
];

const TABLE_MARGIN_TOP = px(14);
const THEAD_HEIGHT = px(40);
const TABLE_ROW_HEIGHT = px(32);
const CELL_PAD_X = px(4);

/* =========================================================
 * NOTES
 *
 * .notes { margin-top: 20px; font-size: 14px; }
 * .notes-title { margin-bottom: 6px; font-weight: bold; }
 * .notes li { line-height: 1.4; }
 * ========================================================= */

const NOTES_MARGIN_TOP = px(20);
const NOTES_TITLE_MARGIN_BOTTOM = px(6);
const NOTES_LI_LINE_HEIGHT = FS_NOTES_LI * 1.4;
const NOTES_LI_INDENT = px(18);

/* =========================================================
 * SIGNATURE
 *
 * .signature { margin-top: 20px; }
 * .sign-box { width: 200px; font-size: 16px; line-height: 1.35; }
 * .sign-space { height: 55px; }
 * ========================================================= */

const SIGNATURE_MARGIN_TOP = px(20);
const SIGNATURE_BOX_WIDTH = px(200);
const SIGNATURE_SPACE_HEIGHT = px(55);
const SIGNATURE_LABEL_HEIGHT = FS_SIGN * 1.35;

/* =========================================================
 * PAGE NUMBER
 *
 * .page { top: 20px; right: 40px; }
 * ========================================================= */

const PAGE_NUMBER_TOP = px(20);
const PAGE_NUMBER_RIGHT = px(40);
const PAGE_NUMBER_WIDTH = px(80);

/* =========================================================
 * PAGINASI
 * ========================================================= */

const ROWS_PER_PAGE = 6;
const ROWS_LAST_PAGE = 2;

function paginateItems(items: InvoicePaymentItem[]): InvoicePaymentItem[][] {
  return paginate(items, ROWS_PER_PAGE, ROWS_LAST_PAGE);
}

/* ==========================================================
 * HELPER FORMAT
 * ========================================================== */

function metodePembayaranLabelOf(metode: PAYMENT_METHOD_TYPE): string {
  if (metode === "CASH") return "Tunai";
  if (metode === "TRANSFER") return "Transfer";
  if (metode === "QRIS") return "QRIS";
  return "";
}

/* ==========================================================
 * GAMBAR: BORDER LUAR
 * ========================================================== */

function drawOuterBorder(doc: PDFKit.PDFDocument): void {
  doc
    .save()
    .dash(3, { space: 2 })
    .lineWidth(0.75)
    .strokeColor(COLOR_BLACK)
    .rect(0.5, 0.5, PAGE_WIDTH - 1, PAGE_HEIGHT - 1)
    .stroke()
    .undash()
    .restore();
}

/* ==========================================================
 * GAMBAR: SATU INFO ROW (generic)
 * ========================================================== */

function drawInfoRow(
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  label: string,
  value: string,
  rowWidth: number,
  fontSize: number = FS_BASE,
): void {
  doc.font(FONT_BOLD).fontSize(fontSize).fillColor(COLOR_BLACK);

  doc.text(label, x, y, { width: INFO_LABEL_WIDTH, lineBreak: false });

  doc.font(FONT_REGULAR).fontSize(fontSize);

  doc.text(":", x + INFO_LABEL_WIDTH, y, {
    width: INFO_COLON_WIDTH,
    align: "center",
    lineBreak: false,
  });

  doc.text(value, x + INFO_LABEL_WIDTH + INFO_COLON_WIDTH, y, {
    width: rowWidth - INFO_LABEL_WIDTH - INFO_COLON_WIDTH,
    lineBreak: false,
  });
}

/* ==========================================================
 * GAMBAR: HEADER
 *
 * Kiri: brand (nama | JAVAFON) -> ket -> address -> document-info
 *       (No. Transaksi, Tgl. Transaksi)
 *
 * Kanan: document-title -> customer-info
 *        (Kepada Yth. -> nama bold -> Tlp -> Kasir)
 * ========================================================== */

function drawHeader(doc: PDFKit.PDFDocument, data: InvoicePaymentData): number {
  const { company, meta, customer, kasir } = data;

  const x0 = PADDING;
  const y0 = PADDING - HEADER_MARGIN_TOP_NEGATIVE;

  /* =======================================================
   * LEFT HEADER
   * ======================================================= */

  let cursorY = y0;

  /* -------- BRAND: company.name | JAVAFON -------- */

  doc.font(FONT_BOLD).fontSize(FS_BRAND).fillColor(COLOR_BLACK);

  const brandNameWidth = doc.widthOfString(company.name);

  doc.text(company.name, x0, cursorY, { lineBreak: false });

  const dividerX = x0 + brandNameWidth + BRAND_GAP;
  const dividerY = cursorY + (FS_BRAND - BRAND_DIVIDER_HEIGHT) / 2;

  doc
    .save()
    .lineWidth(BRAND_DIVIDER_WIDTH * 2)
    .strokeColor(COLOR_BLACK)
    .moveTo(dividerX, dividerY)
    .lineTo(dividerX, dividerY + BRAND_DIVIDER_HEIGHT)
    .stroke()
    .restore();

  const javafonX = dividerX + BRAND_GAP;

  doc.text("JAVAFON", javafonX, cursorY, { lineBreak: false });

  cursorY += FS_BRAND * 1.1;

  /* -------- KET -------- */

  cursorY += KET_MARGIN_TOP;

  doc.font(FONT_REGULAR).fontSize(FS_KET);

  doc.text("Aukei distributor JAVAFON Tulang Bawang", x0, cursorY, {
    width: LEFT_HEADER_WIDTH,
    lineBreak: false,
  });

  cursorY += FS_KET * 1.35;

  /* -------- ADDRESS -------- */

  cursorY += ADDRESS_MARGIN_TOP;

  doc.font(FONT_REGULAR).fontSize(FS_ADDR);

  doc.text(company.address, x0, cursorY, {
    width: LEFT_HEADER_WIDTH,
    lineBreak: false,
  });

  cursorY += FS_ADDR * 1.35;

  /* -------- DOCUMENT INFO (No. Transaksi, Tgl. Transaksi) -------- */

  cursorY += DOCUMENT_INFO_MARGIN_TOP;

  drawInfoRow(
    doc,
    x0,
    cursorY,
    "No. Transaksi",
    meta.noTransaksi,
    LEFT_HEADER_WIDTH,
  );

  cursorY += INFO_ROW_LINE_HEIGHT + INFO_ROW_GAP;

  drawInfoRow(
    doc,
    x0,
    cursorY,
    "Tgl. Transaksi",
    meta.tglPenjualan,
    LEFT_HEADER_WIDTH,
  );

  const leftHeaderBottom = cursorY + INFO_ROW_LINE_HEIGHT;

  /* =======================================================
   * RIGHT HEADER
   * ======================================================= */

  const rightX = PADDING + CONTENT_WIDTH - RIGHT_HEADER_WIDTH;

  let rightCursorY = y0;

  /* -------- DOCUMENT TITLE -------- */

  doc.font(FONT_BOLD).fontSize(FS_DOCUMENT_TITLE).fillColor(COLOR_BLACK);

  doc.text("Invoice Pembayaran Kredit", rightX, rightCursorY, {
    width: RIGHT_HEADER_WIDTH,
  });

  rightCursorY = doc.y;

  /* -------- CUSTOMER INFO -------- */

  rightCursorY += CUSTOMER_INFO_MARGIN_TOP;

  /* Kepada Yth. */

  doc.font(FONT_BOLD).fontSize(FS_SIGN);

  doc.text("Kepada Yth.", rightX, rightCursorY, {
    width: RIGHT_HEADER_WIDTH,
    lineBreak: false,
  });

  rightCursorY += FS_SIGN * 1.4;

  /* Nama pelanggan (bold) */

  rightCursorY += CUSTOMER_NAME_MARGIN_TOP;

  doc.font(FONT_BOLD).fontSize(FS_SIGN);

  doc.text(customer.nama, rightX, rightCursorY, {
    width: RIGHT_HEADER_WIDTH,
    lineBreak: false,
  });

  rightCursorY += FS_SIGN * 1.4;

  /* Telepon pelanggan */

  doc.font(FONT_REGULAR).fontSize(FS_SIGN);

  doc.text(`Tlp. ${formatPhoneNumber(customer.noWa)}`, rightX, rightCursorY, {
    width: RIGHT_HEADER_WIDTH,
    lineBreak: false,
  });

  rightCursorY += FS_SIGN * 1.4;

  /* Kasir (info-row) */

  rightCursorY += KASIR_ROW_MARGIN_TOP;

  drawInfoRow(
    doc,
    rightX,
    rightCursorY,
    "Kasir",
    kasir.nama,
    RIGHT_HEADER_WIDTH,
  );

  const rightHeaderBottom = rightCursorY + INFO_ROW_LINE_HEIGHT;

  /* =======================================================
   * RETURN HEADER BOTTOM
   * ======================================================= */

  return Math.max(leftHeaderBottom, rightHeaderBottom);
}

/* ==========================================================
 * GAMBAR: DIVIDER
 * ========================================================== */

function drawSectionDivider(doc: PDFKit.PDFDocument, y: number): number {
  const lineY = y + DIVIDER_MARGIN_TOP;

  doc
    .save()
    .lineWidth(0.75)
    .strokeColor(COLOR_BLACK)
    .moveTo(PADDING, lineY)
    .lineTo(PADDING + CONTENT_WIDTH, lineY)
    .stroke()
    .restore();

  return lineY + DIVIDER_MARGIN_BOTTOM;
}

/* ==========================================================
 * GAMBAR: INSTALLMENT INFO (Cicilan Ke, Tagihan / Jatuh Tempo, Status)
 * ========================================================== */

function drawInstallmentInfo(
  doc: PDFKit.PDFDocument,
  y: number,
  data: InvoicePaymentData,
): number {
  const { installment } = data;

  const leftX = PADDING;
  const rightX = PADDING + CREDIT_COLUMN_WIDTH + CREDIT_COLUMN_GAP;

  let leftY = y + CREDIT_INFO_MARGIN_TOP;
  let rightY = y + CREDIT_INFO_MARGIN_TOP;

  /* LEFT */

  drawInfoRow(
    doc,
    leftX,
    leftY,
    "Cicilan Ke",
    String(installment.cicilanKe),
    CREDIT_COLUMN_WIDTH,
  );

  leftY += INFO_ROW_LINE_HEIGHT + INFO_ROW_GAP;

  drawInfoRow(
    doc,
    leftX,
    leftY,
    "Tagihan",
    formatRupiah(installment.tagihan),
    CREDIT_COLUMN_WIDTH,
  );

  leftY += INFO_ROW_LINE_HEIGHT;

  /* RIGHT */

  drawInfoRow(
    doc,
    rightX,
    rightY,
    "Jatuh Tempo",
    installment.jatuhTempo,
    CREDIT_COLUMN_WIDTH,
  );

  rightY += INFO_ROW_LINE_HEIGHT + INFO_ROW_GAP;

  drawInfoRow(
    doc,
    rightX,
    rightY,
    "Status",
    installment.status,
    CREDIT_COLUMN_WIDTH,
  );

  rightY += INFO_ROW_LINE_HEIGHT;

  return Math.max(leftY, rightY);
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
  doc.font(FONT_BOLD).fontSize(FS_TABLE_HEADER).fillColor(COLOR_BLACK);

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
  doc.font(FONT_REGULAR).fontSize(FS_TABLE_BODY).fillColor(COLOR_BLACK);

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
    doc.font(FONT_REGULAR).fontSize(FS_SIGN).fillColor(COLOR_BLACK);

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
    PAGE_WIDTH - PAGE_NUMBER_RIGHT - PAGE_NUMBER_WIDTH,
    PAGE_NUMBER_TOP,
    { width: PAGE_NUMBER_WIDTH, align: "right", lineBreak: false },
  );
}

/* ==========================================================
 * FUNGSI UTAMA SERVICE
 * ========================================================== */

function invoiceKreditPaymentPdf(data: InvoicePaymentData): Promise<Buffer> {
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
        if (pageIndex > 0) {
          doc.addPage({ size: [PAGE_WIDTH, PAGE_HEIGHT], margin: 0 });
        }

        const isLastPage = pageIndex === totalPages - 1;

        const rowOffset = pages
          .slice(0, pageIndex)
          .reduce((n, p) => n + p.length, 0);

        drawOuterBorder(doc);

        const headerBottomY = drawHeader(doc, data);

        const installmentInfoStart = drawSectionDivider(doc, headerBottomY);

        const installmentInfoBottomY = drawInstallmentInfo(
          doc,
          installmentInfoStart,
          data,
        );

        const tableStartY = installmentInfoBottomY + TABLE_MARGIN_TOP;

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
