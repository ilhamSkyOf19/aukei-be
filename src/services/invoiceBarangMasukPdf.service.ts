/**
 * invoiceBarangMasukPdfService.ts
 *
 * Service untuk generate PDF dokumen "Barang Masuk" menggunakan PDFKit,
 * mengikuti struktur invoice-barang-masuk.ejs + invoice-barang-masuk.css.
 *
 * Ukuran halaman:
 * 9.5in x 5.5in
 *
 * Konversi:
 * 1 CSS px = 0.75 pt
 */

import PDFDocument, { fontSize } from "pdfkit";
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

interface BarangMasukMeta {
  kodeReferensi: string;
  tanggal: string | Date;
  author?: string | null;
}

interface ProdukInfo {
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
  totalItem: number;
  totalNilai: number;
  terbilang?: string | null;
}

interface InvoiceBarangMasukData {
  company: InvoiceCompany;
  meta: BarangMasukMeta;
  items: BarangMasukItem[];

  /**
   * Nama field sengaja dipertahankan:
   * "sumary" sesuai dengan EJS.
   */
  sumary: BarangMasukSummary;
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
 * KONSTANTA
 * ========================================================== */

const PX_TO_PT = 0.75;

const px = (value: number): number => {
  return value * PX_TO_PT;
};

const FS_DOC_TITLE = px(18);

/* ==========================================================
 * PAGE
 * ========================================================== */

const PAGE_WIDTH = 9.5 * 72;
const PAGE_HEIGHT = 5.5 * 72;

/*
 * CSS:
 *
 * .invoice {
 *   width: 9.5in;
 *   height: 5.5in;
 *   padding: 2rem;
 * }
 *
 * 2rem = 32px = 24pt
 */
const PADDING = px(32);

const CONTENT_WIDTH = PAGE_WIDTH - PADDING * 2;

/* ==========================================================
 * FONT
 * ========================================================== */

const FONT_REGULAR = "Helvetica";
const FONT_BOLD = "Helvetica-Bold";
const FONT_ITALIC = "Helvetica-Oblique";

const COLOR_BLACK = "#000000";

/*
 * Warna border body tabel pada CSS:
 *
 * border-bottom: 1px dashed #000;
 */
const COLOR_DASH = "#000000";

/* ==========================================================
 * FONT SIZE
 *
 * Mengikuti CSS terbaru.
 * ========================================================== */

const FS_BRAND = px(24);
const FS_KET = px(15);
const FS_ADDRESS = px(12);
const FS_INFO = px(12);
const FS_TABLE_HEADER = px(14);
const FS_TABLE_BODY = px(14);
const FS_SUMMARY = px(14);
const FS_GRAND_TOTAL_LABEL = px(14);
const FS_GRAND_TOTAL_VALUE = px(18);
const FS_SIGNATURE = px(14);
const FS_PAGE_NUMBER = px(12);

/* ==========================================================
 * HEADER
 * ========================================================== */

/*
 * CSS:
 *
 * .left-header {
 *   width: 60%;
 * }
 *
 * .right-header {
 *   width: 40%;
 * }
 */
const LEFT_HEADER_WIDTH = CONTENT_WIDTH * 0.6;
const RIGHT_HEADER_WIDTH = CONTENT_WIDTH * 0.4;

const HEADER_MARGIN_BOTTOM = px(10);

/* ==========================================================
 * BRAND
 * ========================================================== */

const BRAND_GAP = px(14);
const BRAND_DIVIDER_HEIGHT = px(26);

/* ==========================================================
 * DOCUMENT INFORMATION
 * ========================================================== */

const INFO_LABEL_WIDTH = px(120);
const INFO_COLON_WIDTH = px(10);

const INFO_ROW_GAP = px(2);

const INFO_LINE_HEIGHT = FS_INFO * 1.4;

/* ==========================================================
 * TABLE
 * ========================================================== */

const TABLE_MARGIN_TOP = px(10);

const TABLE_HEADER_PADDING_Y = px(6);
const TABLE_BODY_PADDING_Y = px(5);

const TABLE_CELL_PADDING_X = px(4);

/*
 * Mengikuti EJS/CSS terbaru:
 *
 * .col-no    5%
 * .col-kode  14%
 * .col-nama  17%
 * .col-harga 13%
 * .col-box   14%
 * .col-isi   10%
 * .col-item  10%
 * .col-nilai 17%
 *
 * Total = 100%
 */
const TABLE_COLUMNS: TableColumn[] = [
  {
    label: "No",
    pct: 5,
    align: "center",
  },
  {
    label: "Kode Barang",
    pct: 14,
    align: "left",
  },
  {
    label: "Nama Barang",
    pct: 17,
    align: "left",
  },
  {
    label: "Harga Beli",
    pct: 13,
    align: "right",
  },
  {
    label: "Jumlah Box",
    pct: 14,
    align: "center",
  },
  {
    label: "Isi Per Box",
    pct: 10,
    align: "center",
  },
  {
    label: "Total Item",
    pct: 10,
    align: "center",
  },
  {
    label: "Total Nilai",
    pct: 17,
    align: "right",
  },
];

const BODY_COLUMN_ALIGN: Array<"left" | "center" | "right"> = [
  "center",
  "left",
  "left",
  "right",
  "center",
  "center",
  "center",
  "right",
];

/*
 * Tinggi header tabel.
 *
 * CSS:
 * padding: 6px 4px
 * font-size: 14px
 * line-height: 1.2
 */
const TABLE_HEADER_HEIGHT = TABLE_HEADER_PADDING_Y * 2 + FS_TABLE_HEADER * 1.2;

/*
 * Tinggi body row.
 *
 * CSS:
 * padding: 5px 4px
 * font-size: 14px
 * line-height: 1.2
 */
const TABLE_ROW_HEIGHT = TABLE_BODY_PADDING_Y * 2 + FS_TABLE_BODY * 1.2;

/* ==========================================================
 * SUMMARY
 * ========================================================== */

const SUMMARY_SEPARATOR_HEIGHT = px(5);

const SUMMARY_ROW_PADDING_TOP = px(3);
const SUMMARY_ROW_PADDING_BOTTOM = px(3);

const SUMMARY_LINE_HEIGHT = FS_SUMMARY * 1.3;

const SUMMARY_ROW_HEIGHT =
  SUMMARY_ROW_PADDING_TOP + SUMMARY_ROW_PADDING_BOTTOM + SUMMARY_LINE_HEIGHT;

const SUMMARY_LABEL_PADDING_RIGHT = px(10);

/* ==========================================================
 * GRAND TOTAL
 * ========================================================== */

const GRAND_TOTAL_PADDING_TOP = px(5);
const GRAND_TOTAL_PADDING_BOTTOM = px(3);

const GRAND_TOTAL_LINE_HEIGHT = FS_GRAND_TOTAL_LABEL * 1.2;

const GRAND_TOTAL_ROW_HEIGHT =
  GRAND_TOTAL_PADDING_TOP +
  GRAND_TOTAL_PADDING_BOTTOM +
  GRAND_TOTAL_LINE_HEIGHT;

/* ==========================================================
 * SIGNATURE
 * ========================================================== */

const SIGNATURE_MARGIN_TOP = px(18);

const SIGNATURE_BOX_WIDTH = px(200);

const SIGNATURE_SPACE_HEIGHT = px(55);

const SIGNATURE_LABEL_HEIGHT = FS_SIGNATURE * 1.35;

/* ==========================================================
 * PAGINATION
 *
 * Karena ukuran font tabel sekarang 14px dan padding invoice
 * 2rem, kapasitas halaman lebih kecil dibanding service lama.
 *
 * Halaman biasa:
 * 11 item
 *
 * Halaman terakhir:
 * 5 item
 *
 * Angka ini tetap menjadi batas aman agar summary + tanda tangan
 * tidak keluar dari tinggi 5.5 inch.
 * ========================================================== */

const ROWS_PER_PAGE = 11;
const ROWS_LAST_PAGE = 5;

/* ==========================================================
 * PAGINATION HELPER
 * ========================================================== */

function paginateItems(items: BarangMasukItem[]): BarangMasukItem[][] {
  return paginate(items, ROWS_PER_PAGE, ROWS_LAST_PAGE);
}

/* ==========================================================
 * OUTER BORDER
 * ========================================================== */

function drawOuterBorder(doc: PDFKit.PDFDocument): void {
  doc
    .save()
    .dash(3, {
      space: 2,
    })
    .lineWidth(0.75)
    .strokeColor(COLOR_BLACK)
    .rect(0.5, 0.5, PAGE_WIDTH - 1, PAGE_HEIGHT - 1)
    .stroke()
    .undash()
    .restore();
}

/* ==========================================================
 * INFO ROW
 * ========================================================== */

function drawInfoRow(
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  label: string,
  value: string,
  labelWidth: number,
  rowWidth: number,
  boldValue = false,
): void {
  /*
   * LABEL
   */
  doc.font(FONT_BOLD).fontSize(FS_INFO).fillColor(COLOR_BLACK);

  doc.text(label, x, y, {
    width: labelWidth,
    lineBreak: false,
  });

  /*
   * COLON
   */
  doc.font(FONT_REGULAR).fontSize(FS_INFO);

  doc.text(":", x + labelWidth, y, {
    width: INFO_COLON_WIDTH,
    align: "center",
    lineBreak: false,
  });

  /*
   * VALUE
   */
  doc.font(boldValue ? FONT_BOLD : FONT_REGULAR).fontSize(FS_INFO);

  doc.text(value, x + labelWidth + INFO_COLON_WIDTH, y, {
    width: rowWidth - labelWidth - INFO_COLON_WIDTH,

    lineBreak: true,
  });
}

/* ==========================================================
 * INFO COLUMN
 * ========================================================== */

function drawInfoColumn(
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  rows: InfoRowSpec[],
  labelWidth: number,
  colWidth: number,
): number {
  let cursorY = y;

  rows.forEach((row, index) => {
    drawInfoRow(
      doc,
      x,
      cursorY,
      row.label,
      row.value,
      labelWidth,
      colWidth,
      row.bold ?? false,
    );

    cursorY += INFO_LINE_HEIGHT;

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

  /*
   * CSS:
   *
   * .invoice {
   *   padding: 2rem;
   * }
   *
   * .header {
   *   margin-top: -20px;
   * }
   *
   * 20px = 15pt
   */
  const xLeft = PADDING;

  const yStart = PADDING - px(20);

  /* ========================================================
     LEFT HEADER
  ======================================================== */

  let cursorY = yStart;

  /*
   * BRAND
   *
   * EJS:
   *
   * <h1 class="brand">
   *   <span class="brand-name">
   *     company.name
   *   </span>
   *
   *   <span class="brand-divider"></span>
   *
   *   <span class="brand-javafon">
   *     JAVAFON
   *   </span>
   * </h1>
   */

  // const javafonWidth = doc.widthOfString("JAVAFON", {
  //   font: FONT_BOLD,
  //   size: FS_BRAND,
  // });

  doc.font(FONT_BOLD).fontSize(FS_BRAND);

  const brandNameWidth = doc.widthOfString(company.name);

  const dividerX = xLeft + brandNameWidth + BRAND_GAP;

  const javafonX = dividerX + BRAND_GAP;

  doc.font(FONT_BOLD).fontSize(FS_BRAND).fillColor(COLOR_BLACK);

  doc.text(company.name, xLeft, cursorY, {
    lineBreak: false,
  });

  /*
   * Divider
   */
  doc
    .save()
    .lineWidth(2)
    .strokeColor(COLOR_BLACK)
    .moveTo(dividerX, cursorY - px(1))
    .lineTo(dividerX, cursorY + BRAND_DIVIDER_HEIGHT - px(1))
    .stroke()
    .restore();

  /*
   * JAVAFON
   */
  doc.text("JAVAFON", javafonX, cursorY, {
    lineBreak: false,
  });

  /*
   * Tinggi brand mengikuti line-height 1.
   */
  cursorY += FS_BRAND;

  /* ========================================================
     KETERANGAN BRAND
  ======================================================== */

  cursorY += px(7);

  doc.font(FONT_REGULAR).fontSize(FS_KET);

  doc.text("Aukei distributor JAVAFON Tulang Bawang", xLeft, cursorY, {
    width: LEFT_HEADER_WIDTH,
    lineBreak: false,
  });

  cursorY += FS_KET * 1.35;

  /* ========================================================
     ADDRESS
  ======================================================== */

  cursorY += px(1);

  doc.font(FONT_REGULAR).fontSize(FS_ADDRESS);

  doc.text(company.address, xLeft, cursorY, {
    width: LEFT_HEADER_WIDTH,
  });

  cursorY = doc.y;

  /*
   * Catatan:
   *
   * EJS terbaru TIDAK menampilkan:
   *
   * Telp : company.phone
   *
   * sehingga tidak digambar di PDF.
   */

  /* ========================================================
     DOCUMENT INFORMATION
  ======================================================== */

  cursorY += px(15);

  const infoRows: InfoRowSpec[] = [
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
    INFO_LABEL_WIDTH,
    LEFT_HEADER_WIDTH,
  );

  const leftBottomY = cursorY + infoHeight;

  /* ========================================================
     RIGHT HEADER
  ======================================================== */

  const xRight = PADDING + LEFT_HEADER_WIDTH;

  /*
   * Karena header menggunakan:
   *
   * left  = 60%
   * right = 40%
   *
   * title tetap berada di sisi kanan.
   */

  const titleY = yStart + px(1);

  doc.font(FONT_BOLD).fontSize(FS_DOC_TITLE).fillColor(COLOR_BLACK);

  doc.text("Barang Masuk", xRight, titleY, {
    width: RIGHT_HEADER_WIDTH,
    align: "left",
    lineBreak: false,
  });

  const rightBottomY = titleY + FS_DOC_TITLE * 1.2;

  return Math.max(leftBottomY, rightBottomY);
}

/* ==========================================================
 * TABLE COLUMN X
 * ========================================================== */

function getColumnX(colIndex: number): number {
  let x = PADDING;

  for (let i = 0; i < colIndex; i++) {
    x += (TABLE_COLUMNS[i].pct / 100) * CONTENT_WIDTH;
  }

  return x;
}

/* ==========================================================
 * TABLE COLUMN WIDTH
 * ========================================================== */

function getColumnWidth(colIndex: number): number {
  return (TABLE_COLUMNS[colIndex].pct / 100) * CONTENT_WIDTH;
}

/* ==========================================================
 * TABLE HEADER
 * ========================================================== */

function drawTableHeader(doc: PDFKit.PDFDocument, y: number): number {
  doc.font(FONT_BOLD).fontSize(FS_TABLE_HEADER).fillColor(COLOR_BLACK);

  TABLE_COLUMNS.forEach((column, index) => {
    const x = getColumnX(index);

    const width = getColumnWidth(index);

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

  /*
   * Header bottom border.
   */
  const lineY = y + TABLE_HEADER_HEIGHT;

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

/* ==========================================================
 * TABLE BODY ROW
 * ========================================================== */

function drawTableRow(
  doc: PDFKit.PDFDocument,
  y: number,
  item: BarangMasukItem,
  rowOffset: number,
  index: number,
): number {
  doc.font(FONT_REGULAR).fontSize(FS_TABLE_BODY).fillColor(COLOR_BLACK);

  const totalNilaiBaris =
    Number(item.produk.hargaBeli) * Number(item.jumlahStok);

  /*
   * EJS:
   *
   * item.produk.kode ?? "-"
   *
   * Untuk PDF:
   * null / undefined -> "-"
   */
  const kodeBarang = item.produk.kode ?? "-";

  const cells: string[] = [
    String(rowOffset + index + 1),

    kodeBarang,

    item.produk.nama,

    formatRupiah(item.produk.hargaBeli),

    formatAngka(item.jumlahBox),

    formatAngka(item.produk.isiPerBox),

    formatAngka(item.jumlahStok),

    formatRupiah(totalNilaiBaris),
  ];

  cells.forEach((value, index) => {
    const x = getColumnX(index);

    const width = getColumnWidth(index);

    /*
     * Kode barang:
     *
     * jika "-" karena kode null/undefined,
     * maka center.
     *
     * Jika kode tersedia,
     * maka left.
     */
    let align = BODY_COLUMN_ALIGN[index];

    if (index === 1 && item.produk.kode == null) {
      align = "center";
    }

    doc.text(value, x + TABLE_CELL_PADDING_X, y + TABLE_BODY_PADDING_Y, {
      width: width - TABLE_CELL_PADDING_X * 2,

      align,

      lineBreak: false,
    });
  });

  /*
   * Dashed separator antar row.
   */
  const lineY = y + TABLE_ROW_HEIGHT;

  doc
    .save()
    .dash(2, {
      space: 1.5,
    })
    .lineWidth(0.75)
    .strokeColor(COLOR_DASH)
    .moveTo(PADDING, lineY)
    .lineTo(PADDING + CONTENT_WIDTH, lineY)
    .stroke()
    .undash()
    .restore();

  return lineY;
}

/* ==========================================================
 * SUMMARY SEPARATOR
 * ========================================================== */

function drawSummarySeparator(doc: PDFKit.PDFDocument, y: number): number {
  doc
    .save()
    .lineWidth(1.125)
    .strokeColor(COLOR_BLACK)
    .moveTo(PADDING, y)
    .lineTo(PADDING + CONTENT_WIDTH, y)
    .stroke()
    .restore();

  return y + SUMMARY_SEPARATOR_HEIGHT;
}

/* ==========================================================
 * SUMMARY ROW
 *
 * EJS:
 *
 * <td colspan="6">
 *   content
 * </td>
 *
 * <td>
 *   label
 * </td>
 *
 * <td>
 *   value
 * </td>
 * ========================================================== */

function drawSummaryRow(
  doc: PDFKit.PDFDocument,
  y: number,
  label: string,
  value: string,
  drawLeftContent: (x: number, y: number, width: number) => void,
): number {
  /*
   * Kolom 0 sampai 5.
   */
  const leftX = PADDING;

  const leftWidth = getColumnX(6) - PADDING;

  /*
   * Kolom label = kolom 6.
   */
  const labelX = getColumnX(6);

  const labelWidth = getColumnWidth(6);

  /*
   * Kolom value = kolom 7.
   */
  const valueX = getColumnX(7);

  const valueWidth = getColumnWidth(7);

  const textY = y + SUMMARY_ROW_PADDING_TOP;

  /*
   * LEFT CONTENT
   */
  drawLeftContent(
    leftX + TABLE_CELL_PADDING_X,
    textY,
    leftWidth - TABLE_CELL_PADDING_X * 2,
  );

  /*
   * LABEL
   */
  doc.font(FONT_BOLD).fontSize(FS_SUMMARY).fillColor(COLOR_BLACK);

  doc.text(label, labelX, textY, {
    width: labelWidth - SUMMARY_LABEL_PADDING_RIGHT,

    align: "right",

    lineBreak: false,
  });

  /*
   * VALUE
   */
  doc.font(FONT_BOLD).fontSize(FS_SUMMARY);

  doc.text(value, valueX + TABLE_CELL_PADDING_X, textY, {
    width: valueWidth - TABLE_CELL_PADDING_X * 2,

    align: "right",

    lineBreak: false,
  });

  return y + SUMMARY_ROW_HEIGHT;
}

/* ==========================================================
 * GRAND TOTAL
 *
 * EJS:
 *
 * <td colspan="5"></td>
 *
 * <td colspan="2">
 *   GRAND TOTAL
 * </td>
 *
 * <td>
 *   value
 * </td>
 * ========================================================== */

function drawGrandTotalRow(
  doc: PDFKit.PDFDocument,
  y: number,
  value: string,
): number {
  /*
   * Border atas seperti:
   *
   * .grand-total-row {
   *   border-top: 1.5px solid #000;
   * }
   */
  doc
    .save()
    .lineWidth(1.125)
    .strokeColor(COLOR_BLACK)
    .moveTo(PADDING, y)
    .lineTo(PADDING + CONTENT_WIDTH, y)
    .stroke()
    .restore();

  /*
   * colspan 5:
   * No
   * Kode
   * Nama
   * Harga
   * Box
   */
  const labelX = getColumnX(5);

  /*
   * colspan 2:
   * Isi Per Box
   * Total Item
   */
  const labelWidth = getColumnWidth(5) + getColumnWidth(6);

  /*
   * Value:
   * Total Nilai
   */
  const valueX = getColumnX(7);

  const valueWidth = getColumnWidth(7);

  const textY = y + GRAND_TOTAL_PADDING_TOP;

  /*
   * LABEL
   */
  doc.font(FONT_BOLD).fontSize(FS_GRAND_TOTAL_LABEL).fillColor(COLOR_BLACK);

  doc.text("GRAND TOTAL", labelX, textY, {
    width: labelWidth - SUMMARY_LABEL_PADDING_RIGHT,

    align: "right",

    lineBreak: false,
  });

  /*
   * VALUE
   */
  doc.font(FONT_BOLD).fontSize(FS_GRAND_TOTAL_VALUE);

  doc.text(value, valueX + TABLE_CELL_PADDING_X, textY, {
    width: valueWidth - TABLE_CELL_PADDING_X * 2,

    align: "right",

    lineBreak: false,
  });

  return y + GRAND_TOTAL_ROW_HEIGHT;
}

/* ==========================================================
 * SIGNATURE
 * ========================================================== */

function drawSignature(doc: PDFKit.PDFDocument, y: number): void {
  /*
   * EJS:
   *
   * display: flex
   * justify-content: space-around
   */
  const leftX = PADDING;

  const rightX = PADDING + CONTENT_WIDTH - SIGNATURE_BOX_WIDTH;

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
    doc.font(FONT_REGULAR).fontSize(FS_SIGNATURE).fillColor(COLOR_BLACK);

    /*
     * LABEL
     */
    doc.text(label, x, y, {
      width: SIGNATURE_BOX_WIDTH,

      align: "center",

      lineBreak: false,
    });

    /*
     * Garis tanda tangan.
     */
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
 * PAGE NUMBER
 * ========================================================== */

function drawPageNumber(
  doc: PDFKit.PDFDocument,
  pageIndex: number,
  totalPages: number,
): void {
  /*
   * CSS:
   *
   * .page {
   *   position: absolute;
   *   top: 20px;
   *   right: 40px;
   * }
   *
   * .page p {
   *   font-size: 12px;
   * }
   */
  const text = `Halaman ${pageIndex + 1}/${totalPages}`;

  doc.font(FONT_REGULAR).fontSize(FS_PAGE_NUMBER).fillColor(COLOR_BLACK);

  const width = px(80);

  const x = PAGE_WIDTH - px(40) - width;

  const y = px(20);

  doc.text(text, x, y, {
    width,
    align: "right",

    lineBreak: false,
  });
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
       * PDF DOCUMENT
       * ================================================== */

      const doc = new PDFDocument({
        size: [PAGE_WIDTH, PAGE_HEIGHT],

        margin: 0,

        bufferPages: true,
      });

      /* ==================================================
       * BUFFER
       * ================================================== */

      const chunks: Buffer[] = [];

      doc.on("data", (chunk: Buffer) => {
        chunks.push(chunk);
      });

      doc.on("end", () => {
        resolve(Buffer.concat(chunks));
      });

      doc.on("error", reject);

      /* ==================================================
       * PAGINATION
       * ================================================== */

      const pages = paginateItems(data.items);

      const totalPages = pages.length;

      /* ==================================================
       * RENDER EACH PAGE
       * ================================================== */

      pages.forEach((pageItems, pageIndex) => {
        /*
         * Page pertama sudah dibuat
         * oleh constructor PDFDocument.
         *
         * Page berikutnya:
         */
        if (pageIndex > 0) {
          doc.addPage({
            size: [PAGE_WIDTH, PAGE_HEIGHT],

            margin: 0,
          });
        }

        const isLastPage = pageIndex === totalPages - 1;

        /*
         * Offset nomor item.
         */
        const rowOffset = pages
          .slice(0, pageIndex)
          .reduce((total, page) => total + page.length, 0);

        /* ==============================================
         * OUTER BORDER
         * ============================================== */

        drawOuterBorder(doc);

        /* ==============================================
         * HEADER
         * ============================================== */

        const headerBottomY = drawHeader(doc, data);

        /* ==============================================
         * TABLE START
         * ============================================== */

        const tableStartY =
          headerBottomY + HEADER_MARGIN_BOTTOM + TABLE_MARGIN_TOP;

        /* ==============================================
         * TABLE HEADER
         * ============================================== */

        let y = drawTableHeader(doc, tableStartY);

        /* ==============================================
         * TABLE ITEMS
         * ============================================== */

        pageItems.forEach((item, index) => {
          y = drawTableRow(doc, y, item, rowOffset, index);
        });

        /* ==============================================
         * LAST PAGE SUMMARY
         * ============================================== */

        if (isLastPage) {
          const { sumary } = data;

          /* ============================================
           * SEPARATOR
           * ============================================ */

          y = drawSummarySeparator(doc, y);

          /* ============================================
           * TOTAL ITEM
           *
           * LEFT:
           * Keterangan : ...
           *
           * RIGHT:
           * Total Item
           * value
           * ============================================ */

          y = drawSummaryRow(
            doc,
            y,
            "Total Item",
            formatAngka(sumary.totalItem),
            (x, textY, width) => {
              doc.font(FONT_BOLD).fontSize(FS_SUMMARY).fillColor(COLOR_BLACK);

              doc.text("Keterangan :", x, textY, {
                width,
                continued: true,
                lineBreak: false,
              });

              doc.font(FONT_REGULAR).fontSize(FS_SUMMARY);

              doc.text(` ${sumary.keterangan || "-"}`, {
                width,
                lineBreak: false,
              });
            },
          );

          /* ============================================
           * TOTAL NILAI
           *
           * LEFT:
           * Terbilang
           *
           * RIGHT:
           * Total Nilai
           * value
           * ============================================ */

          y = drawSummaryRow(
            doc,
            y,
            "Total Nilai",
            formatRupiah(sumary.totalNilai),
            (x, textY, width) => {
              if (sumary.terbilang) {
                doc
                  .font(FONT_ITALIC)
                  .fontSize(FS_SUMMARY)
                  .fillColor(COLOR_BLACK);

                doc.text(`Terbilang : ${sumary.terbilang}`, x, textY, {
                  width,
                  lineBreak: false,
                });
              }
            },
          );

          /* ============================================
           * GRAND TOTAL
           * ============================================ */

          y = drawGrandTotalRow(doc, y, formatRupiah(sumary.totalNilai));

          /* ============================================
           * SIGNATURE
           * ============================================ */

          drawSignature(doc, y + SIGNATURE_MARGIN_TOP);
        }

        /* ==============================================
         * PAGE NUMBER
         * ============================================== */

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
