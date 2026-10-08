/**
 * invoiceBarangKeluarPdfService.ts
 *
 * Service generate PDF "Barang Keluar" menggunakan PDFKit.
 *
 * Layout disamakan dengan:
 * - invoice-barang-keluar.ejs
 * - invoice-barang-keluar.css
 *
 * Ukuran:
 * - 9.5in x 6in
 *
 * OWNER:
 * - No
 * - Nama Barang
 * - Hrg. Modal
 * - Total Item
 * - Total Nilai
 *
 * NON OWNER:
 * - No
 * - Nama Barang
 * - Total Item
 *
 * SUMMARY:
 * - Keterangan 12px
 * - Total Item langsung di bawah kolom Total Item, 18px
 * - Total Nilai langsung di bawah kolom Total Nilai, 18px
 * - Terbilang 13px
 * - Grand Total sejajar dengan Terbilang
 * - Tidak ada border-top pada Grand Total
 *
 * Konversi:
 * 1 CSS px = 0.75 pt
 */

import PDFDocument from "pdfkit";

import { paginate } from "../helpers/paginate";

import { formatTanggalPanjang } from "../helpers/date";

import { formatAngka, formatRupiah } from "../helpers/currency";

/* ==========================================================
   TYPES
========================================================== */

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
  key: "no" | "nama" | "harga" | "item" | "nilai";
  label: string;
  pct: number;
  align: "left" | "center" | "right";
}

/* ==========================================================
   CONSTANTS
========================================================== */

const PX_TO_PT = 0.75;

const px = (value: number): number => value * PX_TO_PT;

/* ==========================================================
   PAGE
========================================================== */

const PAGE_WIDTH = 9.5 * 72;

const PAGE_HEIGHT = 6 * 72;

/* ==========================================================
   INVOICE / PADDING
========================================================== */

const PADDING_X = px(1.8 * 16);

const PADDING_TOP = px(3 * 16);

const CONTENT_WIDTH = PAGE_WIDTH - PADDING_X * 2;

/* ==========================================================
   FONT
========================================================== */

const FONT_REGULAR = "Helvetica";

const FONT_BOLD = "Helvetica-Bold";

const FONT_ITALIC = "Helvetica-Oblique";

const COLOR_BLACK = "#000000";

/* ==========================================================
   FONT SIZE
========================================================== */

const FS_BRAND = px(22);

const FS_KET = px(13);

const FS_ADDRESS = px(11);

const FS_DOCUMENT_TITLE = px(16);

const FS_INFO = px(14);

const FS_TABLE_HEADER = px(14);

const FS_TABLE_BODY = px(14);

/*
 * SUMMARY
 *
 * Keterangan      = 12px
 * Total Item      = 18px
 * Total Nilai     = 18px
 */

const FS_SUMMARY_DESCRIPTION = px(12);

const FS_SUMMARY_VALUE = px(16);

const FS_TERBILANG = px(14);

const FS_GRAND_TOTAL = px(16);

const FS_SIGNATURE = px(16);

const FS_PAGE = px(15);

/* ==========================================================
   HEADER
========================================================== */

const LEFT_HEADER_WIDTH = CONTENT_WIDTH * 0.6;

const RIGHT_HEADER_WIDTH = CONTENT_WIDTH * 0.4;

const HEADER_MARGIN_TOP = px(-20);

const HEADER_MARGIN_BOTTOM = px(8);

/* ==========================================================
   BRAND
========================================================== */

const BRAND_GAP = px(8);

const BRAND_DIVIDER_HEIGHT = px(22);

/* ==========================================================
   DOCUMENT INFO
========================================================== */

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
   TABLE
========================================================== */

const TABLE_MARGIN_TOP = px(8);

const TABLE_HEADER_PADDING_Y = px(5);

const TABLE_BODY_PADDING_Y = px(4);

const TABLE_CELL_PADDING_X = px(3);

const TABLE_HEADER_LINE_WIDTH = 1.125;

/*
 * OWNER
 *
 * No           5%
 * Nama        46%
 * Harga       14%
 * Total Item  15%
 * Total Nilai 20%
 *
 * Total       100%
 */

const OWNER_COLUMNS: TableColumn[] = [
  {
    key: "no",
    label: "No",
    pct: 5,
    align: "center",
  },

  {
    key: "nama",
    label: "Nama Barang",
    pct: 46,
    align: "left",
  },

  {
    key: "harga",
    label: "Hrg. Modal",
    pct: 14,
    align: "right",
  },

  {
    key: "item",
    label: "Total Item",
    pct: 15,
    align: "center",
  },

  {
    key: "nilai",
    label: "Total Nilai",
    pct: 20,
    align: "right",
  },
];

/*
 * NON OWNER
 *
 * No           5%
 * Nama        80%
 * Total Item  15%
 *
 * Total       100%
 */

const NON_OWNER_COLUMNS: TableColumn[] = [
  {
    key: "no",
    label: "No",
    pct: 5,
    align: "center",
  },

  {
    key: "nama",
    label: "Nama Barang",
    pct: 80,
    align: "left",
  },

  {
    key: "item",
    label: "Total Item",
    pct: 15,
    align: "center",
  },
];

function getTableColumns(owner: boolean): TableColumn[] {
  return owner ? OWNER_COLUMNS : NON_OWNER_COLUMNS;
}

const TABLE_HEADER_LINE_HEIGHT = FS_TABLE_HEADER * 1.2;

const TABLE_BODY_LINE_HEIGHT = FS_TABLE_BODY * 1.2;

const TABLE_HEADER_HEIGHT =
  TABLE_HEADER_PADDING_Y * 2 + TABLE_HEADER_LINE_HEIGHT;

const TABLE_ROW_HEIGHT = TABLE_BODY_PADDING_Y * 2 + TABLE_BODY_LINE_HEIGHT;

/* ==========================================================
   SUMMARY
========================================================== */

const SUMMARY_SEPARATOR_HEIGHT = px(5);

const SUMMARY_PADDING_TOP = px(3);

const SUMMARY_PADDING_BOTTOM = px(3);

const SUMMARY_LINE_HEIGHT = FS_SUMMARY_VALUE * 1.3;

const SUMMARY_ROW_HEIGHT =
  SUMMARY_PADDING_TOP + SUMMARY_PADDING_BOTTOM + SUMMARY_LINE_HEIGHT;

const SUMMARY_DESCRIPTION_GAP = px(4);

/* ==========================================================
   GRAND TOTAL
========================================================== */

const GRAND_TOTAL_PADDING_TOP = px(3);

const GRAND_TOTAL_PADDING_BOTTOM = px(3);

const GRAND_TOTAL_LINE_HEIGHT = FS_GRAND_TOTAL * 1.2;

const GRAND_TOTAL_HEIGHT =
  GRAND_TOTAL_PADDING_TOP +
  GRAND_TOTAL_PADDING_BOTTOM +
  GRAND_TOTAL_LINE_HEIGHT;

/* ==========================================================
   SIGNATURE
========================================================== */

const SIGNATURE_MARGIN_TOP = px(18);

const SIGNATURE_BOX_WIDTH = px(180);

const SIGNATURE_SPACE_HEIGHT = px(58);

const SIGNATURE_LINE_WIDTH = 0.75;

const SIGNATURE_LABEL_HEIGHT = FS_SIGNATURE * 1.35;

/* ==========================================================
   PAGE NUMBER
========================================================== */

const PAGE_TOP = px(20);

const PAGE_RIGHT = px(40);

const PAGE_WIDTH_RESERVED = px(100);

/* ==========================================================
   PAGINATION
========================================================== */

const ROWS_PER_PAGE = 13;

const ROWS_LAST_PAGE = 6;

function paginateItems(items: BarangKeluarItem[]): BarangKeluarItem[][] {
  return paginate(items, ROWS_PER_PAGE, ROWS_LAST_PAGE);
}

/* ==========================================================
   HELPERS
========================================================== */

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

/* ==========================================================
   DOCUMENT INFO ROW
========================================================== */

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

/* ==========================================================
   DOCUMENT INFO COLUMN
========================================================== */

function drawInfoColumn(
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  rows: Array<{
    label: string;
    value: string;
  }>,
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
   HEADER
========================================================== */

function drawHeader(
  doc: PDFKit.PDFDocument,
  data: InvoiceBarangKeluarData,
): number {
  const { company } = data;

  const xLeft = PADDING_X;

  const yStart = PADDING_TOP + HEADER_MARGIN_TOP;

  let cursorY = yStart;

  /* ========================================================
     BRAND
  ======================================================== */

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

  /* ========================================================
     KETERANGAN
  ======================================================== */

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

  /* ========================================================
     ADDRESS
  ======================================================== */

  cursorY += px(1);

  doc
    .font(FONT_REGULAR)
    .fontSize(FS_ADDRESS)
    .text(company.address, xLeft, cursorY, {
      width: LEFT_HEADER_WIDTH,
      lineBreak: true,
    });

  const leftBottomY = doc.y;

  /* ========================================================
     DOCUMENT TITLE
  ======================================================== */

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
   DOCUMENT INFO
========================================================== */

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
      {
        label: "Kode Referensi",
        value: meta.kodeReferensi,
      },

      {
        label: "Tanggal",
        value: formatTanggalPanjang(meta.tanggal),
      },
    ],
    DOCUMENT_INFO_LEFT_WIDTH,
  );

  const rightHeight = drawInfoColumn(
    doc,
    rightX,
    startY,
    [
      {
        label: "Dibuat Oleh",
        value: meta.author || "-",
      },

      {
        label: "Jenis Keluar",
        value: meta.jenisKeluar || "-",
      },
    ],
    DOCUMENT_INFO_RIGHT_WIDTH,
  );

  return startY + Math.max(leftHeight, rightHeight);
}

/* ==========================================================
   TABLE HEADER
========================================================== */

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
   TABLE BODY ROW
========================================================== */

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
   SUMMARY SEPARATOR
========================================================== */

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
   SUMMARY NON OWNER
========================================================== */

/*
 * Struktur:
 *
 * No | Nama Barang | Total Item
 *
 * Summary:
 *
 * Keterangan ................. 6
 *
 * Total Item langsung
 * berada di kolom Total Item.
 */

function drawSummaryNonOwner(
  doc: PDFKit.PDFDocument,
  y: number,
  summary: BarangKeluarSummary,
  columns: TableColumn[],
): number {
  const textY = y + SUMMARY_PADDING_TOP;

  /*
   * DESCRIPTION
   *
   * No + Nama Barang
   */

  const descriptionWidth =
    getColumnWidth(columns, 0) + getColumnWidth(columns, 1);

  const itemX = PADDING_X + descriptionWidth;

  const itemWidth = getColumnWidth(columns, 2);

  /*
   * KETERANGAN
   */

  const notesTitle = "Keterangan :";

  const notesText = summary.keterangan || "-";

  doc
    .font(FONT_BOLD)
    .fontSize(FS_SUMMARY_DESCRIPTION)
    .fillColor(COLOR_BLACK)
    .text(notesTitle, PADDING_X, textY, {
      lineBreak: false,
    });

  const notesTitleWidth = doc.widthOfString(notesTitle);

  doc
    .font(FONT_REGULAR)
    .fontSize(FS_SUMMARY_DESCRIPTION)
    .text(
      notesText,
      PADDING_X + notesTitleWidth + SUMMARY_DESCRIPTION_GAP,
      textY,
      {
        width: Math.max(
          1,
          descriptionWidth - notesTitleWidth - SUMMARY_DESCRIPTION_GAP,
        ),

        lineBreak: false,
      },
    );

  /*
   * TOTAL ITEM
   *
   * Tidak ada label.
   *
   * Langsung di bawah
   * kolom Total Item.
   */

  doc
    .font(FONT_BOLD)
    .fontSize(FS_SUMMARY_VALUE)
    .fillColor(COLOR_BLACK)
    .text(formatAngka(summary.totalItem), itemX, textY, {
      width: itemWidth,

      align: "center",

      lineBreak: false,
    });

  return y + SUMMARY_ROW_HEIGHT;
}

/* ==========================================================
   SUMMARY OWNER
========================================================== */

/*
 * Struktur:
 *
 * No | Nama | Harga | Total Item | Total Nilai
 *
 *
 * Row 1:
 *
 * Keterangan ................ 6       Rp 120.000
 *
 *
 * Row 2:
 *
 * Terbilang : ............... GRAND TOTAL  Rp 120.000
 *
 *
 * Tidak ada:
 *
 * - label Total Item
 * - label Total Nilai
 * - border-top Grand Total
 */

function drawSummaryOwner(
  doc: PDFKit.PDFDocument,
  y: number,
  summary: BarangKeluarSummary,
  columns: TableColumn[],
): number {
  /*
   * ========================================================
   * COLUMN WIDTH
   * ========================================================
   */

  const noWidth = getColumnWidth(columns, 0);

  const namaWidth = getColumnWidth(columns, 1);

  const hargaWidth = getColumnWidth(columns, 2);

  const itemWidth = getColumnWidth(columns, 3);

  const nilaiWidth = getColumnWidth(columns, 4);

  /*
   * Area Keterangan:
   *
   * No + Nama + Harga
   */

  const descriptionWidth = noWidth + namaWidth + hargaWidth;

  const itemX = PADDING_X + descriptionWidth;

  const nilaiX = itemX + itemWidth;

  /*
   * ========================================================
   * ROW 1
   * KETERANGAN + TOTAL ITEM + TOTAL NILAI
   * ========================================================
   */

  const row1Y = y + SUMMARY_PADDING_TOP;

  /*
   * KETERANGAN
   */

  const notesTitle = "Keterangan :";

  const notesText = summary.keterangan || "-";

  doc
    .font(FONT_BOLD)
    .fontSize(FS_SUMMARY_DESCRIPTION)
    .fillColor(COLOR_BLACK)
    .text(notesTitle, PADDING_X, row1Y, {
      lineBreak: false,
    });

  const notesTitleWidth = doc.widthOfString(notesTitle);

  doc
    .font(FONT_REGULAR)
    .fontSize(FS_SUMMARY_DESCRIPTION)
    .text(
      notesText,
      PADDING_X + notesTitleWidth + SUMMARY_DESCRIPTION_GAP,
      row1Y,
      {
        width: Math.max(
          1,
          descriptionWidth - notesTitleWidth - SUMMARY_DESCRIPTION_GAP,
        ),

        lineBreak: false,
      },
    );

  /*
   * TOTAL ITEM
   *
   * Langsung di bawah
   * kolom Total Item.
   *
   * CENTER
   */

  doc
    .font(FONT_BOLD)
    .fontSize(FS_SUMMARY_VALUE)
    .fillColor(COLOR_BLACK)
    .text(formatAngka(summary.totalItem), itemX, row1Y, {
      width: itemWidth,

      align: "center",

      lineBreak: false,
    });

  /*
   * TOTAL NILAI
   *
   * Langsung di bawah
   * kolom Total Nilai.
   *
   * RIGHT
   */

  doc
    .font(FONT_BOLD)
    .fontSize(FS_SUMMARY_VALUE)
    .fillColor(COLOR_BLACK)
    .text(formatRupiah(summary.totalNilai), nilaiX, row1Y, {
      width: nilaiWidth,

      align: "right",

      lineBreak: false,
    });

  /*
   * ========================================================
   * ROW 2
   *
   * TERBILANG + GRAND TOTAL
   * ========================================================
   */

  const row2Y = y + SUMMARY_ROW_HEIGHT + SUMMARY_PADDING_TOP;

  /*
   * TERBILANG
   */

  if (summary.terbilang) {
    doc
      .font(FONT_ITALIC)
      .fontSize(FS_TERBILANG)
      .fillColor(COLOR_BLACK)
      .text(`Terbilang : ${summary.terbilang}`, PADDING_X, row2Y, {
        width: descriptionWidth,

        lineBreak: false,
      });
  }

  /*
   * GRAND TOTAL LABEL
   *
   * Sejajar dengan Terbilang.
   *
   * Ditempatkan di kolom
   * Total Item.
   */

  doc
    .font(FONT_BOLD)
    .fontSize(FS_GRAND_TOTAL)
    .fillColor(COLOR_BLACK)
    .text("GRAND TOTAL", itemX, row2Y, {
      width: itemWidth,

      align: "right",

      lineBreak: false,
    });

  /*
   * GRAND TOTAL VALUE
   *
   * Berada di kolom
   * Total Nilai.
   */

  doc
    .font(FONT_BOLD)
    .fontSize(FS_GRAND_TOTAL)
    .fillColor(COLOR_BLACK)
    .text(formatRupiah(summary.totalNilai), nilaiX, row2Y, {
      width: nilaiWidth,

      align: "right",

      lineBreak: false,
    });

  /*
   * TIDAK ADA BORDER TOP
   *
   * Grand Total sengaja
   * tanpa garis atas.
   */

  return y + SUMMARY_ROW_HEIGHT + SUMMARY_ROW_HEIGHT;
}

/* ==========================================================
   SUMMARY
========================================================== */

function drawSummary(
  doc: PDFKit.PDFDocument,
  y: number,
  summary: BarangKeluarSummary,
  owner: boolean,
  columns: TableColumn[],
): number {
  if (owner) {
    return drawSummaryOwner(doc, y, summary, columns);
  }

  return drawSummaryNonOwner(doc, y, summary, columns);
}

/* ==========================================================
   SIGNATURE
========================================================== */

function drawSignature(doc: PDFKit.PDFDocument, y: number): void {
  const signatureWidth = CONTENT_WIDTH * 0.7;

  const signatureX = PADDING_X + CONTENT_WIDTH * 0.15;

  const leftX = signatureX;

  const rightX = signatureX + signatureWidth - SIGNATURE_BOX_WIDTH;

  const boxes = [
    {
      x: leftX,
      label: "Diketahui oleh",
    },

    {
      x: rightX,
      label: "Diterima oleh",
    },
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
   PAGE NUMBER
========================================================== */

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
   MAIN SERVICE
========================================================== */

export default function invoiceBarangKeluarPdf(
  data: InvoiceBarangKeluarData,
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    try {
      /*
       * PAGINATION
       */

      const pages = paginateItems(data.items);

      const renderPages = pages.length > 0 ? pages : [[]];

      const totalPages = renderPages.length;

      /*
       * OWNER
       */

      const owner = data.owner === true;

      /*
       * TABLE COLUMNS
       */

      const columns = getTableColumns(owner);

      /*
       * PDF DOCUMENT
       */

      const doc = new PDFDocument({
        size: [PAGE_WIDTH, PAGE_HEIGHT],

        margin: 0,

        bufferPages: true,
      });

      /*
       * BUFFER
       */

      const chunks: Buffer[] = [];

      doc.on("data", (chunk: Buffer) => {
        chunks.push(chunk);
      });

      doc.on("end", () => {
        resolve(Buffer.concat(chunks));
      });

      doc.on("error", reject);

      /*
       * RENDER PAGES
       */

      renderPages.forEach((pageItems, pageIndex) => {
        /*
         * PAGE BARU
         */

        if (pageIndex > 0) {
          doc.addPage({
            size: [PAGE_WIDTH, PAGE_HEIGHT],

            margin: 0,
          });
        }

        const isLastPage = pageIndex === totalPages - 1;

        /*
         * ROW OFFSET
         */

        const rowOffset = renderPages
          .slice(0, pageIndex)
          .reduce((total, page) => total + page.length, 0);

        /*
         * HEADER
         */

        const headerBottomY = drawHeader(doc, data);

        /*
         * DOCUMENT INFO
         */

        const documentInfoBottomY = drawDocumentInfo(doc, headerBottomY, data);

        /*
         * TABLE
         */

        const tableStartY = documentInfoBottomY + TABLE_MARGIN_TOP;

        let y = drawTableHeader(doc, tableStartY, columns);

        /*
         * TABLE ITEMS
         */

        pageItems.forEach((item, index) => {
          const isLastRow = index === pageItems.length - 1;

          y = drawTableRow(doc, y, item, rowOffset, index, isLastRow, columns);
        });

        /*
         * SUMMARY
         *
         * Hanya halaman terakhir.
         */

        if (isLastPage) {
          /*
           * Separator
           */

          y = drawSummarySeparator(doc, y);

          /*
           * Summary
           */

          y = drawSummary(doc, y, data.summary, owner, columns);

          /*
           * Signature
           */

          drawSignature(doc, y + SIGNATURE_MARGIN_TOP);
        }

        /*
         * PAGE NUMBER
         */

        drawPageNumber(doc, pageIndex, totalPages);
      });

      /*
       * FINISH PDF
       */

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
}
