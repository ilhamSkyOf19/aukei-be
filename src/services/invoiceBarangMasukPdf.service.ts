/**
 * invoiceBarangMasukPdfService.ts
 *
 * Service generate PDF "Barang Masuk" menggunakan PDFKit.
 * Layout disamakan dengan invoice-barang-masuk.ejs + CSS terbaru.
 *
 * Ukuran halaman:
 * 9.5in x 6.5in
 *
 * Pagination:
 * paginate(items, 14, 9)
 * - halaman normal: maksimal 14 item
 * - halaman terakhir: maksimal 9 item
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
  totalBox?: number | null;
  totalItem: number;
  totalNilai: number;
  terbilang?: string | null;
}

interface InvoiceBarangMasukData {
  company: InvoiceCompany;
  meta: BarangMasukMeta;
  items: BarangMasukItem[];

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
const PAGE_HEIGHT = 6.5 * 72;

/* ==========================================================
 * INVOICE / PADDING
 * ========================================================== */

/*
 * CSS:
 *
 * .invoice {
 *   width: 9.5in;
 *   height: 6.5in;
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
 * ========================================================== */

/*
 * Mengikuti CSS:
 *
 * global          15px
 * brand           22px
 * ket             13px
 * address         11px
 * info            14px
 * table header    14px
 * table body      15px
 * nama barang     18px
 * summary         16px
 * terbilang       15px
 * signature       15px
 * page            15px
 */

const FS_GLOBAL = px(15);
const FS_BRAND = px(22);
const FS_KET = px(13);
const FS_ADDRESS = px(11);
const FS_INFO = px(14);
const FS_TABLE_HEADER = px(14);
const FS_TABLE_BODY = px(15);
const FS_ITEM_NAME = px(18);
const FS_SUMMARY = px(16);
const FS_TERBILANG = px(15);
const FS_SIGNATURE = px(15);
const FS_PAGE = px(15);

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
const TABLE_SEPARATOR_LINE_WIDTH = 0.75;

/*
 * Persis dengan CSS EJS:
 *
 * No       5%
 * Nama    25%
 * Kode     7%
 * Harga   14%
 * Isi     12%
 * Box      9%
 * Item    12%
 * Nilai   16%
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
    label: "Nama Barang",
    pct: 25,
    align: "left",
  },
  {
    label: "Kode",
    pct: 7,
    align: "left",
  },
  {
    label: "Harga Beli",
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

const SUMMARY_LABEL_PADDING_RIGHT = px(10);

/* ==========================================================
 * SIGNATURE
 * ========================================================== */

const SIGNATURE_MARGIN_TOP = px(15);
const SIGNATURE_BOX_WIDTH = px(180);
const SIGNATURE_SPACE_HEIGHT = px(58);
const SIGNATURE_LINE_WIDTH = 0.75;
const SIGNATURE_LINE_OFFSET = px(3);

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

/*
 * Sesuai permintaan:
 *
 * paginate(items, 14, 9)
 *
 * 14 = kapasitas halaman normal
 *  9 = kapasitas halaman terakhir
 */

const ROWS_PER_PAGE = 14;
const ROWS_LAST_PAGE = 9;

function paginateItems(items: BarangMasukItem[]): BarangMasukItem[][] {
  return paginate(items, ROWS_PER_PAGE, ROWS_LAST_PAGE);
}

/* ==========================================================
 * HELPERS
 * ========================================================== */

function getColumnX(colIndex: number): number {
  let x = PADDING_X;

  for (let i = 0; i < colIndex; i++) {
    x += (TABLE_COLUMNS[i].pct / 100) * CONTENT_WIDTH;
  }

  return x;
}

function getColumnWidth(colIndex: number): number {
  return (TABLE_COLUMNS[colIndex].pct / 100) * CONTENT_WIDTH;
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
 * ========================================================== */

function drawHeader(
  doc: PDFKit.PDFDocument,
  data: InvoiceBarangMasukData,
): number {
  const { company, meta } = data;

  const xLeft = PADDING_X;

  /*
   * CSS:
   * .header {
   *   margin-top: -20px;
   *   margin-bottom: 8px;
   * }
   */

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
    .fontSize(px(18))
    .fillColor(COLOR_BLACK)
    .text("Barang Masuk", xRight, titleY, {
      width: RIGHT_HEADER_WIDTH,
      align: "left",
      lineBreak: false,
    });

  const rightBottomY = titleY + px(18) * 1.2;

  return Math.max(leftBottomY, rightBottomY) + HEADER_MARGIN_BOTTOM;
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

  const lineY = y + TABLE_HEADER_HEIGHT;

  doc
    .save()
    .lineWidth(TABLE_HEADER_LINE_WIDTH)
    .strokeColor(COLOR_BLACK)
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
): number {
  const totalNilai = Number(item.produk.hargaBeli) * Number(item.jumlahStok);

  const kodeBarang = item.produk.kode ?? "-";

  const cells = [
    String(rowOffset + index + 1),
    item.produk.nama,
    kodeBarang,
    formatRupiah(item.produk.hargaBeli),
    formatAngka(item.produk.isiPerBox),
    formatAngka(item.jumlahBox),
    formatAngka(item.jumlahStok),
    formatRupiah(totalNilai),
  ];

  /*
   * EJS memiliki font khusus 18px untuk Nama Barang.
   * Kolom lain mengikuti font-size 15px global.
   */

  cells.forEach((value, cellIndex) => {
    const x = getColumnX(cellIndex);
    const width = getColumnWidth(cellIndex);

    const fontSize = cellIndex === 1 ? FS_ITEM_NAME : FS_TABLE_BODY;

    let align = BODY_COLUMN_ALIGN[cellIndex];

    /*
     * Di EJS:
     *
     * <td>
     *   <%= item.produk.kode ?? "-" %>
     * </td>
     *
     * CSS default text-align adalah left.
     */

    if (cellIndex === 2 && item.produk.kode == null) {
      align = "left";
    }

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

  doc
    .save()
    .dash(2, { space: 1.5 })
    .lineWidth(TABLE_SEPARATOR_LINE_WIDTH)
    .strokeColor(COLOR_BLACK)
    .moveTo(PADDING_X, lineY)
    .lineTo(PADDING_X + CONTENT_WIDTH, lineY)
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
): number {
  const textY = y + SUMMARY_PADDING_TOP;

  /*
   * EJS:
   *
   * td colspan="4" -> Keterangan
   * td             -> kosong
   * td             -> totalBox
   * td             -> totalItem
   * td             -> totalNilai
   */

  const notesX = PADDING_X + TABLE_CELL_PADDING_X;
  const notesWidth = getColumnX(4) - PADDING_X - TABLE_CELL_PADDING_X * 2;

  doc
    .font(FONT_BOLD)
    .fontSize(FS_SUMMARY)
    .fillColor(COLOR_BLACK)
    .text("Keterangan :", notesX, textY, {
      width: notesWidth,
      continued: true,
      lineBreak: false,
    });

  doc
    .font(FONT_REGULAR)
    .fontSize(FS_SUMMARY)
    .text(` ${summary.keterangan || "-"}`, {
      width: notesWidth,
      lineBreak: false,
    });

  /*
   * Total Box
   */

  const boxX = getColumnX(5);
  const boxWidth = getColumnWidth(5);

  doc
    .font(FONT_BOLD)
    .fontSize(FS_SUMMARY)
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

  /*
   * Total Item
   */

  const itemX = getColumnX(6);
  const itemWidth = getColumnWidth(6);

  doc.text(
    formatAngka(summary.totalItem),
    itemX + TABLE_CELL_PADDING_X,
    textY,
    {
      width: itemWidth - TABLE_CELL_PADDING_X * 2,
      align: "center",
      lineBreak: false,
    },
  );

  /*
   * Total Nilai
   */

  const nilaiX = getColumnX(7);
  const nilaiWidth = getColumnWidth(7);

  doc
    .font(FONT_BOLD)
    .fontSize(px(18))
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

  return y + SUMMARY_ROW_HEIGHT;
}

/* ==========================================================
 * TERBILANG
 * ========================================================== */

function drawTerbilang(
  doc: PDFKit.PDFDocument,
  y: number,
  terbilang?: string | null,
): number {
  if (!terbilang) {
    return y;
  }

  const textY = y + SUMMARY_PADDING_TOP;

  doc
    .font(FONT_ITALIC)
    .fontSize(FS_TERBILANG)
    .fillColor(COLOR_BLACK)
    .text(`Terbilang : ${terbilang}`, PADDING_X + TABLE_CELL_PADDING_X, textY, {
      width: CONTENT_WIDTH - TABLE_CELL_PADDING_X * 2,
      lineBreak: false,
    });

  return y + SUMMARY_PADDING_TOP + FS_TERBILANG * 1.35 + SUMMARY_PADDING_BOTTOM;
}

/* ==========================================================
 * SIGNATURE
 * ========================================================== */

function drawSignature(doc: PDFKit.PDFDocument, y: number): void {
  /*
   * CSS:
   *
   * .signature {
   *   display: flex;
   *   justify-content: space-between;
   *   align-items: flex-start;
   *   width: 100%;
   *   margin-top: 15px;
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

  const leftX = PADDING_X;
  const rightX = PADDING_X + CONTENT_WIDTH - SIGNATURE_BOX_WIDTH;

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
    .text(text, PAGE_WIDTH - PAGE_RIGHT - PAGE_WIDTH_RESERVED, PAGE_TOP, {
      width: PAGE_WIDTH_RESERVED,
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
      /*
       * Pagination harus sama dengan EJS.
       */

      const pages = paginateItems(data.items);

      const totalPages = pages.length;

      /*
       * PDFDocument otomatis membuat halaman pertama.
       */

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

      /* ====================================================
       * RENDER PAGES
       * ==================================================== */

      pages.forEach((pageItems, pageIndex) => {
        if (pageIndex > 0) {
          doc.addPage({
            size: [PAGE_WIDTH, PAGE_HEIGHT],
            margin: 0,
          });
        }

        const isLastPage = pageIndex === totalPages - 1;

        /*
         * Sama persis dengan EJS:
         *
         * const rowOffset = pages
         *   .slice(0, pageIndex)
         *   .reduce(
         *     (total, page) => total + page.length,
         *     0
         *   );
         */

        const rowOffset = pages
          .slice(0, pageIndex)
          .reduce((total, page) => total + page.length, 0);

        /* ==================================================
         * OUTER BORDER
         * ================================================== */

        drawOuterBorder(doc);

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

        let y = drawTableHeader(doc, tableStartY);

        /* ==================================================
         * TABLE ITEMS
         * ================================================== */

        pageItems.forEach((item, index) => {
          y = drawTableRow(doc, y, item, rowOffset, index);
        });

        /* ==================================================
         * LAST PAGE ONLY
         * SUMMARY + TERBILANG + SIGNATURE
         * ================================================== */

        if (isLastPage) {
          /*
           * Summary separator
           */

          y = drawSummarySeparator(doc, y);

          /*
           * Summary utama
           */

          y = drawSummaryRow(doc, y, data.sumary);

          /*
           * Terbilang
           */

          if (data.sumary.terbilang) {
            y = drawTerbilang(doc, y, data.sumary.terbilang);
          }

          /*
           * Signature
           */

          drawSignature(doc, y + SIGNATURE_MARGIN_TOP);
        }

        /* ==================================================
         * PAGE NUMBER
         * ================================================== */

        drawPageNumber(doc, pageIndex, totalPages);
      });

      /* ====================================================
       * END PDF
       * ==================================================== */

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
}
