/**
 * invoiceBarangMasukPdfService.ts
 *
 * Service generate PDF "Barang Masuk" menggunakan PDFKit.
 *
 * Layout disesuaikan dengan:
 * - invoice-barang-masuk.ejs
 * - invoice-barang-masuk.css
 *
 * Ukuran halaman:
 * - 9.5in x 6in
 *
 * Pagination:
 * - halaman normal: maksimal 14 item
 * - halaman terakhir: maksimal 8 item
 *
 * Konversi:
 * - 1 CSS px = 0.75 pt
 */

import PDFDocument from "pdfkit";

import { paginate } from "../helpers/paginate";

import { formatTanggalPanjang } from "../helpers/date";

import { formatAngka, formatRupiah } from "../helpers/currency";

/* ==========================================================
 * TYPES
 * ========================================================== */

interface InvoiceCompany {
  name: string;
  address: string;
  phone: string;
}

interface BarangMasukMeta {
  kodeReferensi: string;
  tanggal: string | Date;
  author?: string | null;
}

interface ProdukInfo {
  /**
   * Tetap dipertahankan karena data produk
   * kemungkinan masih mengandung kode.
   *
   * Tidak ditampilkan di PDF.
   */
  kode?: string | null;

  nama: string;

  hargaBeli: number;

  isiPerBox: number;
}

interface BarangMasukItem {
  produk: ProdukInfo;

  jumlahBox: number;

  jumlahStok: number;
}

interface BarangMasukSummary {
  keterangan?: string | null;

  totalBox?: number | null;

  totalItem: number;

  totalNilai: number;

  terbilang?: string | null;
}

interface InvoiceBarangMasukData {
  company: InvoiceCompany;

  meta: BarangMasukMeta;

  items: BarangMasukItem[];

  owner: boolean;

  /**
   * Nama field dipertahankan sesuai EJS.
   */
  sumary: BarangMasukSummary;
}

interface TableColumn {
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

/**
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

/* ==========================================================
 * FONT
 * ========================================================== */

const FONT_REGULAR = "Helvetica";

const FONT_BOLD = "Helvetica-Bold";

const FONT_ITALIC = "Helvetica-Oblique";

const COLOR_BLACK = "#000000";

/* ==========================================================
 * FONT SIZE
 * ========================================================== */

/**
 * Mengikuti CSS terbaru:
 *
 * global       15px
 * brand        22px
 * ket          13px
 * address      11px
 * info         14px
 * table header 14px
 * table body   14px
 * nama barang  14px
 * summary      18px
 * keterangan   13px
 * terbilang    13px
 * signature    15px
 * page         15px
 */

const FS_BRAND = px(22);

const FS_KET = px(13);

const FS_ADDRESS = px(11);

const FS_INFO = px(14);

const FS_TABLE_HEADER = px(14);

const FS_TABLE_BODY = px(14);

const FS_ITEM_NAME = px(14);

const FS_SUMMARY = px(18);

const FS_SUMMARY_DESCRIPTION = px(13);

const FS_TERBILANG = px(13);

const FS_SIGNATURE = px(15);

const FS_PAGE = px(13);

/* ==========================================================
 * HEADER
 * ========================================================== */

const LEFT_HEADER_WIDTH = CONTENT_WIDTH * 0.6;

const RIGHT_HEADER_WIDTH = CONTENT_WIDTH * 0.4;

const HEADER_MARGIN_TOP = px(-20);

const HEADER_MARGIN_BOTTOM = px(8);

/* ==========================================================
 * BRAND
 * ========================================================== */

const BRAND_GAP = px(8);

const BRAND_DIVIDER_HEIGHT = px(22);

/* ==========================================================
 * DOCUMENT INFO
 * ========================================================== */

const INFO_LABEL_WIDTH = px(110);

const INFO_COLON_WIDTH = px(10);

const INFO_ROW_GAP = px(2);

const INFO_LINE_HEIGHT = FS_INFO * 1.4;

/* ==========================================================
 * TABLE
 * ========================================================== */

const TABLE_MARGIN_TOP = px(8);

const TABLE_HEADER_PADDING_Y = px(5);

const TABLE_BODY_PADDING_Y = px(4);

const TABLE_CELL_PADDING_X = px(3);

const TABLE_HEADER_LINE_WIDTH = 1.125;

/**
 * ========================================================
 * OWNER
 * ========================================================
 *
 * Sesuai CSS:
 *
 * No          5%
 * Nama       32%
 * Harga      14%
 * Isi        12%
 * Box         9%
 * Item       12%
 * Nilai      16%
 *
 * Total = 100%
 */

const TABLE_COLUMNS_OWNER: TableColumn[] = [
  {
    label: "No",
    pct: 5,
    align: "center",
  },

  {
    label: "Nama Barang",
    pct: 32,
    align: "left",
  },

  {
    label: "Hrg. Beli",
    pct: 14,
    align: "right",
  },

  {
    label: "Isi Box",
    pct: 12,
    align: "center",
  },

  {
    label: "Jml. Box",
    pct: 9,
    align: "center",
  },

  {
    label: "Total Item",
    pct: 12,
    align: "center",
  },

  {
    label: "Total Nilai",
    pct: 16,
    align: "right",
  },
];

/**
 * ========================================================
 * NON OWNER
 * ========================================================
 *
 * Kolom yang tampil:
 *
 * No
 * Nama Barang
 * Isi Box
 * Jml. Box
 * Total Item
 *
 * CSS terbaru tidak memberikan width khusus
 * yang terpisah untuk mode non-owner.
 *
 * Oleh karena itu width mengikuti proporsi
 * kolom yang tersedia dari CSS.
 */

const TABLE_COLUMNS_PUBLIC: TableColumn[] = [
  {
    label: "No",
    pct: 5,
    align: "center",
  },

  {
    label: "Nama Barang",
    pct: 32,
    align: "left",
  },

  {
    label: "Isi Box",
    pct: 12,
    align: "center",
  },

  {
    label: "Jml. Box",
    pct: 9,
    align: "center",
  },

  {
    label: "Total Item",
    pct: 12,
    align: "center",
  },
];

function getTableColumns(owner: boolean): TableColumn[] {
  const columns = owner ? TABLE_COLUMNS_OWNER : TABLE_COLUMNS_PUBLIC;

  const totalPct = columns.reduce((total, column) => total + column.pct, 0);

  /**
   * Normalisasi menjadi 100%.
   *
   * Owner sudah 100%.
   *
   * Non-owner:
   * 5 + 32 + 12 + 9 + 12 = 70
   *
   * Dinormalisasi agar memenuhi
   * lebar tabel PDF 100%.
   */

  return columns.map((column) => ({
    ...column,

    pct: (column.pct / totalPct) * 100,
  }));
}

const TABLE_HEADER_LINE_HEIGHT = FS_TABLE_HEADER * 1.2;

const TABLE_BODY_LINE_HEIGHT = FS_TABLE_BODY * 1.2;

const TABLE_HEADER_HEIGHT =
  TABLE_HEADER_PADDING_Y * 2 + TABLE_HEADER_LINE_HEIGHT;

const TABLE_ROW_HEIGHT = TABLE_BODY_PADDING_Y * 2 + TABLE_BODY_LINE_HEIGHT;

/* ==========================================================
 * SUMMARY
 * ========================================================== */

const SUMMARY_SEPARATOR_HEIGHT = px(5);

const SUMMARY_PADDING_TOP = px(3);

const SUMMARY_PADDING_BOTTOM = px(3);

const SUMMARY_LINE_HEIGHT = FS_SUMMARY * 1.3;

const SUMMARY_ROW_HEIGHT =
  SUMMARY_PADDING_TOP + SUMMARY_PADDING_BOTTOM + SUMMARY_LINE_HEIGHT;

/* ==========================================================
 * SIGNATURE
 * ========================================================== */

const SIGNATURE_MARGIN_TOP = px(18);

const SIGNATURE_BOX_WIDTH = px(180);

const SIGNATURE_SPACE_HEIGHT = px(58);

const SIGNATURE_LINE_WIDTH = 0.75;

const SIGNATURE_LABEL_HEIGHT = FS_SIGNATURE * 1.35;

/* ==========================================================
 * PAGE NUMBER
 * ========================================================== */

const PAGE_TOP = px(20);

const PAGE_RIGHT = px(40);

const PAGE_WIDTH_RESERVED = px(80);

/* ==========================================================
 * PAGINATION
 * ========================================================== */

/**
 * Halaman normal:
 * maksimal 14 item.
 *
 * Halaman terakhir:
 * maksimal 8 item.
 *
 * Summary hanya berada di halaman terakhir.
 */

const ROWS_PER_PAGE = 14;

const ROWS_LAST_PAGE = 8;

function paginateItems(items: BarangMasukItem[]): BarangMasukItem[][] {
  return paginate(items, ROWS_PER_PAGE, ROWS_LAST_PAGE);
}

/* ==========================================================
 * HELPERS
 * ========================================================== */

function getColumnX(colIndex: number, columns: TableColumn[]): number {
  let x = PADDING_X;

  for (let i = 0; i < colIndex; i++) {
    x += (columns[i].pct / 100) * CONTENT_WIDTH;
  }

  return x;
}

function getColumnWidth(colIndex: number, columns: TableColumn[]): number {
  return (columns[colIndex].pct / 100) * CONTENT_WIDTH;
}

/* ==========================================================
 * DOCUMENT INFO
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

  return Math.max(FS_INFO * 1.4, doc.y - y);
}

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
 * HEADER
 * ========================================================== */

function drawHeader(
  doc: PDFKit.PDFDocument,

  data: InvoiceBarangMasukData,
): number {
  const { company, meta } = data;

  const xLeft = PADDING_X;

  const yStart = PADDING_TOP + HEADER_MARGIN_TOP;

  let cursorY = yStart;

  /* ========================================================
   * BRAND
   * ======================================================== */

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
   * KETERANGAN
   * ======================================================== */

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
   * ADDRESS
   * ======================================================== */

  cursorY += px(1);

  doc
    .font(FONT_REGULAR)
    .fontSize(FS_ADDRESS)
    .text(company.address, xLeft, cursorY, {
      width: LEFT_HEADER_WIDTH,

      lineBreak: true,
    });

  cursorY = doc.y;

  /* ========================================================
   * DOCUMENT INFORMATION
   * ======================================================== */

  cursorY += px(12);

  const infoRows = [
    {
      label: "Kode Referensi",

      value: meta.kodeReferensi,
    },

    {
      label: "Tanggal",

      value: formatTanggalPanjang(meta.tanggal),
    },

    {
      label: "Dibuat Oleh",

      value: meta.author || "-",
    },
  ];

  const infoHeight = drawInfoColumn(
    doc,
    xLeft,
    cursorY,
    infoRows,
    LEFT_HEADER_WIDTH,
  );

  const leftBottomY = cursorY + infoHeight;

  /* ========================================================
   * DOCUMENT TITLE
   * ======================================================== */

  const xRight = PADDING_X + LEFT_HEADER_WIDTH;

  const titleY = yStart;

  doc
    .font(FONT_BOLD)
    .fontSize(px(16))
    .fillColor(COLOR_BLACK)
    .text("Barang Masuk", xRight, titleY, {
      width: RIGHT_HEADER_WIDTH,

      align: "left",

      lineBreak: false,
    });

  const rightBottomY = titleY + px(16) * 1.2;

  return Math.max(leftBottomY, rightBottomY) + HEADER_MARGIN_BOTTOM;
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
    const x = getColumnX(index, columns);

    const width = getColumnWidth(index, columns);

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
 * ========================================================== */

function drawTableRow(
  doc: PDFKit.PDFDocument,

  y: number,

  item: BarangMasukItem,

  rowOffset: number,

  index: number,

  isLastRow: boolean,

  owner: boolean,

  columns: TableColumn[],
): number {
  const totalNilai = Number(item.produk.hargaBeli) * Number(item.jumlahStok);

  /**
   * Kode barang sengaja tidak digunakan.
   *
   * EJS terbaru sudah menghapus
   * kolom Kode Barang.
   */

  const cells = owner
    ? [
        String(rowOffset + index + 1),

        item.produk.nama,

        formatRupiah(item.produk.hargaBeli),

        formatAngka(item.produk.isiPerBox),

        formatAngka(item.jumlahBox),

        formatAngka(item.jumlahStok),

        formatRupiah(totalNilai),
      ]
    : [
        String(rowOffset + index + 1),

        item.produk.nama,

        formatAngka(item.produk.isiPerBox),

        formatAngka(item.jumlahBox),

        formatAngka(item.jumlahStok),
      ];

  cells.forEach((value, cellIndex) => {
    const x = getColumnX(cellIndex, columns);

    const width = getColumnWidth(cellIndex, columns);

    /**
     * Nama Barang:
     * 14px
     *
     * Kolom lain:
     * 14px
     */

    const fontSize = cellIndex === 1 ? FS_ITEM_NAME : FS_TABLE_BODY;

    const align = columns[cellIndex].align;

    doc
      .font(FONT_REGULAR)
      .fontSize(fontSize)
      .fillColor(COLOR_BLACK)
      .text(value, x + TABLE_CELL_PADDING_X, y + TABLE_BODY_PADDING_Y, {
        width: width - TABLE_CELL_PADDING_X * 2,

        align,

        lineBreak: false,
      });
  });

  const lineY = y + TABLE_ROW_HEIGHT;

  /**
   * Border bawah hanya pada
   * row terakhir halaman.
   *
   * Sesuai:
   *
   * .items-table tbody tr.row-akhir {
   *   border-bottom: 1.5px solid #000;
   * }
   */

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

function drawSummarySeparator(
  doc: PDFKit.PDFDocument,

  y: number,
): number {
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
 * SUMMARY ROW
 * ========================================================== */

function drawSummaryRow(
  doc: PDFKit.PDFDocument,

  y: number,

  summary: BarangMasukSummary,

  owner: boolean,

  columns: TableColumn[],
): number {
  const textY = y + SUMMARY_PADDING_TOP;

  /* ========================================================
   * KETERANGAN
   * ======================================================== */

  /**
   * OWNER:
   *
   * No + Nama + Harga
   *
   * = sampai sebelum Isi Box
   *
   *
   * NON OWNER:
   *
   * No + Nama
   *
   * = sampai sebelum Isi Box
   */

  const notesEndIndex = owner ? 3 : 2;

  const notesX = PADDING_X + TABLE_CELL_PADDING_X;

  const notesWidth =
    getColumnX(notesEndIndex, columns) - PADDING_X - TABLE_CELL_PADDING_X * 2;

  /**
   * "Keterangan :" 13px
   */

  doc
    .font(FONT_BOLD)
    .fontSize(FS_SUMMARY_DESCRIPTION)
    .fillColor(COLOR_BLACK)
    .text("Keterangan :", notesX, textY, {
      lineBreak: false,
    });

  const notesTitleWidth = doc.widthOfString("Keterangan :");

  doc
    .font(FONT_REGULAR)
    .fontSize(FS_SUMMARY_DESCRIPTION)
    .text(` ${summary.keterangan || "-"}`, notesX + notesTitleWidth, textY, {
      width: Math.max(0, notesWidth - notesTitleWidth),

      lineBreak: false,
    });

  /* ========================================================
   * TOTAL BOX
   * ======================================================== */

  const boxColumnIndex = owner ? 4 : 3;

  const boxX = getColumnX(boxColumnIndex, columns);

  const boxWidth = getColumnWidth(boxColumnIndex, columns);

  doc
    .font(FONT_BOLD)
    .fontSize(FS_SUMMARY)
    .fillColor(COLOR_BLACK)
    .text(
      formatAngka(summary.totalBox ?? 0),
      boxX + TABLE_CELL_PADDING_X,
      textY,
      {
        width: boxWidth - TABLE_CELL_PADDING_X * 2,

        align: "center",

        lineBreak: false,
      },
    );

  /* ========================================================
   * TOTAL ITEM
   * ======================================================== */

  const itemColumnIndex = owner ? 5 : 4;

  const itemX = getColumnX(itemColumnIndex, columns);

  const itemWidth = getColumnWidth(itemColumnIndex, columns);

  doc
    .font(FONT_BOLD)
    .fontSize(FS_SUMMARY)
    .text(formatAngka(summary.totalItem), itemX + TABLE_CELL_PADDING_X, textY, {
      width: itemWidth - TABLE_CELL_PADDING_X * 2,

      align: "center",

      lineBreak: false,
    });

  /* ========================================================
   * TOTAL NILAI
   * ======================================================== */

  if (owner) {
    const nilaiColumnIndex = 6;

    const nilaiX = getColumnX(nilaiColumnIndex, columns);

    const nilaiWidth = getColumnWidth(nilaiColumnIndex, columns);

    doc
      .font(FONT_BOLD)
      .fontSize(FS_SUMMARY)
      .text(
        formatRupiah(summary.totalNilai),
        nilaiX + TABLE_CELL_PADDING_X,
        textY,
        {
          width: nilaiWidth - TABLE_CELL_PADDING_X * 2,

          align: "right",

          lineBreak: false,
        },
      );
  }

  return y + SUMMARY_ROW_HEIGHT;
}

/* ==========================================================
 * TERBILANG + GRAND TOTAL
 * ========================================================== */

function drawTerbilangAndGrandTotal(
  doc: PDFKit.PDFDocument,

  y: number,

  summary: BarangMasukSummary,

  owner: boolean,

  columns: TableColumn[],
): number {
  /**
   * Terbilang + Grand Total
   * hanya tampil untuk owner.
   */

  if (!owner) {
    return y;
  }

  const textY = y + SUMMARY_PADDING_TOP;

  /* ========================================================
   * TERBILANG
   * ======================================================== */

  if (summary.terbilang) {
    /**
     * Terbilang mengambil area
     * sebelah kiri.
     *
     * Grand Total tetap berada
     * di kolom Total Item + Total Nilai.
     */

    const terbilangWidth =
      getColumnX(5, columns) - PADDING_X - TABLE_CELL_PADDING_X * 2;

    doc
      .font(FONT_ITALIC)
      .fontSize(FS_TERBILANG)
      .fillColor(COLOR_BLACK)
      .text(
        `Terbilang : ${summary.terbilang}`,
        PADDING_X + TABLE_CELL_PADDING_X,
        textY,
        {
          width: terbilangWidth,

          lineBreak: false,
        },
      );
  }

  /**
   * Tidak ada border-top.
   *
   * Sesuai CSS terbaru:
   * Grand Total tidak diberi
   * garis atas tambahan.
   */

  return y + SUMMARY_ROW_HEIGHT;
}

/* ==========================================================
 * SIGNATURE
 * ========================================================== */

function drawSignature(
  doc: PDFKit.PDFDocument,

  y: number,
): void {
  /**
   * CSS:
   *
   * .signature {
   *   display: flex;
   *   justify-content: space-between;
   *   align-items: flex-start;
   *   width: 70%;
   *   margin-top: 18px;
   *   margin-left: 15%;
   * }
   *
   * .sign-box {
   *   width: 180px;
   *   text-align: center;
   * }
   *
   * .sign-space {
   *   height: 58px;
   * }
   */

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
    .text(
      text,

      PAGE_WIDTH - PAGE_RIGHT - PAGE_WIDTH_RESERVED,

      PAGE_TOP,

      {
        width: PAGE_WIDTH_RESERVED,

        align: "right",

        lineBreak: false,
      },
    );
}

/* ==========================================================
 * MAIN SERVICE
 * ========================================================== */

export function invoiceBarangMasukPdf(
  data: InvoiceBarangMasukData,
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    try {
      /* ==================================================
       * PAGINATION
       * ================================================== */

      const pages = paginateItems(data.items);

      const totalPages = pages.length;

      /* ==================================================
       * PDF DOCUMENT
       * ================================================== */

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

      /* ==================================================
       * RENDER PAGES
       * ================================================== */

      pages.forEach((pageItems, pageIndex) => {
        /**
         * Halaman pertama
         * sudah dibuat otomatis.
         */

        if (pageIndex > 0) {
          doc.addPage({
            size: [PAGE_WIDTH, PAGE_HEIGHT],

            margin: 0,
          });
        }

        const isLastPage = pageIndex === totalPages - 1;

        const columns = getTableColumns(data.owner);

        /* ==================================================
         * ROW OFFSET
         * ================================================== */

        const rowOffset = pages
          .slice(0, pageIndex)
          .reduce((total, page) => total + page.length, 0);

        /* ==================================================
         * HEADER
         * ================================================== */

        const headerBottomY = drawHeader(doc, data);

        /* ==================================================
         * TABLE START
         * ================================================== */

        const tableStartY = headerBottomY + TABLE_MARGIN_TOP;

        /* ==================================================
         * TABLE HEADER
         * ================================================== */

        let y = drawTableHeader(doc, tableStartY, columns);

        /* ==================================================
         * TABLE ITEMS
         * ================================================== */

        pageItems.forEach((item, index) => {
          const isLastRow = index === pageItems.length - 1;

          y = drawTableRow(
            doc,
            y,
            item,
            rowOffset,
            index,
            isLastRow,
            data.owner,
            columns,
          );
        });

        /* ==================================================
         * LAST PAGE ONLY
         *
         * SUMMARY
         * TERBILANG
         * GRAND TOTAL
         * SIGNATURE
         * ================================================== */

        if (isLastPage) {
          /* ==============================================
           * SUMMARY SEPARATOR
           * ============================================== */

          y = drawSummarySeparator(doc, y);

          /* ==============================================
           * SUMMARY UTAMA
           * ============================================== */

          y = drawSummaryRow(doc, y, data.sumary, data.owner, columns);

          /* ==============================================
           * TERBILANG + GRAND TOTAL
           *
           * Satu baris.
           * Tanpa border-top.
           * ============================================== */

          if (data.owner) {
            y = drawTerbilangAndGrandTotal(
              doc,
              y,
              data.sumary,
              data.owner,
              columns,
            );
          }

          /* ==============================================
           * SIGNATURE
           * ============================================== */

          drawSignature(doc, y + SIGNATURE_MARGIN_TOP);
        }

        /* ==================================================
         * PAGE NUMBER
         * ================================================== */

        drawPageNumber(doc, pageIndex, totalPages);
      });

      /* ==================================================
       * END PDF
       * ================================================== */

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
}
