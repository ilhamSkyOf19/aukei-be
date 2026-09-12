/**
 * invoicePaymentPdfService.ts
 * Service untuk generate PDF bukti pembayaran cicilan
 * yang mereplikasi invoice-payment.ejs + invoice-payment.css terbaru.
 *
 * Ukuran halaman: 9.5in x 6in
 * Konversi: 1 CSS px = 0.75 pt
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

/* ==========================================================
 * KONSTANTA & HELPER KONVERSI
 * ========================================================== */

const PX_TO_PT = 0.75;
const px = (value: number): number => value * PX_TO_PT;

const PAGE_WIDTH = 9.5 * 72;
const PAGE_HEIGHT = 6 * 72;

const PADDING = px(28.8); // 1.8rem
const CONTENT_WIDTH = PAGE_WIDTH - PADDING * 2;

const FONT_REGULAR = "Helvetica";
const FONT_BOLD = "Helvetica-Bold";
const COLOR_BLACK = "#000000";

/* ==========================================================
 * FONT SIZE
 *
 * Mengikuti:
 * * { font-size: 15px; }
 * .brand { 22px; }
 * .ket { 13px; }
 * .address { 11px; }
 * .document-title { 16px; }
 * .info-row p { 14px; }
 * .customer-info { 13px; }
 * table { 14px; }
 * notes { 13px; }
 * signature { 15px; }
 * ========================================================== */

const FS_BASE = px(15);
const FS_BRAND = px(22);
const FS_KET = px(13);
const FS_ADDR = px(11);
const FS_DOCUMENT_TITLE = px(16);
const FS_INFO = px(14);
const FS_CUSTOMER = px(13);
const FS_TABLE = px(14);
const FS_NOTES = px(13);
const FS_SIGN = px(15);
const FS_PAGE_NO = px(15);

/* ==========================================================
 * HEADER
 * ========================================================== */

const LEFT_HEADER_WIDTH = CONTENT_WIDTH * 0.6;
const RIGHT_HEADER_WIDTH = CONTENT_WIDTH * 0.4;

const HEADER_TOP_OFFSET = px(20); // .header margin-top: -20px

const BRAND_GAP = px(8);
const BRAND_DIVIDER_HEIGHT = px(22);
const BRAND_DIVIDER_WIDTH = px(2);

const KET_MARGIN_TOP = px(7);
const ADDRESS_MARGIN_TOP = px(1);

const DOCUMENT_INFO_MARGIN_TOP = px(12);
const CUSTOMER_INFO_MARGIN_TOP = px(12);
const CUSTOMER_NAME_MARGIN_TOP = px(2);
const KASIR_ROW_MARGIN_TOP = px(5);

const INFO_LABEL_WIDTH = px(110);
const INFO_COLON_WIDTH = px(10);
const INFO_ROW_LINE_HEIGHT = FS_INFO * 1.4;

/* ==========================================================
 * SECTION DIVIDER
 * ========================================================== */

const DIVIDER_MARGIN_TOP = px(4);
const DIVIDER_MARGIN_BOTTOM = px(8);

/* ==========================================================
 * CREDIT INFO
 * ========================================================== */

const CREDIT_COLUMN_GAP = px(24);
const CREDIT_COLUMN_WIDTH = (CONTENT_WIDTH - CREDIT_COLUMN_GAP) / 2;
const CREDIT_INFO_MARGIN_TOP = px(4);

/* ==========================================================
 * TABLE
 *
 * CSS:
 * No         6%
 * Dibayar   30%
 * Mtd Bayar 30%
 * Tgl Bayar 34%
 *
 * Header:
 * padding 5px 3px
 * border-top/bottom 1.5px
 *
 * Body:
 * padding 4px 3px
 * ========================================================== */

const TABLE_COLUMNS: TableColumn[] = [
  { label: "No", pct: 6, align: "center" },
  { label: "Dibayar", pct: 30, align: "right" },
  { label: "Mtd. Bayar", pct: 30, align: "left" },
  { label: "Tgl. Bayar", pct: 34, align: "left" },
];

const TABLE_MARGIN_TOP = px(8);
const TABLE_HEADER_PADDING_Y = px(5);
const TABLE_BODY_PADDING_Y = px(4);
const TABLE_HEADER_LINE_HEIGHT = FS_TABLE * 1.2;
const TABLE_BODY_LINE_HEIGHT = FS_TABLE * 1.2;

const THEAD_HEIGHT = TABLE_HEADER_PADDING_Y * 2 + TABLE_HEADER_LINE_HEIGHT;

const TABLE_ROW_HEIGHT = TABLE_BODY_PADDING_Y * 2 + TABLE_BODY_LINE_HEIGHT;

const CELL_PAD_X = px(3);

/* ==========================================================
 * NOTES
 * ========================================================== */

const NOTES_MARGIN_TOP = px(12);
const NOTES_TITLE_MARGIN_BOTTOM = px(5);
const NOTES_LINE_HEIGHT = FS_NOTES * 1.4;
const NOTES_INDENT = px(18);

/* ==========================================================
 * SIGNATURE
 *
 * CSS:
 * width: 70%
 * margin-left: 15%
 * sign-box: 180px
 * sign-space: 58px
 * ========================================================== */

const SIGNATURE_WIDTH = CONTENT_WIDTH * 0.7;
const SIGNATURE_X = PADDING + CONTENT_WIDTH * 0.15;
const SIGNATURE_BOX_WIDTH = px(180);
const SIGNATURE_SPACE_HEIGHT = px(58);
const SIGNATURE_MARGIN_TOP = px(18);
const SIGNATURE_LABEL_HEIGHT = FS_SIGN * 1.35;

/* ==========================================================
 * PAGE NUMBER
 * ========================================================== */

const PAGE_NUMBER_TOP = px(20);
const PAGE_NUMBER_RIGHT = px(40);
const PAGE_NUMBER_WIDTH = px(80);

/* ==========================================================
 * PAGINATION
 * ========================================================== */

const ROWS_PER_PAGE = 12;
const ROWS_LAST_PAGE = 6;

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
 * GAMBAR: INFO ROW
 *
 * CSS:
 * grid-template-columns: 110px 10px 1fr
 * ========================================================== */

function drawInfoRow(
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  label: string,
  value: string,
  rowWidth: number,
  options?: {
    fontSize?: number;
    labelBold?: boolean;
    valueBold?: boolean;
  },
): void {
  const fontSize = options?.fontSize ?? FS_INFO;
  const labelBold = options?.labelBold ?? true;
  const valueBold = options?.valueBold ?? false;

  doc
    .font(labelBold ? FONT_BOLD : FONT_REGULAR)
    .fontSize(fontSize)
    .fillColor(COLOR_BLACK);

  doc.text(label, x, y, {
    width: INFO_LABEL_WIDTH,
    lineBreak: false,
  });

  doc.font(FONT_REGULAR).fontSize(fontSize);

  doc.text(":", x + INFO_LABEL_WIDTH, y, {
    width: INFO_COLON_WIDTH,
    align: "center",
    lineBreak: false,
  });

  doc.font(valueBold ? FONT_BOLD : FONT_REGULAR).fontSize(fontSize);

  doc.text(value, x + INFO_LABEL_WIDTH + INFO_COLON_WIDTH, y, {
    width: rowWidth - INFO_LABEL_WIDTH - INFO_COLON_WIDTH,
    lineBreak: false,
  });
}

/* ==========================================================
 * GAMBAR: HEADER
 *
 * Kiri:
 * company.name | JAVAFON
 * ket
 * address
 * No. Transaksi
 * Tgl. Transaksi
 *
 * Kanan:
 * Invoice Pembayaran Kredit
 * Kepada Yth.
 * customer.nama
 * Tlp.
 * Kasir
 * ========================================================== */

function drawHeader(doc: PDFKit.PDFDocument, data: InvoicePaymentData): number {
  const { company, meta, customer, kasir } = data;

  const x0 = PADDING;
  const y0 = PADDING - HEADER_TOP_OFFSET;

  /* ========================================================
   * LEFT HEADER
   * ======================================================== */

  let cursorY = y0;

  /* BRAND */

  doc.font(FONT_BOLD).fontSize(FS_BRAND).fillColor(COLOR_BLACK);

  const brandNameWidth = doc.widthOfString(company.name);

  doc.text(company.name, x0, cursorY, {
    lineBreak: false,
  });

  const dividerX = x0 + brandNameWidth + BRAND_GAP;

  const dividerY = cursorY + (FS_BRAND - BRAND_DIVIDER_HEIGHT) / 2;

  doc
    .save()
    .lineWidth(BRAND_DIVIDER_WIDTH)
    .strokeColor(COLOR_BLACK)
    .moveTo(dividerX, dividerY)
    .lineTo(dividerX, dividerY + BRAND_DIVIDER_HEIGHT)
    .stroke()
    .restore();

  const javafonX = dividerX + BRAND_GAP;

  doc.text("JAVAFON", javafonX, cursorY, {
    lineBreak: false,
  });

  cursorY += FS_BRAND * 1;

  /* KET */

  cursorY += KET_MARGIN_TOP;

  doc.font(FONT_REGULAR).fontSize(FS_KET);

  doc.text("Aukei distributor JAVAFON Tulang Bawang", x0, cursorY, {
    width: LEFT_HEADER_WIDTH,
    lineBreak: false,
  });

  cursorY += FS_KET * 1.35;

  /* ADDRESS */

  cursorY += ADDRESS_MARGIN_TOP;

  doc.font(FONT_REGULAR).fontSize(FS_ADDR);

  doc.text(company.address, x0, cursorY, {
    width: LEFT_HEADER_WIDTH,
    lineBreak: false,
  });

  cursorY += FS_ADDR * 1.35;

  /* DOCUMENT INFO */

  cursorY += DOCUMENT_INFO_MARGIN_TOP;

  drawInfoRow(
    doc,
    x0,
    cursorY,
    "No. Transaksi",
    meta.noTransaksi,
    LEFT_HEADER_WIDTH,
    { fontSize: FS_INFO },
  );

  cursorY += INFO_ROW_LINE_HEIGHT + px(2);

  drawInfoRow(
    doc,
    x0,
    cursorY,
    "Tgl. Transaksi",
    meta.tglPenjualan,
    LEFT_HEADER_WIDTH,
    { fontSize: FS_INFO },
  );

  const leftHeaderBottom = cursorY + INFO_ROW_LINE_HEIGHT;

  /* ========================================================
   * RIGHT HEADER
   * ======================================================== */

  const rightX = PADDING + LEFT_HEADER_WIDTH;

  let rightCursorY = y0;

  /* DOCUMENT TITLE */

  doc.font(FONT_BOLD).fontSize(FS_DOCUMENT_TITLE).fillColor(COLOR_BLACK);

  doc.text("Invoice Pembayaran Kredit", rightX, rightCursorY, {
    width: RIGHT_HEADER_WIDTH,
    lineBreak: false,
  });

  rightCursorY += FS_DOCUMENT_TITLE * 1.2;

  /* CUSTOMER INFO */

  rightCursorY += CUSTOMER_INFO_MARGIN_TOP;

  doc.font(FONT_BOLD).fontSize(FS_CUSTOMER);

  doc.text("Kepada Yth.", rightX, rightCursorY, {
    width: RIGHT_HEADER_WIDTH,
    lineBreak: false,
  });

  rightCursorY += FS_CUSTOMER * 1.4;

  /* CUSTOMER NAME
   * CSS terbaru: font-weight: 400
   */

  rightCursorY += CUSTOMER_NAME_MARGIN_TOP;

  doc.font(FONT_REGULAR).fontSize(FS_CUSTOMER);

  doc.text(customer.nama, rightX, rightCursorY, {
    width: RIGHT_HEADER_WIDTH,
    lineBreak: false,
  });

  rightCursorY += FS_CUSTOMER * 1.4;

  /* PHONE */

  doc.font(FONT_REGULAR).fontSize(FS_CUSTOMER);

  doc.text(`Tlp. ${formatPhoneNumber(customer.noWa)}`, rightX, rightCursorY, {
    width: RIGHT_HEADER_WIDTH,
    lineBreak: false,
  });

  rightCursorY += FS_CUSTOMER * 1.4;

  /* KASIR */

  rightCursorY += KASIR_ROW_MARGIN_TOP;

  drawInfoRow(
    doc,
    rightX,
    rightCursorY,
    "Kasir",
    kasir.nama,
    RIGHT_HEADER_WIDTH,
    { fontSize: FS_CUSTOMER },
  );

  const rightHeaderBottom = rightCursorY + FS_CUSTOMER * 1.4;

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
 * GAMBAR: CREDIT INFO
 *
 * Kiri:
 * Cicilan Ke
 * Tagihan
 *
 * Kanan:
 * Jatuh Tempo
 * Status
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
    { fontSize: FS_INFO },
  );

  leftY += INFO_ROW_LINE_HEIGHT + px(3);

  drawInfoRow(
    doc,
    leftX,
    leftY,
    "Tagihan",
    formatRupiah(installment.tagihan),
    CREDIT_COLUMN_WIDTH,
    { fontSize: FS_INFO },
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
    { fontSize: FS_INFO },
  );

  rightY += INFO_ROW_LINE_HEIGHT + px(3);

  drawInfoRow(
    doc,
    rightX,
    rightY,
    "Status",
    installment.status,
    CREDIT_COLUMN_WIDTH,
    { fontSize: FS_INFO },
  );

  rightY += INFO_ROW_LINE_HEIGHT;

  return Math.max(leftY, rightY);
}

/* ==========================================================
 * TABLE HELPERS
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

/* ==========================================================
 * TABLE HEADER
 *
 * CSS:
 * border-top: 1.5px
 * border-bottom: 1.5px
 * padding: 5px 3px
 * ========================================================== */

function drawTableHeader(doc: PDFKit.PDFDocument, y: number): number {
  const topLineY = y;

  doc
    .save()
    .lineWidth(1.125)
    .strokeColor(COLOR_BLACK)
    .moveTo(PADDING, topLineY)
    .lineTo(PADDING + CONTENT_WIDTH, topLineY)
    .stroke()
    .restore();

  doc.font(FONT_BOLD).fontSize(FS_TABLE).fillColor(COLOR_BLACK);

  TABLE_COLUMNS.forEach((col, i) => {
    const x = getColumnX(i);
    const w = getColumnWidth(i);

    doc.text(col.label, x + CELL_PAD_X, y + TABLE_HEADER_PADDING_Y, {
      width: w - CELL_PAD_X * 2,
      align: col.align,
      lineBreak: false,
    });
  });

  const bottomLineY = y + THEAD_HEIGHT;

  doc
    .save()
    .lineWidth(1.125)
    .strokeColor(COLOR_BLACK)
    .moveTo(PADDING, bottomLineY)
    .lineTo(PADDING + CONTENT_WIDTH, bottomLineY)
    .stroke()
    .restore();

  return bottomLineY;
}

/* ==========================================================
 * TABLE ROW
 *
 * CSS terbaru tidak memiliki garis di setiap row.
 * Hanya row terakhir halaman terakhir yang diberi border-bottom.
 * ========================================================== */

function drawTableRow(
  doc: PDFKit.PDFDocument,
  y: number,
  item: InvoicePaymentItem,
  rowOffset: number,
  index: number,
  isLastRowOnDocument: boolean,
): number {
  const cells: string[] = [
    String(rowOffset + index + 1),
    formatRupiah(item.dibayar),
    metodePembayaranLabelOf(item.metodePembayaran),
    item.tanggal,
  ];

  doc.font(FONT_REGULAR).fontSize(FS_TABLE).fillColor(COLOR_BLACK);

  cells.forEach((value, i) => {
    const x = getColumnX(i);
    const w = getColumnWidth(i);

    doc.text(value, x + CELL_PAD_X, y + TABLE_BODY_PADDING_Y, {
      width: w - CELL_PAD_X * 2,
      align: TABLE_COLUMNS[i].align,
      lineBreak: false,
    });
  });

  const bottomY = y + TABLE_ROW_HEIGHT;

  if (isLastRowOnDocument) {
    doc
      .save()
      .lineWidth(1.125)
      .strokeColor(COLOR_BLACK)
      .moveTo(PADDING, bottomY)
      .lineTo(PADDING + CONTENT_WIDTH, bottomY)
      .stroke()
      .restore();
  }

  return bottomY;
}

/* ==========================================================
 * NOTES
 * Hanya halaman terakhir.
 * ========================================================== */

function drawNotes(doc: PDFKit.PDFDocument, y: number): number {
  let cursorY = y + NOTES_MARGIN_TOP;

  doc.font(FONT_BOLD).fontSize(FS_NOTES).fillColor(COLOR_BLACK);

  doc.text("Catatan", PADDING, cursorY, {
    lineBreak: false,
  });

  cursorY += FS_NOTES * 1.2 + NOTES_TITLE_MARGIN_BOTTOM;

  doc.font(FONT_REGULAR).fontSize(FS_NOTES);

  doc.text("1.", PADDING, cursorY, {
    width: NOTES_INDENT,
    lineBreak: false,
  });

  doc.text(
    "Dokumen ini merupakan bukti pembayaran cicilan sesuai rincian di atas.",
    PADDING + NOTES_INDENT,
    cursorY,
    {
      width: CONTENT_WIDTH - NOTES_INDENT,
      lineBreak: false,
    },
  );

  return cursorY + NOTES_LINE_HEIGHT;
}

/* ==========================================================
 * SIGNATURE
 *
 * CSS:
 * width: 70%
 * margin-left: 15%
 * sign-box: 180px
 * ========================================================== */

function drawSignature(doc: PDFKit.PDFDocument, y: number): void {
  const leftBoxX = SIGNATURE_X;
  const rightBoxX = SIGNATURE_X + SIGNATURE_WIDTH - SIGNATURE_BOX_WIDTH;

  const boxes = [
    {
      x: leftBoxX,
      label: "Diketahui oleh",
    },
    {
      x: rightBoxX,
      label: "Diterima oleh",
    },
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
 * NOMOR HALAMAN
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
    {
      width: PAGE_NUMBER_WIDTH,
      align: "right",
      lineBreak: false,
    },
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
          doc.addPage({
            size: [PAGE_WIDTH, PAGE_HEIGHT],
            margin: 0,
          });
        }

        const isLastPage = pageIndex === totalPages - 1;

        const rowOffset = pages
          .slice(0, pageIndex)
          .reduce((total, page) => total + page.length, 0);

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

        pageItems.forEach((item, index) => {
          const isLastRowOnDocument =
            isLastPage && index === pageItems.length - 1;

          y = drawTableRow(doc, y, item, rowOffset, index, isLastRowOnDocument);
        });

        if (isLastPage) {
          const afterNotesY = drawNotes(doc, y);

          drawSignature(doc, afterNotesY + SIGNATURE_MARGIN_TOP);
        }

        drawPageNumber(doc, pageIndex, totalPages);
      });

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
}

export default invoiceKreditPaymentPdf;
