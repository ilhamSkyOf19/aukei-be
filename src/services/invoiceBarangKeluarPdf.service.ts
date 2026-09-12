/**
 * invoiceBarangKeluarPdfService.ts
 *
 * Service generate PDF "Barang Keluar" menggunakan PDFKit.
 * Layout disamakan dengan invoice-barang-keluar.ejs + CSS v5.
 *
 * Ukuran halaman:
 * 9.5in x 6in
 *
 * Toggle owner:
 * - owner = true  -> Harga Modal + Total Nilai + summary lengkap + Grand Total
 * - owner = false -> hanya No, Nama, Kode, Total Item
 *
 * Konversi:
 * 1 CSS px = 0.75 pt
 */

import PDFDocument from "pdfkit";
import { paginate } from "../helpers/paginate";
import { formatTanggalPanjang } from "../helpers/helpers";
import { formatAngka, formatRupiah } from "../helpers/currency";

/* ==========================================================
 * TYPES
 * ========================================================== */

interface InvoiceCompany {
  name: string;
  address: string;
  phone: string;
}

interface BarangKeluarMeta {
  kodeReferensi: string;
  tanggal: string | Date;
  author?: string | null;
  jenisKeluar?: string | null;
}

interface ProdukInfo {
  kode?: string | null;
  nama: string;
}

interface BarangKeluarItem {
  produk: ProdukInfo;
  hargaModalSatuan: number;
  jumlahStok: number;
}

interface BarangKeluarSummary {
  keterangan?: string | null;
  totalItem: number;
  totalNilai: number;
  terbilang?: string | null;
}

interface InvoiceBarangKeluarData {
  company: InvoiceCompany;
  meta: BarangKeluarMeta;
  items: BarangKeluarItem[];
  summary: BarangKeluarSummary;
  owner?: boolean;
}

interface TableColumn {
  key: "no" | "nama" | "kode" | "harga" | "item" | "nilai";
  label: string;
  pct: number;
  align: "left" | "center" | "right";
}

/* ==========================================================
 * CONSTANTS
 * ========================================================== */

const PX_TO_PT = 0.75;

const px = (value: number): number => value * PX_TO_PT;

/* ==========================================================
 * PAGE
 * ========================================================== */

const PAGE_WIDTH = 9.5 * 72;
const PAGE_HEIGHT = 6 * 72;

/* ==========================================================
 * INVOICE / PADDING
 * ========================================================== */

/*
 * CSS:
 *
 * .invoice {
 *   width: 9.5in;
 *   height: 6in;
 *   padding: 1.8rem;
 *   padding-top: 3rem;
 * }
 *
 * CSS rem default = 16px.
 */

const PADDING_X = px(1.8 * 16);
const PADDING_TOP = px(3 * 16);

const CONTENT_WIDTH = PAGE_WIDTH - PADDING_X * 2;

/*
 * CSS:
 * border: 1px dashed #000;
 */
const OUTER_BORDER_WIDTH = 0.75;

/* ==========================================================
 * FONT
 * ========================================================== */

const FONT_REGULAR = "Helvetica";
const FONT_BOLD = "Helvetica-Bold";
const FONT_ITALIC = "Helvetica-Oblique";

const COLOR_BLACK = "#000000";

/* ==========================================================
 * FONT SIZE
 *
 * Mengikuti CSS invoice-barang-keluar.css v5:
 *
 * global          15px
 * brand           22px
 * ket             13px
 * address         11px
 * document-title  16px
 * info            14px
 * table header    14px
 * table body      14px
 * summary text    14px
 * summary label   15px
 * terbilang       13px
 * grand total     16px
 * signature       15px
 * page            15px
 * ========================================================== */

const FS_BRAND = px(22);
const FS_KET = px(13);
const FS_ADDRESS = px(11);
const FS_DOCUMENT_TITLE = px(16);
const FS_INFO = px(14);
const FS_TABLE_HEADER = px(14);
const FS_TABLE_BODY = px(14);
const FS_SUMMARY = px(14);
const FS_SUMMARY_LABEL = px(15);
const FS_TERBILANG = px(13);
const FS_GRAND_TOTAL = px(16);
const FS_SIGNATURE = px(15);
const FS_PAGE = px(15);

/* ==========================================================
 * HEADER
 *
 * CSS:
 * .left-header  { width: 60%; }
 * .right-header { width: 40%; }
 * .header       { margin-top: -20px; margin-bottom: 8px; }
 * ========================================================== */

const LEFT_HEADER_WIDTH = CONTENT_WIDTH * 0.6;
const RIGHT_HEADER_WIDTH = CONTENT_WIDTH * 0.4;

const HEADER_MARGIN_TOP = px(-20);
const HEADER_MARGIN_BOTTOM = px(8);

/* ==========================================================
 * BRAND
 *
 * CSS:
 * .brand         { gap: 8px; }
 * .brand-divider { height: 22px; }
 * ========================================================== */

const BRAND_GAP = px(8);
const BRAND_DIVIDER_HEIGHT = px(22);

/* ==========================================================
 * DOCUMENT INFO
 *
 * CSS:
 * .info-row { grid-template-columns: 110px 10px 1fr; }
 *
 * Barang Keluar punya DUA grup document-info sejajar
 * (kiri: Kode Referensi + Tanggal, kanan: Dibuat Oleh +
 * Jenis Keluar), berbeda dari Barang Masuk yang cuma
 * satu kolom.
 * ========================================================== */

const INFO_LABEL_WIDTH = px(110);
const INFO_COLON_WIDTH = px(10);
const INFO_ROW_GAP = px(2);
const INFO_LINE_HEIGHT = FS_INFO * 1.4;

const DOCUMENT_INFO_MARGIN_TOP = px(12);
const DOCUMENT_INFO_GAP = px(48);

const DOCUMENT_INFO_LEFT_WIDTH = CONTENT_WIDTH * 0.5;
const DOCUMENT_INFO_RIGHT_WIDTH =
  CONTENT_WIDTH - DOCUMENT_INFO_LEFT_WIDTH - DOCUMENT_INFO_GAP;

/* ==========================================================
 * TABLE
 *
 * CSS th/td: padding 5px 3px / 4px 3px
 *
 * OWNER:
 * No 5% | Nama 29% | Kode 16% | Harga Modal 17% | Item 11% | Nilai 22%
 *
 * NON OWNER:
 * No, Nama, Kode, Total Item (persentase dinormalisasi ke 100%)
 * ========================================================== */

const TABLE_MARGIN_TOP = px(8);

const TABLE_HEADER_PADDING_Y = px(5);
const TABLE_BODY_PADDING_Y = px(4);
const TABLE_CELL_PADDING_X = px(3);

const TABLE_HEADER_LINE_WIDTH = 1.125; // CSS 1.5px

/*
 * Mengikuti CSS invoice-barang-keluar.css:
 *
 * .col-no    = 5%
 * .col-kode  = 7%
 * .col-harga = 14%
 * .col-box   = 9%  (tidak dipakai di EJS Barang Keluar)
 * .col-isi   = 12% (tidak dipakai di EJS Barang Keluar)
 * .col-item  = 12%
 * .col-nilai = 16%
 *
 * Karena .col-nama tidak memiliki width, browser dengan
 * table-layout: fixed memberikan sisa lebar kepada Nama Barang.
 *
 * OWNER:
 * No 5% | Nama 46% | Kode 7% | Harga 14% | Item 12% | Nilai 16%
 *
 * Total = 100%.
 */
const OWNER_COLUMNS: TableColumn[] = [
  { key: "no", label: "No", pct: 5, align: "center" },
  { key: "nama", label: "Nama Barang", pct: 46, align: "left" },
  { key: "kode", label: "Kode", pct: 7, align: "left" },
  { key: "harga", label: "Hrg. Modal", pct: 14, align: "right" },
  { key: "item", label: "Total Item", pct: 12, align: "center" },
  { key: "nilai", label: "Total Nilai", pct: 16, align: "right" },
];

/*
 * NON OWNER:
 * No 5% | Nama 76% | Kode 7% | Total Item 12%
 *
 * Total = 100%.
 */
const NON_OWNER_BASE_COLUMNS: TableColumn[] = [
  { key: "no", label: "No", pct: 5, align: "center" },
  { key: "nama", label: "Nama Barang", pct: 76, align: "left" },
  { key: "kode", label: "Kode", pct: 7, align: "left" },
  { key: "item", label: "Total Item", pct: 12, align: "center" },
];

function getTableColumns(owner: boolean): TableColumn[] {
  if (owner) {
    return OWNER_COLUMNS;
  }

  const total = NON_OWNER_BASE_COLUMNS.reduce((sum, c) => sum + c.pct, 0);

  return NON_OWNER_BASE_COLUMNS.map((c) => ({
    ...c,
    pct: (c.pct / total) * 100,
  }));
}

const TABLE_HEADER_LINE_HEIGHT = FS_TABLE_HEADER * 1.2;
const TABLE_BODY_LINE_HEIGHT = FS_TABLE_BODY * 1.2;

const TABLE_HEADER_HEIGHT =
  TABLE_HEADER_PADDING_Y * 2 + TABLE_HEADER_LINE_HEIGHT;

const TABLE_ROW_HEIGHT = TABLE_BODY_PADDING_Y * 2 + TABLE_BODY_LINE_HEIGHT;

/* ==========================================================
 * SUMMARY
 *
 * CSS:
 * .summary-row td   { padding-top:3px; padding-bottom:3px; }
 * .summary-label    { font-size:15px; font-weight:600; }
 * .summary-value    { font-size:14px; font-weight:400; }
 * ========================================================== */

const SUMMARY_SEPARATOR_HEIGHT = px(5);

const SUMMARY_PADDING_TOP = px(3);
const SUMMARY_PADDING_BOTTOM = px(3);
const SUMMARY_LINE_HEIGHT = FS_SUMMARY * 1.3;

const SUMMARY_ROW_HEIGHT =
  SUMMARY_PADDING_TOP + SUMMARY_PADDING_BOTTOM + SUMMARY_LINE_HEIGHT;

const SUMMARY_LABEL_PADDING_RIGHT = px(10);

const SUMMARY_DESCRIPTION_GAP = px(4);

/* ==========================================================
 * GRAND TOTAL
 *
 * CSS:
 * .grand-total-row     { border-top: 1.5px solid #000; }
 * .grand-total-row td  { padding-top:5px; padding-bottom:3px; }
 * .grand-total-label/value { font-size:16px; font-weight:bold; }
 * ========================================================== */

const GRAND_TOTAL_PADDING_TOP = px(5);
const GRAND_TOTAL_PADDING_BOTTOM = px(3);
const GRAND_TOTAL_LINE_HEIGHT = FS_GRAND_TOTAL * 1.2;

const GRAND_TOTAL_HEIGHT =
  GRAND_TOTAL_PADDING_TOP +
  GRAND_TOTAL_PADDING_BOTTOM +
  GRAND_TOTAL_LINE_HEIGHT;

/* ==========================================================
 * SIGNATURE
 *
 * CSS:
 * .signature { width:70%; margin-left:15%; margin-top:18px; }
 * .sign-box  { width:180px; }
 * .sign-space{ height:58px; }
 * ========================================================== */

const SIGNATURE_MARGIN_TOP = px(18);
const SIGNATURE_BOX_WIDTH = px(180);
const SIGNATURE_SPACE_HEIGHT = px(58);
const SIGNATURE_LINE_WIDTH = 0.75;

const SIGNATURE_LABEL_HEIGHT = FS_SIGNATURE * 1.35;

/* ==========================================================
 * PAGE NUMBER
 *
 * CSS:
 * .page   { top:20px; right:40px; }
 * .page p { font-size:15px; }
 * ========================================================== */

const PAGE_TOP = px(20);
const PAGE_RIGHT = px(40);
const PAGE_WIDTH_RESERVED = px(100);

/* ==========================================================
 * PAGINATION
 *
 * 12 item halaman normal, 6 item halaman terakhir
 * (menyisakan ruang untuk summary + grand total + signature).
 * ========================================================== */

const ROWS_PER_PAGE = 13;
const ROWS_LAST_PAGE = 6;

function paginateItems(items: BarangKeluarItem[]): BarangKeluarItem[][] {
  return paginate(items, ROWS_PER_PAGE, ROWS_LAST_PAGE);
}

/* ==========================================================
 * HELPERS
 * ========================================================== */

function getColumnX(columns: TableColumn[], colIndex: number): number {
  let x = PADDING_X;

  for (let i = 0; i < colIndex; i++) {
    x += (columns[i].pct / 100) * CONTENT_WIDTH;
  }

  return x;
}

function getColumnWidth(columns: TableColumn[], colIndex: number): number {
  return (columns[colIndex].pct / 100) * CONTENT_WIDTH;
}

function calculateItemTotal(item: BarangKeluarItem): number {
  return Number(item.hargaModalSatuan) * Number(item.jumlahStok);
}

function drawOuterBorder(doc: PDFKit.PDFDocument): void {
  doc
    .save()
    .dash(3, { space: 2 })
    .lineWidth(OUTER_BORDER_WIDTH)
    .strokeColor(COLOR_BLACK)
    .rect(
      OUTER_BORDER_WIDTH / 2,
      OUTER_BORDER_WIDTH / 2,
      PAGE_WIDTH - OUTER_BORDER_WIDTH,
      PAGE_HEIGHT - OUTER_BORDER_WIDTH,
    )
    .stroke()
    .undash()
    .restore();
}

/* ==========================================================
 * DOCUMENT INFO ROW / COLUMN
 * ========================================================== */

function drawInfoRow(
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  label: string,
  value: string,
  rowWidth: number,
): number {
  doc
    .font(FONT_BOLD)
    .fontSize(FS_INFO)
    .fillColor(COLOR_BLACK)
    .text(label, x, y, {
      width: INFO_LABEL_WIDTH,
      lineBreak: false,
    });

  doc
    .font(FONT_REGULAR)
    .fontSize(FS_INFO)
    .text(":", x + INFO_LABEL_WIDTH, y, {
      width: INFO_COLON_WIDTH,
      align: "center",
      lineBreak: false,
    });

  const valueX = x + INFO_LABEL_WIDTH + INFO_COLON_WIDTH;
  const valueWidth = rowWidth - INFO_LABEL_WIDTH - INFO_COLON_WIDTH;

  doc.font(FONT_REGULAR).fontSize(FS_INFO).text(value, valueX, y, {
    width: valueWidth,
    lineBreak: true,
  });

  return Math.max(INFO_LINE_HEIGHT, doc.y - y);
}

function drawInfoColumn(
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  rows: Array<{ label: string; value: string }>,
  colWidth: number,
): number {
  let cursorY = y;

  rows.forEach((row, index) => {
    const rowHeight = drawInfoRow(
      doc,
      x,
      cursorY,
      row.label,
      row.value,
      colWidth,
    );

    cursorY += Math.max(INFO_LINE_HEIGHT, rowHeight);

    if (index < rows.length - 1) {
      cursorY += INFO_ROW_GAP;
    }
  });

  return cursorY - y;
}

/* ==========================================================
 * HEADER
 *
 * Barang Keluar: header hanya berisi brand + ket + address
 * (kiri) dan document title (kanan). Document info (2 grup)
 * digambar TERPISAH di bawah header, sesuai struktur EJS.
 * ========================================================== */

function drawHeader(
  doc: PDFKit.PDFDocument,
  data: InvoiceBarangKeluarData,
): number {
  const { company } = data;

  const xLeft = PADDING_X;
  const yStart = PADDING_TOP + HEADER_MARGIN_TOP;

  let cursorY = yStart;

  /* BRAND */

  doc.font(FONT_BOLD).fontSize(FS_BRAND).fillColor(COLOR_BLACK);

  const brandNameWidth = doc.widthOfString(company.name);

  const dividerX = xLeft + brandNameWidth + BRAND_GAP;
  const javafonX = dividerX + BRAND_GAP;

  doc.text(company.name, xLeft, cursorY, {
    lineBreak: false,
  });

  doc
    .save()
    .lineWidth(2)
    .strokeColor(COLOR_BLACK)
    .moveTo(dividerX, cursorY - px(1))
    .lineTo(dividerX, cursorY + BRAND_DIVIDER_HEIGHT - px(1))
    .stroke()
    .restore();

  doc.text("JAVAFON", javafonX, cursorY, {
    lineBreak: false,
  });

  cursorY += FS_BRAND;

  /* KETERANGAN */

  cursorY += px(7);

  doc
    .font(FONT_REGULAR)
    .fontSize(FS_KET)
    .fillColor(COLOR_BLACK)
    .text("Aukei distributor JAVAFON Tulang Bawang", xLeft, cursorY, {
      width: LEFT_HEADER_WIDTH,
      lineBreak: false,
    });

  cursorY += FS_KET * 1.35;

  /* ADDRESS */

  cursorY += px(1);

  doc
    .font(FONT_REGULAR)
    .fontSize(FS_ADDRESS)
    .text(company.address, xLeft, cursorY, {
      width: LEFT_HEADER_WIDTH,
      lineBreak: true,
    });

  const leftBottomY = doc.y;

  /* DOCUMENT TITLE (kanan) */

  const xRight = PADDING_X + LEFT_HEADER_WIDTH;
  const titleY = yStart;

  doc
    .font(FONT_BOLD)
    .fontSize(FS_DOCUMENT_TITLE)
    .fillColor(COLOR_BLACK)
    .text("Barang Keluar", xRight, titleY, {
      width: RIGHT_HEADER_WIDTH,
      align: "left",
      lineBreak: false,
    });

  const rightBottomY = titleY + FS_DOCUMENT_TITLE * 1.2;

  return Math.max(leftBottomY, rightBottomY) + HEADER_MARGIN_BOTTOM;
}

/* ==========================================================
 * DOCUMENT INFO (2 GRUP)
 *
 * Kiri  : Kode Referensi, Tanggal
 * Kanan : Dibuat Oleh, Jenis Keluar
 * ========================================================== */

function drawDocumentInfo(
  doc: PDFKit.PDFDocument,
  y: number,
  data: InvoiceBarangKeluarData,
): number {
  const { meta } = data;

  const startY = y + DOCUMENT_INFO_MARGIN_TOP;
  const leftX = PADDING_X;
  const rightX = leftX + DOCUMENT_INFO_LEFT_WIDTH + DOCUMENT_INFO_GAP;

  const leftHeight = drawInfoColumn(
    doc,
    leftX,
    startY,
    [
      { label: "Kode Referensi", value: meta.kodeReferensi },
      { label: "Tanggal", value: formatTanggalPanjang(meta.tanggal) },
    ],
    DOCUMENT_INFO_LEFT_WIDTH,
  );

  const rightHeight = drawInfoColumn(
    doc,
    rightX,
    startY,
    [
      { label: "Dibuat Oleh", value: meta.author || "-" },
      { label: "Jenis Keluar", value: meta.jenisKeluar || "-" },
    ],
    DOCUMENT_INFO_RIGHT_WIDTH,
  );

  return startY + Math.max(leftHeight, rightHeight);
}

/* ==========================================================
 * TABLE HEADER
 * ========================================================== */

function drawTableHeader(
  doc: PDFKit.PDFDocument,
  y: number,
  columns: TableColumn[],
): number {
  doc.font(FONT_BOLD).fontSize(FS_TABLE_HEADER).fillColor(COLOR_BLACK);

  columns.forEach((column, index) => {
    const x = getColumnX(columns, index);
    const width = getColumnWidth(columns, index);

    doc.text(
      column.label,
      x + TABLE_CELL_PADDING_X,
      y + TABLE_HEADER_PADDING_Y,
      {
        width: width - TABLE_CELL_PADDING_X * 2,
        align: column.align,
        lineBreak: false,
      },
    );
  });

  const topLineY = y;
  const lineY = y + TABLE_HEADER_HEIGHT;

  doc
    .save()
    .lineWidth(TABLE_HEADER_LINE_WIDTH)
    .strokeColor(COLOR_BLACK)
    .moveTo(PADDING_X, topLineY)
    .lineTo(PADDING_X + CONTENT_WIDTH, topLineY)
    .stroke()
    .moveTo(PADDING_X, lineY)
    .lineTo(PADDING_X + CONTENT_WIDTH, lineY)
    .stroke()
    .restore();

  return lineY;
}

/* ==========================================================
 * TABLE BODY ROW
 *
 * CSS v5: baris item tanpa garis, KECUALI baris terakhir
 * tiap halaman yang diberi garis solid 1.5px (row-akhir).
 * ========================================================== */

function drawTableRow(
  doc: PDFKit.PDFDocument,
  y: number,
  item: BarangKeluarItem,
  rowOffset: number,
  index: number,
  isLastRow: boolean,
  columns: TableColumn[],
): number {
  const itemTotal = calculateItemTotal(item);

  const values: Record<TableColumn["key"], string> = {
    no: String(rowOffset + index + 1),
    nama: item.produk.nama,
    kode: item.produk.kode ?? "-",
    harga: formatRupiah(item.hargaModalSatuan),
    item: formatAngka(item.jumlahStok),
    nilai: formatRupiah(itemTotal),
  };

  doc.font(FONT_REGULAR).fontSize(FS_TABLE_BODY).fillColor(COLOR_BLACK);

  columns.forEach((column, columnIndex) => {
    const x = getColumnX(columns, columnIndex);
    const width = getColumnWidth(columns, columnIndex);

    doc.text(
      values[column.key],
      x + TABLE_CELL_PADDING_X,
      y + TABLE_BODY_PADDING_Y,
      {
        width: width - TABLE_CELL_PADDING_X * 2,
        align: column.align,
        lineBreak: false,
      },
    );
  });

  const lineY = y + TABLE_ROW_HEIGHT;

  if (isLastRow) {
    doc
      .save()
      .lineWidth(TABLE_HEADER_LINE_WIDTH)
      .strokeColor(COLOR_BLACK)
      .moveTo(PADDING_X, lineY)
      .lineTo(PADDING_X + CONTENT_WIDTH, lineY)
      .stroke()
      .restore();
  }

  return lineY;
}

/* ==========================================================
 * SUMMARY SEPARATOR
 * ========================================================== */

function drawSummarySeparator(doc: PDFKit.PDFDocument, y: number): number {
  doc
    .save()
    .lineWidth(TABLE_HEADER_LINE_WIDTH)
    .strokeColor(COLOR_BLACK)
    .moveTo(PADDING_X, y)
    .lineTo(PADDING_X + CONTENT_WIDTH, y)
    .stroke()
    .restore();

  return y + SUMMARY_SEPARATOR_HEIGHT;
}

/* ==========================================================
 * SUMMARY (NON OWNER)
 *
 * EJS:
 * colspan=2 Keterangan | Total Item (label) | value
 * ========================================================== */

function drawSummaryNonOwner(
  doc: PDFKit.PDFDocument,
  y: number,
  summary: BarangKeluarSummary,
  columns: TableColumn[],
): number {
  /*
   * EJS:
   *
   * <td colspan="2">Keterangan</td>
   * <td class="summary-label">Total Item</td>
   * <td class="summary-value center">12</td>
   *
   * Jadi summary mengikuti lebar kolom tabel:
   *
   * No + Nama = 81%
   * Kode      = 7%
   * Total     = 12%
   *
   * Ini sengaja TIDAK dibuat sebagai group bebas di tengah,
   * karena targetnya adalah mencocokkan EJS + CSS.
   */

  /*
   * Kolom Kode pada tabel hanya 7%, sehingga jika summary
   * langsung memakai lebar kolom tersebut, teks "Total Item"
   * terlalu sempit dan bisa menumpuk.
   *
   * Untuk summary, beri label Total Item lebar minimum
   * berdasarkan lebar teks aktual + padding.
   *
   * Value tetap memakai lebar kolom Total Item.
   * Sisa lebar diberikan kepada Keterangan.
   */
  doc.font(FONT_BOLD).fontSize(FS_SUMMARY_LABEL);

  const totalItemLabel = "Total Item";
  const totalItemLabelTextWidth = doc.widthOfString(totalItemLabel);

  const tableLabelWidth = getColumnWidth(columns, 2);
  const valueWidth = getColumnWidth(columns, 3);

  const labelWidth = Math.max(
    tableLabelWidth,
    totalItemLabelTextWidth + SUMMARY_LABEL_PADDING_RIGHT + 4,
  );

  const descriptionWidth = CONTENT_WIDTH - labelWidth - valueWidth;

  const descriptionX = PADDING_X;
  const labelX = descriptionX + descriptionWidth;
  const valueX = labelX + labelWidth;

  const textY = y + SUMMARY_PADDING_TOP;

  /*
   * KETERANGAN
   *
   * CSS:
   * .summary-row td {
   *   padding-top: 3px;
   *   padding-bottom: 3px;
   *   font-size: 14px;
   * }
   *
   * .notes-title {
   *   display: inline;
   *   font-size: 13px;
   *   font-weight: bold;
   * }
   *
   * .notes-text {
   *   display: inline;
   *   font-size: 13px;
   * }
   */
  const notesTitle = "Keterangan :";
  const notesText = summary.keterangan || "-";

  doc.font(FONT_BOLD).fontSize(FS_KET);

  const notesTitleWidth = doc.widthOfString(notesTitle);

  doc
    .font(FONT_BOLD)
    .fontSize(FS_KET)
    .fillColor(COLOR_BLACK)
    .text(notesTitle, descriptionX, textY, {
      width: Math.min(notesTitleWidth, descriptionWidth),
      lineBreak: false,
    });

  doc
    .font(FONT_REGULAR)
    .fontSize(FS_KET)
    .text(
      notesText,
      descriptionX +
        Math.min(notesTitleWidth + SUMMARY_DESCRIPTION_GAP, descriptionWidth),
      textY,
      {
        width: Math.max(
          1,
          descriptionWidth -
            Math.min(
              notesTitleWidth + SUMMARY_DESCRIPTION_GAP,
              descriptionWidth,
            ),
        ),
        lineBreak: false,
      },
    );

  /*
   * TOTAL ITEM LABEL
   *
   * CSS:
   * .summary-label {
   *   text-align: right;
   *   font-size: 15px;
   *   font-weight: 600;
   *   padding-right: 10px;
   * }
   */
  doc
    .font(FONT_BOLD)
    .fontSize(FS_SUMMARY_LABEL)
    .fillColor(COLOR_BLACK)
    .text(totalItemLabel, labelX, textY, {
      width: Math.max(1, labelWidth - SUMMARY_LABEL_PADDING_RIGHT),
      align: "right",
      lineBreak: false,
    });

  /*
   * TOTAL ITEM VALUE
   *
   * CSS:
   * .summary-value {
   *   text-align: right;
   *   font-size: 14px;
   * }
   *
   * .summary-value.center {
   *   text-align: center !important;
   * }
   *
   * Maka value harus CENTER di dalam kolom value.
   */
  doc
    .font(FONT_REGULAR)
    .fontSize(FS_SUMMARY)
    .fillColor(COLOR_BLACK)
    .text(formatAngka(summary.totalItem), valueX, textY, {
      width: Math.max(1, valueWidth - TABLE_CELL_PADDING_X * 2),
      align: "center",
      lineBreak: false,
    });

  return y + SUMMARY_ROW_HEIGHT;
}

/* ==========================================================
 * SUMMARY (OWNER)
 *
 * EJS:
 * row 1: colspan=4 Keterangan | Total Item (label) | value
 * row 2: colspan=4 Terbilang  | Total Nilai (label) | value
 * grand : colspan=3 | GRAND TOTAL (label, colspan=2) | value
 * ========================================================== */

function drawSummaryOwner(
  doc: PDFKit.PDFDocument,
  y: number,
  summary: BarangKeluarSummary,
  columns: TableColumn[],
): number {
  const leftWidth = columns
    .slice(0, 4)
    .reduce((sum, c) => sum + (c.pct / 100) * CONTENT_WIDTH, 0);

  const labelWidth = getColumnWidth(columns, 4);
  const valueWidth = getColumnWidth(columns, 5);

  const leftX = PADDING_X;
  const labelX = leftX + leftWidth;
  const valueX = labelX + labelWidth;

  /* ROW 1: KETERANGAN + TOTAL ITEM */

  const row1Y = y + SUMMARY_PADDING_TOP;

  const ownerNotesTitle = "Keterangan :";
  const ownerNotesText = summary.keterangan || "-";

  doc.font(FONT_BOLD).fontSize(FS_KET);

  const ownerNotesTitleWidth = doc.widthOfString(ownerNotesTitle);

  doc
    .font(FONT_BOLD)
    .fontSize(FS_KET)
    .fillColor(COLOR_BLACK)
    .text(ownerNotesTitle, leftX, row1Y, {
      width: Math.min(ownerNotesTitleWidth, leftWidth),
      lineBreak: false,
    });

  doc
    .font(FONT_REGULAR)
    .fontSize(FS_KET)
    .text(
      ownerNotesText,
      leftX +
        Math.min(ownerNotesTitleWidth + SUMMARY_DESCRIPTION_GAP, leftWidth),
      row1Y,
      {
        width: Math.max(
          1,
          leftWidth -
            Math.min(ownerNotesTitleWidth + SUMMARY_DESCRIPTION_GAP, leftWidth),
        ),
        lineBreak: false,
      },
    );

  doc.font(FONT_BOLD).fontSize(FS_SUMMARY_LABEL);

  doc.text("Total Item", labelX, row1Y, {
    width: labelWidth - SUMMARY_LABEL_PADDING_RIGHT,
    align: "right",
    lineBreak: false,
  });

  doc.font(FONT_REGULAR).fontSize(FS_SUMMARY);

  doc.text(formatAngka(summary.totalItem), valueX, row1Y, {
    width: valueWidth - TABLE_CELL_PADDING_X,
    align: "right",
    lineBreak: false,
  });

  /* ROW 2: TERBILANG + TOTAL NILAI */

  const row2Y = y + SUMMARY_ROW_HEIGHT + SUMMARY_PADDING_TOP;

  if (summary.terbilang) {
    doc
      .font(FONT_ITALIC)
      .fontSize(FS_TERBILANG)
      .fillColor(COLOR_BLACK)
      .text(`Terbilang : ${summary.terbilang}`, leftX, row2Y, {
        width: leftWidth,
        lineBreak: false,
      });
  }

  doc.font(FONT_BOLD).fontSize(FS_SUMMARY_LABEL);

  doc.text("Total Nilai", labelX, row2Y, {
    width: labelWidth - SUMMARY_LABEL_PADDING_RIGHT,
    align: "right",
    lineBreak: false,
  });

  doc.font(FONT_REGULAR).fontSize(FS_SUMMARY);

  doc.text(formatRupiah(summary.totalNilai), valueX, row2Y, {
    width: valueWidth - TABLE_CELL_PADDING_X,
    align: "right",
    lineBreak: false,
  });

  /* GRAND TOTAL */

  const grandTopY = y + SUMMARY_ROW_HEIGHT * 2;

  doc
    .save()
    .lineWidth(TABLE_HEADER_LINE_WIDTH)
    .strokeColor(COLOR_BLACK)
    .moveTo(PADDING_X, grandTopY)
    .lineTo(PADDING_X + CONTENT_WIDTH, grandTopY)
    .stroke()
    .restore();

  const firstThreeWidth = columns
    .slice(0, 3)
    .reduce((sum, c) => sum + (c.pct / 100) * CONTENT_WIDTH, 0);

  const grandLabelWidth = columns
    .slice(3, 5)
    .reduce((sum, c) => sum + (c.pct / 100) * CONTENT_WIDTH, 0);

  const grandLabelX = PADDING_X + firstThreeWidth;
  const grandValueX = grandLabelX + grandLabelWidth;
  const grandValueWidth = getColumnWidth(columns, 5);

  const grandTextY = grandTopY + GRAND_TOTAL_PADDING_TOP;

  doc
    .font(FONT_BOLD)
    .fontSize(FS_GRAND_TOTAL)
    .fillColor(COLOR_BLACK)
    .text("GRAND TOTAL", grandLabelX, grandTextY, {
      width: grandLabelWidth - SUMMARY_LABEL_PADDING_RIGHT,
      align: "right",
      lineBreak: false,
    });

  doc.text(formatRupiah(summary.totalNilai), grandValueX, grandTextY, {
    width: grandValueWidth - TABLE_CELL_PADDING_X,
    align: "right",
    lineBreak: false,
  });

  return grandTopY + GRAND_TOTAL_HEIGHT;
}

function drawSummary(
  doc: PDFKit.PDFDocument,
  y: number,
  summary: BarangKeluarSummary,
  owner: boolean,
  columns: TableColumn[],
): number {
  return owner
    ? drawSummaryOwner(doc, y, summary, columns)
    : drawSummaryNonOwner(doc, y, summary, columns);
}

/* ==========================================================
 * SIGNATURE
 * ========================================================== */

function drawSignature(doc: PDFKit.PDFDocument, y: number): void {
  const signatureWidth = CONTENT_WIDTH * 0.7;
  const signatureX = PADDING_X + CONTENT_WIDTH * 0.15;
  const leftX = signatureX;
  const rightX = signatureX + signatureWidth - SIGNATURE_BOX_WIDTH;

  const boxes = [
    { x: leftX, label: "Diketahui oleh" },
    { x: rightX, label: "Diterima oleh" },
  ];

  boxes.forEach(({ x, label }) => {
    doc
      .font(FONT_REGULAR)
      .fontSize(FS_SIGNATURE)
      .fillColor(COLOR_BLACK)
      .text(label, x, y, {
        width: SIGNATURE_BOX_WIDTH,
        align: "center",
        lineBreak: false,
      });

    const lineY = y + SIGNATURE_LABEL_HEIGHT + SIGNATURE_SPACE_HEIGHT;

    doc
      .save()
      .lineWidth(SIGNATURE_LINE_WIDTH)
      .strokeColor(COLOR_BLACK)
      .moveTo(x, lineY)
      .lineTo(x + SIGNATURE_BOX_WIDTH, lineY)
      .stroke()
      .restore();
  });
}

/* ==========================================================
 * PAGE NUMBER
 * ========================================================== */

function drawPageNumber(
  doc: PDFKit.PDFDocument,
  pageIndex: number,
  totalPages: number,
): void {
  const text = `Halaman ${pageIndex + 1}/${totalPages}`;

  doc
    .font(FONT_REGULAR)
    .fontSize(FS_PAGE)
    .fillColor(COLOR_BLACK)
    .text(text, PAGE_WIDTH - PAGE_RIGHT - PAGE_WIDTH_RESERVED, PAGE_TOP, {
      width: PAGE_WIDTH_RESERVED,
      align: "right",
      lineBreak: false,
    });
}

/* ==========================================================
 * MAIN SERVICE
 * ========================================================== */

export default function invoiceBarangKeluarPdf(
  data: InvoiceBarangKeluarData,
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    try {
      const pages = paginateItems(data.items);
      const renderPages = pages.length > 0 ? pages : [[]];
      const totalPages = renderPages.length;

      const owner = data.owner === true;
      const columns = getTableColumns(owner);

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

      renderPages.forEach((pageItems, pageIndex) => {
        if (pageIndex > 0) {
          doc.addPage({
            size: [PAGE_WIDTH, PAGE_HEIGHT],
            margin: 0,
          });
        }

        const isLastPage = pageIndex === totalPages - 1;

        const rowOffset = renderPages
          .slice(0, pageIndex)
          .reduce((total, page) => total + page.length, 0);

        /* BORDER */

        drawOuterBorder(doc);

        /* HEADER */

        const headerBottomY = drawHeader(doc, data);

        /* DOCUMENT INFO (2 grup) */

        const documentInfoBottomY = drawDocumentInfo(doc, headerBottomY, data);

        /* TABLE */

        const tableStartY = documentInfoBottomY + TABLE_MARGIN_TOP;

        let y = drawTableHeader(doc, tableStartY, columns);

        pageItems.forEach((item, index) => {
          const isLastRow = index === pageItems.length - 1;

          y = drawTableRow(doc, y, item, rowOffset, index, isLastRow, columns);
        });

        /* SUMMARY + SIGNATURE hanya di halaman terakhir */

        if (isLastPage) {
          y = drawSummarySeparator(doc, y);
          y = drawSummary(doc, y, data.summary, owner, columns);

          drawSignature(doc, y + SIGNATURE_MARGIN_TOP);
        }

        drawPageNumber(doc, pageIndex, totalPages);
      });

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
}
