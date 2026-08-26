import PDFDocument from "pdfkit";
import { TempoScheduleItem } from "../models/invoice.model";
import { paginateKredit } from "../helpers/paginate";
import { formatRupiah } from "../helpers/currency";

/* =========================================================
 * TYPES
 * ========================================================= */

export interface InvoiceKreditCompany {
  name: string;
  address: string;
  phone: string;
}

export interface InvoiceKreditMeta {
  noTransaksi: string;
  tglPenjualan: string;

  totalTagihan: number;
  uangMuka: number;
  sisaTagihan: number;

  periodeWeeks: number;
  periodeDays: number;

  jumlahCicilan: number;

  tenorWeeks: number;
  tenorDays: number;
}

export interface InvoiceKreditCustomer {
  nama: string;
  noWa?: string | null;
}

export interface InvoiceKreditKasir {
  nama: string;
}

export interface InvoiceKreditData {
  company: InvoiceKreditCompany;
  meta: InvoiceKreditMeta;
  customer: InvoiceKreditCustomer;
  kasir: InvoiceKreditKasir;
  installments: TempoScheduleItem[];
}

/* =========================================================
 * PAGE
 *
 * CSS:
 * @page {
 *   size: 9.5in 5.5in;
 *   margin: 0;
 * }
 *
 * 1 inch = 72pt
 * ========================================================= */

const PAGE_WIDTH = 9.5 * 72;
const PAGE_HEIGHT = 5.5 * 72;

/* =========================================================
 * CSS PX -> PDF POINT
 *
 * 96px = 1 inch (browser)
 * 72pt = 1 inch (pdf)
 * 1px = 0.75pt
 * ========================================================= */

const PX_TO_PT = 0.75;

function px(value: number): number {
  return value * PX_TO_PT;
}

/* =========================================================
 * INVOICE CSS VALUES
 *
 * .invoice { padding: 2rem; } -> 1rem = 16px (root font-size)
 * 2rem = 32px
 * ========================================================= */

const INVOICE_PADDING = px(32);

/*
 * .header { margin-top: -20px; }
 */
const HEADER_MARGIN_TOP_NEGATIVE = px(20);

/* =========================================================
 * CONTENT
 * ========================================================= */

const CONTENT_WIDTH = PAGE_WIDTH - INVOICE_PADDING * 2;

/* =========================================================
 * FONT
 * ========================================================= */

const FONT_REGULAR = "Helvetica";
const FONT_BOLD = "Helvetica-Bold";

/* =========================================================
 * FONT SIZE
 *
 * mengikuti CSS terbaru:
 *
 * * { font-size: 16px; }
 * .brand, .brand-name, .brand-javafon { font-size: 30px; }
 * .ket { font-size: 15px; }
 * .address { font-size: 12px; }
 * .document-title { font-size: 18px; }
 * .kepada-title / .customer-name / .customer-phone / .info-row p { font-size: 16px; }
 * .installment-table th { font-size: 14px; }
 * .installment-table td { font-size: 16px; }
 * .notes { font-size: 14px; }
 * .page p { font-size: 12px; }
 * .sign-box { font-size: 16px; }
 * ========================================================= */

const FS_BASE = px(16);
const FS_BRAND = px(30);
const FS_KET = px(15);
const FS_ADDRESS = px(12);
const FS_DOCUMENT_TITLE = px(18);
const FS_TABLE_HEADER = px(14);
const FS_TABLE_BODY = px(16);
const FS_NOTES = px(14);
const FS_PAGE = px(12);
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
 * .brand-divider { height: 30px; border-left: 2px solid #000; }
 * ========================================================= */

const BRAND_GAP = px(14);
const BRAND_DIVIDER_HEIGHT = px(30);
const BRAND_DIVIDER_WIDTH = 0.75; // border 1px (visual line width in pt, close to 2px css)

/* =========================================================
 * SPACING (margin-top antar elemen header)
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
 * flex gap: 4px (document-info / customer-info / credit-info .info-column)
 * line-height: 1.4
 * ========================================================= */

const INFO_LABEL_WIDTH = px(130);
const INFO_COLON_WIDTH = px(10);
const INFO_ROW_GAP = px(4);
const INFO_LINE_HEIGHT = FS_BASE * 1.4;

/* =========================================================
 * CREDIT INFO
 *
 * .credit-info {
 *   width: 100%;
 *   grid-template-columns: 1fr 1fr;
 *   column-gap: 24px;
 *   margin-top: 4px;
 * }
 * ========================================================= */

const CREDIT_INFO_WIDTH = CONTENT_WIDTH;
const CREDIT_COLUMN_GAP = px(24);
const CREDIT_COLUMN_WIDTH = (CREDIT_INFO_WIDTH - CREDIT_COLUMN_GAP) / 2;
const CREDIT_INFO_MARGIN_TOP = px(4);

/* =========================================================
 * SECTION DIVIDER
 *
 * .section-divider {
 *   margin-top: 4px;
 *   margin-bottom: 8px;
 *   border-top: 1px solid #000;
 * }
 * ========================================================= */

const DIVIDER_MARGIN_TOP = px(4);
const DIVIDER_MARGIN_BOTTOM = px(8);

/* =========================================================
 * TABLE
 *
 * .installment-table { margin-top: 10px; table-layout: fixed; }
 *
 * columns (%):
 * No 6, Cicilan 12, Jatuh Tempo 22, Nominal 22, Status 18, Tgl. Lunas 20
 * ========================================================= */

interface TableColumn {
  key: "no" | "cicilan" | "jatuhTempo" | "nominal" | "status" | "tanggalLunas";
  label: string;
  pct: number;
  align: "left" | "center" | "right";
}

const TABLE_COLUMNS: TableColumn[] = [
  { key: "no", label: "No", pct: 6, align: "center" },
  { key: "cicilan", label: "Cicilan", pct: 12, align: "center" },
  { key: "jatuhTempo", label: "Jatuh Tempo", pct: 22, align: "left" },
  { key: "nominal", label: "Nominal", pct: 22, align: "right" },
  { key: "status", label: "Status", pct: 18, align: "center" },
  { key: "tanggalLunas", label: "Tgl. Lunas", pct: 20, align: "center" },
];

const TABLE_MARGIN_TOP = px(10);

/*
 * Tinggi baris fixed agar pagination PDF konsisten.
 * Disesuaikan naik proporsional karena font body naik
 * dari 12px -> 16px (rasio 4/3).
 */
const TABLE_HEADER_HEIGHT = px(40);
const TABLE_ROW_HEIGHT = px(32);
const TABLE_CELL_PADDING_X = px(4);

/* =========================================================
 * NOTES
 *
 * .notes { margin-top: 14px; font-size: 14px; }
 * .notes-title { margin-bottom: 6px; font-weight: bold; }
 * .notes li { line-height: 1.4; }
 * ========================================================= */

const NOTES_MARGIN_TOP = px(14);
const NOTES_TITLE_MARGIN_BOTTOM = px(6);
const NOTES_LINE_HEIGHT = FS_NOTES * 1.4;

/* =========================================================
 * SIGNATURE
 *
 * .signature { margin-top: 18px; }
 * .sign-box { width: 200px; font-size: 16px; line-height: 1.35; }
 * .sign-space { height: 55px; }
 * ========================================================= */

const SIGNATURE_MARGIN_TOP = px(18);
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
 * PAGINATION
 * ========================================================= */

function paginate<T>(
  items: T[],
  maxRows: number,
  lastPageMaxRows: number,
): T[][] {
  if (maxRows <= 0 || lastPageMaxRows <= 0) {
    throw new Error("Jumlah baris harus lebih dari 0");
  }

  if (items.length === 0) {
    return [[]];
  }

  if (items.length <= lastPageMaxRows) {
    return [items];
  }

  const pages: T[][] = [];

  for (let i = 0; i < items.length; i += maxRows) {
    pages.push(items.slice(i, i + maxRows));
  }

  const lastPage = pages.pop()!;

  if (lastPage.length <= lastPageMaxRows) {
    pages.push(lastPage);
    return pages;
  }

  const splitIndex = lastPage.length - lastPageMaxRows;

  pages.push(lastPage.slice(0, splitIndex));
  pages.push(lastPage.slice(splitIndex));

  return pages;
}

/* =========================================================
 * OUTER BORDER
 *
 * .invoice { border: 1px dashed #000; }
 * ========================================================= */

function drawOuterBorder(doc: PDFKit.PDFDocument): void {
  doc
    .save()
    .dash(3, { space: 2 })
    .lineWidth(0.75)
    .strokeColor("#000000")
    .rect(0.5, 0.5, PAGE_WIDTH - 1, PAGE_HEIGHT - 1)
    .stroke()
    .undash()
    .restore();
}

/* =========================================================
 * INFO ROW (generic)
 *
 * HTML:
 * <div class="info-row">
 *   <p class="label">...</p>
 *   <p class="colon">:</p>
 *   <p class="value">...</p>
 * </div>
 * ========================================================= */

function drawInfoRow(
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  label: string,
  value: string | number | null | undefined,
  rowWidth: number,
  fontSize: number = FS_BASE,
): void {
  doc.font(FONT_BOLD).fontSize(fontSize).fillColor("#000000");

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

  doc.text(
    value === null || value === undefined ? "" : String(value),
    x + INFO_LABEL_WIDTH + INFO_COLON_WIDTH,
    y,
    {
      width: rowWidth - INFO_LABEL_WIDTH - INFO_COLON_WIDTH,
      lineBreak: false,
    },
  );
}

/* =========================================================
 * HEADER
 * ========================================================= */

function drawHeader(doc: PDFKit.PDFDocument, data: InvoiceKreditData): number {
  const { company, meta, customer, kasir } = data;

  const x0 = INVOICE_PADDING;

  /*
   * .header { margin-top: -20px; }
   */
  const y0 = INVOICE_PADDING - HEADER_MARGIN_TOP_NEGATIVE;

  /* =======================================================
   * LEFT HEADER
   * ======================================================= */

  let cursorY = y0;

  /* -------- BRAND: company.name | JAVAFON -------- */

  doc.font(FONT_BOLD).fontSize(FS_BRAND).fillColor("#000000");

  const brandNameWidth = doc.widthOfString(company.name);

  doc.text(company.name, x0, cursorY, { lineBreak: false });

  const dividerX = x0 + brandNameWidth + BRAND_GAP;
  const dividerY = cursorY + (FS_BRAND - BRAND_DIVIDER_HEIGHT) / 2;

  doc
    .save()
    .lineWidth(BRAND_DIVIDER_WIDTH * 2)
    .strokeColor("#000000")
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

  doc.font(FONT_REGULAR).fontSize(FS_ADDRESS);

  doc.text(company.address, x0, cursorY, {
    width: LEFT_HEADER_WIDTH,
    lineBreak: false,
  });

  cursorY += FS_ADDRESS * 1.35;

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

  cursorY += INFO_LINE_HEIGHT + INFO_ROW_GAP;

  drawInfoRow(
    doc,
    x0,
    cursorY,
    "Tgl. Transaksi",
    meta.tglPenjualan,
    LEFT_HEADER_WIDTH,
  );

  const leftHeaderBottom = cursorY + INFO_LINE_HEIGHT;

  /* =======================================================
   * RIGHT HEADER
   * ======================================================= */

  const rightX = INVOICE_PADDING + CONTENT_WIDTH - RIGHT_HEADER_WIDTH;

  let rightCursorY = y0;

  /* -------- DOCUMENT TITLE -------- */

  doc.font(FONT_BOLD).fontSize(FS_DOCUMENT_TITLE).fillColor("#000000");

  doc.text("Kredit", rightX, rightCursorY, {
    width: RIGHT_HEADER_WIDTH,
    lineBreak: false,
  });

  rightCursorY += FS_DOCUMENT_TITLE * 1.2;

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

  doc.text(`Tlp. ${customer.noWa || "-"}`, rightX, rightCursorY, {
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

  const rightHeaderBottom = rightCursorY + INFO_LINE_HEIGHT;

  /* =======================================================
   * RETURN HEADER BOTTOM (posisi terendah antara kiri & kanan)
   * ======================================================= */

  return Math.max(leftHeaderBottom, rightHeaderBottom);
}

/* =========================================================
 * DIVIDER
 * ========================================================= */

function drawSectionDivider(doc: PDFKit.PDFDocument, y: number): number {
  const lineY = y + DIVIDER_MARGIN_TOP;

  doc
    .save()
    .lineWidth(0.75)
    .strokeColor("#000000")
    .moveTo(INVOICE_PADDING, lineY)
    .lineTo(INVOICE_PADDING + CONTENT_WIDTH, lineY)
    .stroke()
    .restore();

  return lineY + DIVIDER_MARGIN_BOTTOM;
}

/* =========================================================
 * CREDIT INFORMATION (3 kiri / 3 kanan)
 * ========================================================= */

function drawCreditInfo(
  doc: PDFKit.PDFDocument,
  y: number,
  data: InvoiceKreditData,
): number {
  const { meta } = data;

  const x0 = INVOICE_PADDING;
  const leftX = x0;
  const rightX = x0 + CREDIT_COLUMN_WIDTH + CREDIT_COLUMN_GAP;

  let leftY = y + CREDIT_INFO_MARGIN_TOP;
  let rightY = y + CREDIT_INFO_MARGIN_TOP;

  /* LEFT */

  drawInfoRow(
    doc,
    leftX,
    leftY,
    "Total Tagihan",
    formatRupiah(meta.totalTagihan),
    CREDIT_COLUMN_WIDTH,
  );

  leftY += INFO_LINE_HEIGHT + INFO_ROW_GAP;

  drawInfoRow(
    doc,
    leftX,
    leftY,
    "Uang Muka",
    formatRupiah(meta.uangMuka),
    CREDIT_COLUMN_WIDTH,
  );

  leftY += INFO_LINE_HEIGHT + INFO_ROW_GAP;

  drawInfoRow(
    doc,
    leftX,
    leftY,
    "Sisa Tagihan",
    formatRupiah(meta.sisaTagihan),
    CREDIT_COLUMN_WIDTH,
  );

  leftY += INFO_LINE_HEIGHT;

  /* RIGHT */

  drawInfoRow(
    doc,
    rightX,
    rightY,
    "Periode",
    `${meta.periodeWeeks} Minggu / ${meta.periodeDays} Hari`,
    CREDIT_COLUMN_WIDTH,
  );

  rightY += INFO_LINE_HEIGHT + INFO_ROW_GAP;

  drawInfoRow(
    doc,
    rightX,
    rightY,
    "Jumlah Cicilan",
    `${meta.jumlahCicilan} Kali`,
    CREDIT_COLUMN_WIDTH,
  );

  rightY += INFO_LINE_HEIGHT + INFO_ROW_GAP;

  drawInfoRow(
    doc,
    rightX,
    rightY,
    "Tenor",
    `${meta.tenorWeeks} Minggu / ${meta.tenorDays} Hari`,
    CREDIT_COLUMN_WIDTH,
  );

  rightY += INFO_LINE_HEIGHT;

  return Math.max(leftY, rightY);
}

/* =========================================================
 * TABLE COLUMN POSITION
 * ========================================================= */

function getTableColumnX(index: number): number {
  let x = INVOICE_PADDING;

  for (let i = 0; i < index; i++) {
    x += (TABLE_COLUMNS[i].pct / 100) * CONTENT_WIDTH;
  }

  return x;
}

function getTableColumnWidth(index: number): number {
  return (TABLE_COLUMNS[index].pct / 100) * CONTENT_WIDTH;
}

/* =========================================================
 * TABLE HEADER
 * ========================================================= */

function drawTableHeader(doc: PDFKit.PDFDocument, y: number): number {
  doc.font(FONT_BOLD).fontSize(FS_TABLE_HEADER).fillColor("#000000");

  TABLE_COLUMNS.forEach((column, index) => {
    const x = getTableColumnX(index);
    const width = getTableColumnWidth(index);

    doc.text(column.label, x + TABLE_CELL_PADDING_X, y + px(6), {
      width: width - TABLE_CELL_PADDING_X * 2,
      align: column.align,
      lineBreak: false,
    });
  });

  const lineY = y + TABLE_HEADER_HEIGHT;

  doc
    .save()
    .lineWidth(1.125)
    .strokeColor("#000000")
    .moveTo(INVOICE_PADDING, lineY)
    .lineTo(INVOICE_PADDING + CONTENT_WIDTH, lineY)
    .stroke()
    .restore();

  return lineY;
}

/* =========================================================
 * TABLE ROW
 * ========================================================= */

function drawTableRow(
  doc: PDFKit.PDFDocument,
  y: number,
  item: TempoScheduleItem,
  rowOffset: number,
  index: number,
  isLastRow: boolean = false,
): number {
  const values = [
    String(rowOffset + index + 1),
    `Ke-${item.cicilanKe}`,
    item.jatuhTempo,
    formatRupiah(item.nominal),
    item.status === "LUNAS" ? "Lunas" : "Belum Lunas",
    item.tanggalLunas ?? "-",
  ];

  doc.font(FONT_REGULAR).fontSize(FS_TABLE_BODY).fillColor("#000000");

  values.forEach((value, i) => {
    const column = TABLE_COLUMNS[i];
    const x = getTableColumnX(i);
    const width = getTableColumnWidth(i);

    doc.text(value, x + TABLE_CELL_PADDING_X, y + px(5), {
      width: width - TABLE_CELL_PADDING_X * 2,
      align: column.align,
      lineBreak: false,
    });
  });

  const lineY = y + TABLE_ROW_HEIGHT;

  if (isLastRow) {
    doc
      .save()
      .lineWidth(1.125)
      .strokeColor("#000000")
      .moveTo(INVOICE_PADDING, lineY)
      .lineTo(INVOICE_PADDING + CONTENT_WIDTH, lineY)
      .stroke()
      .restore();
  } else {
    doc
      .save()
      .dash(2, { space: 1.5 })
      .lineWidth(0.75)
      .strokeColor("#000000")
      .moveTo(INVOICE_PADDING, lineY)
      .lineTo(INVOICE_PADDING + CONTENT_WIDTH, lineY)
      .stroke()
      .undash()
      .restore();
  }

  return lineY;
}

/* =========================================================
 * NOTES
 * ========================================================= */

/* =========================================================
 * NOTES
 *
 * HTML terbaru:
 *
 * <span class="notes">
 *   Simpan dokumen ini sebagai jadwal pembayaran cicilan.
 * </span>
 *
 * CSS:
 *
 * .notes {
 *   margin-top: 14px;
 *   font-size: 14px;
 *   line-height: 1.4;
 * }
 * ========================================================= */

function drawNotes(doc: PDFKit.PDFDocument, y: number): number {
  const cursorY = y + NOTES_MARGIN_TOP;

  doc.font(FONT_REGULAR).fontSize(FS_NOTES).fillColor("#000000");

  doc.text(
    "Simpan dokumen ini sebagai jadwal pembayaran cicilan.",
    INVOICE_PADDING,
    cursorY,
    {
      width: CREDIT_INFO_WIDTH,
      lineBreak: false,
    },
  );

  return cursorY + NOTES_LINE_HEIGHT;
}

/* =========================================================
 * SIGNATURE
 * ========================================================= */

function drawSignature(doc: PDFKit.PDFDocument, y: number): number {
  const box1X = INVOICE_PADDING;
  const box2X = INVOICE_PADDING + CONTENT_WIDTH - SIGNATURE_BOX_WIDTH;

  const signatureY = y + SIGNATURE_MARGIN_TOP;

  const boxes = [
    { x: box1X, label: "Diketahui oleh" },
    { x: box2X, label: "Diterima oleh" },
  ];

  boxes.forEach(({ x, label }) => {
    doc.font(FONT_REGULAR).fontSize(FS_SIGN).fillColor("#000000");

    doc.text(label, x, signatureY, {
      width: SIGNATURE_BOX_WIDTH,
      align: "center",
      lineBreak: false,
    });

    const lineY = signatureY + SIGNATURE_LABEL_HEIGHT + SIGNATURE_SPACE_HEIGHT;

    doc
      .save()
      .lineWidth(0.75)
      .strokeColor("#000000")
      .moveTo(x, lineY)
      .lineTo(x + SIGNATURE_BOX_WIDTH, lineY)
      .stroke()
      .restore();
  });

  return signatureY + SIGNATURE_LABEL_HEIGHT + SIGNATURE_SPACE_HEIGHT;
}

/* =========================================================
 * PAGE NUMBER
 * ========================================================= */

function drawPageNumber(
  doc: PDFKit.PDFDocument,
  pageIndex: number,
  totalPages: number,
): void {
  doc.font(FONT_REGULAR).fontSize(FS_PAGE).fillColor("#000000");

  doc.text(
    `Halaman ${pageIndex + 1}/${totalPages}`,
    PAGE_WIDTH - PAGE_NUMBER_RIGHT - PAGE_NUMBER_WIDTH,
    PAGE_NUMBER_TOP,
    { width: PAGE_NUMBER_WIDTH, align: "right", lineBreak: false },
  );
}

/* =========================================================
 * MAIN SERVICE
 * ========================================================= */

/**
 * Generate invoice kredit PDF.
 *
 * Layout mengikuti (100% sinkron):
 * invoice-kredit.ejs + invoice-kredit.css (versi terbaru)
 *
 * Ukuran: 9.5 × 5.5 inch
 *
 * @returns Promise<Buffer>
 */
export function invoiceKreditPdf(data: InvoiceKreditData): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        size: [PAGE_WIDTH, PAGE_HEIGHT],
        margin: 0,
        bufferPages: true,
      });

      const chunks: Buffer[] = [];

      doc.on("data", (chunk: Buffer) => {
        chunks.push(chunk);
      });

      doc.on("end", () => {
        resolve(Buffer.concat(chunks));
      });

      doc.on("error", reject);

      const pages = paginateKredit<TempoScheduleItem>(data.installments, 7);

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

        const headerBottom = drawHeader(doc, data);

        const creditInfoStart = drawSectionDivider(doc, headerBottom);

        const creditInfoBottom = drawCreditInfo(doc, creditInfoStart, data);

        const tableStartY = creditInfoBottom + TABLE_MARGIN_TOP;

        let y = drawTableHeader(doc, tableStartY);

        pageItems.forEach((item, index) => {
          const isVeryLastRow = isLastPage && index === pageItems.length - 1;
          y = drawTableRow(doc, y, item, rowOffset, index, isVeryLastRow);
        });

        if (isLastPage) {
          const notesBottom = drawNotes(doc, y);
          drawSignature(doc, notesBottom);
        }

        drawPageNumber(doc, pageIndex, totalPages);
      });

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
}

export default invoiceKreditPdf;
