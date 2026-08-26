import PDFDocument from "pdfkit";
import { paginate } from "../helpers/paginate";

/* =========================================================
 * TYPES
 * ========================================================= */

interface InvoiceBarangKeluarCompany {
  name: string;
  address: string;
  phone: string;
}

interface InvoiceBarangKeluarMeta {
  kodeReferensi: string;
  tanggal: string;
  author?: string | null;
  jenisKeluar?: string | null;
}

interface InvoiceBarangKeluarProduk {
  kode?: string | null;
  nama: string;
}

interface InvoiceBarangKeluarItem {
  produk: InvoiceBarangKeluarProduk;
  hargaModalSatuan: number;
  jumlahStok: number;
}

interface InvoiceBarangKeluarSummary {
  totalItem: number;
  totalNilai: number;
  terbilang?: string | null;
  keterangan?: string | null;
}

interface InvoiceBarangKeluarData {
  company: InvoiceBarangKeluarCompany;
  meta: InvoiceBarangKeluarMeta;
  items: InvoiceBarangKeluarItem[];
  summary: InvoiceBarangKeluarSummary;
}

/* =========================================================
 * PAGE
 *
 * CSS:
 *
 * @page {
 *   size: 9.5in 5.5in;
 *   margin: 0;
 * }
 * ========================================================= */

const PAGE_WIDTH = 9.5 * 72;
const PAGE_HEIGHT = 5.5 * 72;

/* =========================================================
 * PX -> PT
 *
 * Browser:
 * 96px = 1 inch
 *
 * PDF:
 * 72pt = 1 inch
 *
 * 1px = 0.75pt
 * ========================================================= */

const PX_TO_PT = 0.75;

function px(value: number): number {
  return value * PX_TO_PT;
}

/* =========================================================
 * INVOICE
 *
 * CSS:
 *
 * .invoice {
 *   width: 9.5in;
 *   height: 5.5in;
 *   padding: 2rem;
 * }
 *
 * 2rem = 32px
 * ========================================================= */

const INVOICE_PADDING = px(32);

const CONTENT_WIDTH = PAGE_WIDTH - INVOICE_PADDING * 2;

/* =========================================================
 * FONT
 * ========================================================= */

const FONT_REGULAR = "Helvetica";
const FONT_BOLD = "Helvetica-Bold";
const FONT_ITALIC = "Helvetica-Oblique";

/* =========================================================
 * FONT SIZE
 *
 * Mengikuti CSS EJS terbaru.
 * ========================================================= */

const FS_BODY = px(16);

const FS_BRAND = px(24);

const FS_KET = px(15);

const FS_ADDRESS = px(12);

const FS_DOCUMENT_TITLE = px(18);

const FS_INFO = px(14);

const FS_TABLE_HEADER = px(14);

const FS_TABLE_BODY = px(14);

const FS_SUMMARY = px(14);

const FS_GRAND_LABEL = px(14);

const FS_GRAND_VALUE = px(18);

const FS_PAGE = px(12);

/* =========================================================
 * HEADER
 *
 * CSS:
 *
 * .left-header {
 *   width: 60%;
 * }
 *
 * .right-header {
 *   width: 40%;
 * }
 * ========================================================= */

const LEFT_HEADER_WIDTH = CONTENT_WIDTH * 0.6;

const RIGHT_HEADER_WIDTH = CONTENT_WIDTH * 0.4;

/* =========================================================
 * INFO
 *
 * CSS:
 *
 * grid-template-columns:
 *   130px 20px 1fr;
 * ========================================================= */

const INFO_LABEL_WIDTH = px(130);

const INFO_COLON_WIDTH = px(20);

const INFO_ROW_GAP = px(2.5);

const INFO_LINE_HEIGHT = FS_INFO * 1.35;

/* =========================================================
 * DOCUMENT INFO
 *
 * CSS:
 *
 * margin-top: 15px;
 * gap: 4rem;
 *
 * first child: 48%
 * last child : 42%
 * ========================================================= */

const DOCUMENT_INFO_GAP = px(64);

const DOCUMENT_INFO_LEFT_WIDTH = CONTENT_WIDTH * 0.48;

const DOCUMENT_INFO_RIGHT_WIDTH = CONTENT_WIDTH * 0.42;

/* =========================================================
 * TABLE
 *
 * CSS:
 *
 * No          5%
 * Kode        16%
 * Nama        29%
 * Harga       17%
 * Total Item  11%
 * Total Nilai 22%
 * ========================================================= */

interface TableColumn {
  key: "no" | "kode" | "nama" | "harga" | "item" | "nilai";

  label: string;

  percentage: number;

  align: "left" | "center" | "right";
}

const TABLE_COLUMNS: TableColumn[] = [
  {
    key: "no",
    label: "No",
    percentage: 5,
    align: "center",
  },
  {
    key: "kode",
    label: "Kode Barang",
    percentage: 16,
    align: "left",
  },
  {
    key: "nama",
    label: "Nama Barang",
    percentage: 29,
    align: "left",
  },
  {
    key: "harga",
    label: "Harga Beli",
    percentage: 17,
    align: "right",
  },
  {
    key: "item",
    label: "Total Item",
    percentage: 11,
    align: "center",
  },
  {
    key: "nilai",
    label: "Total Nilai",
    percentage: 22,
    align: "right",
  },
];

/* =========================================================
 * TABLE DIMENSION
 *
 * CSS HEADER:
 *
 * padding: 6px 4px;
 * line-height: 1.15;
 *
 * CSS BODY:
 *
 * padding: 5px 4px;
 * line-height: 1.2;
 * ========================================================= */

const TABLE_CELL_PADDING_X = px(7);

const TABLE_HEADER_HEIGHT = px(24);

const TABLE_ROW_HEIGHT = px(22);

/* =========================================================
 * SUMMARY
 * ========================================================= */

const SUMMARY_ROW_HEIGHT = px(18);

const GRAND_TOTAL_HEIGHT = px(27);

/* =========================================================
 * SIGNATURE
 * ========================================================= */

const SIGNATURE_MARGIN_TOP = px(18);

const SIGNATURE_BOX_WIDTH = px(200);

const SIGNATURE_SPACE_HEIGHT = px(55);

/* =========================================================
 * FORMAT RUPIAH
 * ========================================================= */

function formatRupiah(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return "-";
  }

  return `Rp ${Number(value).toLocaleString("id-ID")}`;
}

/* =========================================================
 * FORMAT ANGKA
 * ========================================================= */

function formatAngka(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return "0";
  }

  return Number(value).toLocaleString("id-ID");
}

/* =========================================================
 * OUTER BORDER
 *
 * CSS:
 *
 * border: 1px dashed #000;
 * ========================================================= */

function drawOuterBorder(doc: PDFKit.PDFDocument): void {
  doc
    .save()
    .dash(3, {
      space: 2,
    })
    .lineWidth(px(1))
    .strokeColor("#000000")
    .rect(px(0.5), px(0.5), PAGE_WIDTH - px(1), PAGE_HEIGHT - px(1))
    .stroke()
    .undash()
    .restore();
}

/* =========================================================
 * BRAND
 * ========================================================= */

function drawBrand(
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  companyName: string,
  availableWidth: number,
): number {
  /*
   * Reset font secara eksplisit.
   *
   * Ini penting agar font dari elemen sebelumnya
   * tidak terbawa ke elemen berikutnya.
   */

  doc.font(FONT_BOLD).fontSize(FS_BRAND).fillColor("#000000");

  const brandNameWidth = doc.widthOfString(companyName);

  /*
   * Brand name
   */

  doc.text(companyName, x, y, {
    width: brandNameWidth,
    lineBreak: false,
  });

  /*
   * CSS:
   *
   * gap: 14px;
   *
   * divider:
   *
   * height: 26px;
   * border-left: 2px solid #000;
   */

  const dividerX = x + brandNameWidth + px(14);

  doc
    .save()
    .lineWidth(px(2))
    .strokeColor("#000000")
    .moveTo(dividerX, y - px(1))
    .lineTo(dividerX, y + px(25))
    .stroke()
    .restore();

  /*
   * JAVAFON
   */

  const javafonX = dividerX + px(14);

  doc.font(FONT_BOLD).fontSize(FS_BRAND).fillColor("#000000");

  doc.text("JAVAFON", javafonX, y, {
    width: availableWidth - (javafonX - x),
    lineBreak: false,
  });

  return y + FS_BRAND;
}

/* =========================================================
 * HEADER
 *
 * Struktur mengikuti EJS:
 *
 * HEADER
 * ├── LEFT HEADER
 * │   ├── BRAND
 * │   ├── KETERANGAN
 * │   └── ADDRESS
 * │
 * └── RIGHT HEADER
 *     └── Barang Keluar
 * ========================================================= */

function drawHeader(
  doc: PDFKit.PDFDocument,
  data: InvoiceBarangKeluarData,
): number {
  const { company } = data;

  const x = INVOICE_PADDING;

  /*
   * CSS:
   *
   * margin-top: -20px;
   */

  const y = INVOICE_PADDING - px(20);

  /* =======================================================
   * LEFT HEADER
   * ======================================================= */

  let leftY = y;

  /*
   * BRAND
   */

  leftY = drawBrand(doc, x, leftY, company.name, LEFT_HEADER_WIDTH);

  /*
   * KETERANGAN
   *
   * CSS:
   *
   * margin-top: 7px;
   * font-size: 15px;
   * font-weight: 500;
   *
   * Helvetica tidak memiliki weight 500 yang terpisah,
   * sehingga digunakan regular agar tidak menjadi bold.
   */

  leftY += px(7);

  doc.font(FONT_REGULAR).fontSize(FS_KET).fillColor("#000000");

  doc.text("Aukei distributor JAVAFON Tulang Bawang", x, leftY, {
    width: LEFT_HEADER_WIDTH,
    lineBreak: false,
  });

  leftY += FS_KET * 1.35;

  /*
   * ADDRESS
   */

  leftY += px(1);

  doc.font(FONT_REGULAR).fontSize(FS_ADDRESS).fillColor("#000000");

  doc.text(company.address, x, leftY, {
    width: LEFT_HEADER_WIDTH,
    lineBreak: false,
  });

  leftY += FS_ADDRESS * 1.35;

  /* =======================================================
   * RIGHT HEADER
   * ======================================================= */

  const rightX = x + CONTENT_WIDTH - RIGHT_HEADER_WIDTH;

  const titleY = y + px(1);

  doc.font(FONT_BOLD).fontSize(FS_DOCUMENT_TITLE).fillColor("#000000");

  doc.text("Barang Keluar", rightX, titleY, {
    width: RIGHT_HEADER_WIDTH,
    align: "left",
    lineBreak: false,
  });

  const rightBottom = titleY + FS_DOCUMENT_TITLE * 1.2;

  return Math.max(leftY, rightBottom);
}

/* =========================================================
 * INFO ROW
 *
 * CSS:
 *
 * grid-template-columns:
 * 130px 20px 1fr;
 * ========================================================= */

function drawInfoRow(
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  label: string,
  value: string | number | null | undefined,
  valueWidth: number,
): void {
  /*
   * LABEL
   */

  doc.font(FONT_BOLD).fontSize(FS_INFO).fillColor("#000000");

  doc.text(label, x, y, {
    width: INFO_LABEL_WIDTH,
    lineBreak: false,
  });

  /*
   * COLON
   */

  doc.font(FONT_REGULAR).fontSize(FS_INFO).fillColor("#000000");

  doc.text(":", x + INFO_LABEL_WIDTH, y, {
    width: INFO_COLON_WIDTH,
    align: "center",
    lineBreak: false,
  });

  /*
   * VALUE
   *
   * HARUS REGULAR.
   */

  doc.font(FONT_REGULAR).fontSize(FS_INFO).fillColor("#000000");

  doc.text(
    value === null || value === undefined ? "-" : String(value),
    x + INFO_LABEL_WIDTH + INFO_COLON_WIDTH,
    y,
    {
      width: valueWidth,
      lineBreak: false,
    },
  );
}

/* =========================================================
 * DOCUMENT INFORMATION
 *
 * CSS:
 *
 * margin-top: 15px;
 * gap: 4rem;
 * ========================================================= */

function drawDocumentInfo(
  doc: PDFKit.PDFDocument,
  y: number,
  data: InvoiceBarangKeluarData,
): number {
  const { meta } = data;

  const startY = y + px(15);

  const leftX = INVOICE_PADDING;

  const rightX = leftX + DOCUMENT_INFO_LEFT_WIDTH + DOCUMENT_INFO_GAP;

  /* =======================================================
   * LEFT
   * ======================================================= */

  let leftY = startY;

  drawInfoRow(
    doc,
    leftX,
    leftY,
    "Kode Referensi",
    meta.kodeReferensi,
    DOCUMENT_INFO_LEFT_WIDTH - INFO_LABEL_WIDTH - INFO_COLON_WIDTH,
  );

  leftY += INFO_LINE_HEIGHT + INFO_ROW_GAP;

  drawInfoRow(
    doc,
    leftX,
    leftY,
    "Tanggal",
    meta.tanggal,
    DOCUMENT_INFO_LEFT_WIDTH - INFO_LABEL_WIDTH - INFO_COLON_WIDTH,
  );

  leftY += INFO_LINE_HEIGHT;

  /* =======================================================
   * RIGHT
   * ======================================================= */

  let rightY = startY;

  drawInfoRow(
    doc,
    rightX,
    rightY,
    "Dibuat Oleh",
    meta.author || "-",
    DOCUMENT_INFO_RIGHT_WIDTH - INFO_LABEL_WIDTH - INFO_COLON_WIDTH,
  );

  rightY += INFO_LINE_HEIGHT + INFO_ROW_GAP;

  drawInfoRow(
    doc,
    rightX,
    rightY,
    "Jenis Keluar",
    meta.jenisKeluar || "-",
    DOCUMENT_INFO_RIGHT_WIDTH - INFO_LABEL_WIDTH - INFO_COLON_WIDTH,
  );

  rightY += INFO_LINE_HEIGHT;

  return Math.max(leftY, rightY);
}

/* =========================================================
 * TABLE COLUMN X
 * ========================================================= */

function getTableColumnX(index: number): number {
  let x = INVOICE_PADDING;

  for (let i = 0; i < index; i++) {
    x += (TABLE_COLUMNS[i].percentage / 100) * CONTENT_WIDTH;
  }

  return x;
}

/* =========================================================
 * TABLE COLUMN WIDTH
 * ========================================================= */

function getTableColumnWidth(index: number): number {
  return (TABLE_COLUMNS[index].percentage / 100) * CONTENT_WIDTH;
}

/* =========================================================
 * TABLE HEADER
 *
 * CSS:
 *
 * font-size: 14px;
 * font-weight: bold;
 * padding: 6px 4px;
 *
 * border-bottom:
 * 1.5px solid #000;
 * ========================================================= */

function drawTableHeader(doc: PDFKit.PDFDocument, y: number): number {
  /*
   * HEADER HARUS BOLD.
   */

  doc.font(FONT_BOLD).fontSize(FS_TABLE_HEADER).fillColor("#000000");

  TABLE_COLUMNS.forEach((column, index) => {
    const x = getTableColumnX(index);

    const width = getTableColumnWidth(index);

    doc.text(column.label, x + TABLE_CELL_PADDING_X, y + px(4), {
      width: width - TABLE_CELL_PADDING_X * 2,
      align: column.align,
      lineBreak: false,
    });
  });

  /*
   * border-bottom:
   * 1.5px solid #000
   */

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
 * ITEM TOTAL
 * ========================================================= */

function calculateItemTotal(item: InvoiceBarangKeluarItem): number {
  return Number(item.hargaModalSatuan) * Number(item.jumlahStok);
}

/* =========================================================
 * TABLE ROW
 *
 * INI BAGIAN PENTING:
 *
 * Semua data item REGULAR.
 *
 * Garis dashed:
 *
 * - halaman biasa  -> SELALU ADA
 * - halaman terakhir
 *   + row terakhir  -> TIDAK ADA
 * ========================================================= */

function drawTableRow(
  doc: PDFKit.PDFDocument,
  y: number,
  item: InvoiceBarangKeluarItem,
  rowOffset: number,
  index: number,
  isLastPage: boolean,
  isLastRow: boolean,
): number {
  const itemTotal = calculateItemTotal(item);

  const values = [
    String(rowOffset + index + 1),
    item.produk.kode ?? "-",
    item.produk.nama,
    formatRupiah(item.hargaModalSatuan),
    formatAngka(item.jumlahStok),
    formatRupiah(itemTotal),
  ];

  /*
   * PAKSA REGULAR.
   *
   * Jangan mengandalkan font state sebelumnya.
   */

  doc.font(FONT_REGULAR).fontSize(FS_TABLE_BODY).fillColor("#000000");

  values.forEach((value, columnIndex) => {
    const column = TABLE_COLUMNS[columnIndex];

    const x = getTableColumnX(columnIndex);

    const width = getTableColumnWidth(columnIndex);

    doc.text(value, x + TABLE_CELL_PADDING_X, y + px(5), {
      width: width - TABLE_CELL_PADDING_X * 2,
      align: column.align,
      lineBreak: false,
    });
  });

  const lineY = y + TABLE_ROW_HEIGHT;

  /*
   * PENTING:
   *
   * Hanya row terakhir pada halaman terakhir
   * yang tidak mempunyai dashed border.
   *
   * Row terakhir halaman 1/2/3 tetap mempunyai garis.
   */

  const skipBorder = isLastPage && isLastRow;

  if (!skipBorder) {
    doc
      .save()
      .dash(2, {
        space: 2,
      })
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
 * SUMMARY SEPARATOR
 *
 * CSS:
 *
 * height: 4px;
 * border-top: 1.5px solid #000;
 * ========================================================= */

function drawSummarySeparator(doc: PDFKit.PDFDocument, y: number): number {
  const lineY = y + px(8);

  doc
    .save()
    .lineWidth(1.125)
    .strokeColor("#000000")
    .moveTo(INVOICE_PADDING, lineY)
    .lineTo(INVOICE_PADDING + CONTENT_WIDTH, lineY)
    .stroke()
    .restore();

  return lineY + px(4);
}

/* =========================================================
 * SUMMARY
 * ========================================================= */

function drawSummary(
  doc: PDFKit.PDFDocument,
  y: number,
  summary: InvoiceBarangKeluarSummary,
): number {
  /*
   * colspan="4"
   *
   * 5 + 16 + 29 + 17
   * = 67%
   */

  const leftWidth = TABLE_COLUMNS.slice(0, 4).reduce(
    (total, column) => total + (column.percentage / 100) * CONTENT_WIDTH,
    0,
  );

  /*
   * Total Item = column 5
   */

  const labelWidth = getTableColumnWidth(4);

  /*
   * Total Nilai = column 6
   */

  const valueWidth = getTableColumnWidth(5);

  const leftX = INVOICE_PADDING;

  const labelX = leftX + leftWidth;

  const valueX = labelX + labelWidth;

  /* =======================================================
   * SUMMARY ROW 1
   * ======================================================= */

  const row1Y = y + px(3);

  /*
   * KETERANGAN LABEL
   *
   * BOLD.
   */

  doc.font(FONT_BOLD).fontSize(FS_SUMMARY).fillColor("#000000");

  const notesTitle = "Keterangan :";

  const notesTitleWidth = doc.widthOfString(notesTitle);

  doc.text(notesTitle, leftX, row1Y, {
    width: notesTitleWidth,
    lineBreak: false,
  });

  /*
   * KETERANGAN VALUE
   *
   * REGULAR.
   */

  doc.font(FONT_REGULAR).fontSize(FS_SUMMARY).fillColor("#000000");

  doc.text(summary.keterangan || "-", leftX + notesTitleWidth + px(4), row1Y, {
    width: leftWidth - notesTitleWidth - px(4),
    lineBreak: false,
  });

  /*
   * TOTAL ITEM LABEL
   *
   * BOLD.
   */

  doc.font(FONT_BOLD).fontSize(FS_SUMMARY).fillColor("#000000");

  doc.text("Total Item", labelX, row1Y, {
    width: labelWidth - px(10),
    align: "right",
    lineBreak: false,
  });

  /*
   * TOTAL ITEM VALUE
   *
   * BOLD sesuai CSS .summary-value.
   */

  doc.text(formatAngka(summary.totalItem), valueX, row1Y, {
    width: valueWidth - TABLE_CELL_PADDING_X,
    align: "right",
    lineBreak: false,
  });

  /* =======================================================
   * SUMMARY ROW 2
   * ======================================================= */
  const row2Y = y + SUMMARY_ROW_HEIGHT + px(8);

  /*
   * TERBILANG
   *
   * REGULAR + ITALIC.
   */

  if (summary.terbilang) {
    doc.font(FONT_ITALIC).fontSize(FS_SUMMARY).fillColor("#000000");

    doc.text(`Terbilang : ${summary.terbilang}`, leftX, row2Y, {
      width: leftWidth,
      lineBreak: false,
    });
  }

  /*
   * TOTAL NILAI LABEL
   */

  doc.font(FONT_BOLD).fontSize(FS_SUMMARY).fillColor("#000000");

  doc.text("Total Nilai", labelX, row2Y, {
    width: labelWidth - px(10),
    align: "right",
    lineBreak: false,
  });

  /*
   * TOTAL NILAI VALUE
   */

  doc.text(formatRupiah(summary.totalNilai), valueX, row2Y, {
    width: valueWidth - TABLE_CELL_PADDING_X,
    align: "right",
    lineBreak: false,
  });

  /* =======================================================
   * GRAND TOTAL
   *
   * EJS:
   *
   * colspan="3"
   * colspan="2"
   * value
   * ======================================================= */

  const grandTopY = y + SUMMARY_ROW_HEIGHT * 2 + px(12);

  /*
   * GRAND TOTAL TOP BORDER
   */

  doc
    .save()
    .lineWidth(1.125)
    .strokeColor("#000000")
    .moveTo(INVOICE_PADDING, grandTopY)
    .lineTo(INVOICE_PADDING + CONTENT_WIDTH, grandTopY)
    .stroke()
    .restore();

  /*
   * colspan="3"
   *
   * No       5%
   * Kode    16%
   * Nama    29%
   *
   * = 50%
   */

  const firstThreeWidth = TABLE_COLUMNS.slice(0, 3).reduce(
    (total, column) => total + (column.percentage / 100) * CONTENT_WIDTH,
    0,
  );

  /*
   * colspan="2"
   *
   * Harga Beli 17%
   * Total Item 11%
   *
   * = 28%
   */

  const grandLabelWidth = TABLE_COLUMNS.slice(3, 5).reduce(
    (total, column) => total + (column.percentage / 100) * CONTENT_WIDTH,
    0,
  );

  const grandLabelX = INVOICE_PADDING + firstThreeWidth;

  const grandValueX = grandLabelX + grandLabelWidth;

  /*
   * GRAND TOTAL LABEL
   */

  doc.font(FONT_BOLD).fontSize(FS_GRAND_LABEL).fillColor("#000000");

  doc.text("GRAND TOTAL", grandLabelX, grandTopY + px(6), {
    width: grandLabelWidth - px(10),
    align: "right",
    lineBreak: false,
  });

  /*
   * GRAND TOTAL VALUE
   */

  doc.font(FONT_BOLD).fontSize(FS_GRAND_VALUE).fillColor("#000000");

  doc.text(formatRupiah(summary.totalNilai), grandValueX, grandTopY + px(4), {
    width: getTableColumnWidth(5) - TABLE_CELL_PADDING_X,
    align: "right",
    lineBreak: false,
  });

  return grandTopY + GRAND_TOTAL_HEIGHT;
}

/* =========================================================
 * SIGNATURE
 *
 * CSS:
 *
 * justify-content: space-around;
 * margin-top: 18px;
 *
 * .sign-box {
 *   width: 200px;
 * }
 *
 * .sign-space {
 *   height: 55px;
 * }
 * ========================================================= */

function drawSignature(doc: PDFKit.PDFDocument, y: number): number {
  const signatureY = y + SIGNATURE_MARGIN_TOP;

  /*
   * Dua sign-box.
   */

  const totalBoxWidth = SIGNATURE_BOX_WIDTH * 2;

  /*
   * space-around:
   *
   * total available space dibagi 4.
   */

  const freeSpace = CONTENT_WIDTH - totalBoxWidth;

  const spaceAround = freeSpace / 4;

  const leftX = INVOICE_PADDING + spaceAround;

  const rightX = leftX + SIGNATURE_BOX_WIDTH + spaceAround * 2;

  const signatures = [
    {
      x: leftX,
      label: "Diketahui oleh",
    },
    {
      x: rightX,
      label: "Diterima oleh",
    },
  ];

  signatures.forEach(({ x, label }) => {
    /*
     * SIGNATURE LABEL
     *
     * REGULAR.
     */

    doc.font(FONT_REGULAR).fontSize(FS_BODY).fillColor("#000000");

    doc.text(label, x, signatureY, {
      width: SIGNATURE_BOX_WIDTH,
      align: "center",
      lineBreak: false,
    });

    /*
     * CSS:
     *
     * .sign-space {
     *   height: 55px;
     * }
     */

    const lineY = signatureY + FS_BODY * 1.35 + SIGNATURE_SPACE_HEIGHT + px(3);

    /*
     * CSS:
     *
     * .line {
     *   border-top: 1px solid #000;
     *   margin-top: 3px;
     * }
     */

    doc
      .save()
      .lineWidth(px(1))
      .strokeColor("#000000")
      .moveTo(x, lineY)
      .lineTo(x + SIGNATURE_BOX_WIDTH, lineY)
      .stroke()
      .restore();
  });

  return signatureY + FS_BODY * 1.35 + SIGNATURE_SPACE_HEIGHT;
}

/* =========================================================
 * PAGE NUMBER
 *
 * CSS:
 *
 * top: 20px;
 * right: 40px;
 *
 * font-size: 12px;
 * ========================================================= */

function drawPageNumber(
  doc: PDFKit.PDFDocument,
  pageIndex: number,
  totalPages: number,
): void {
  const width = px(100);

  doc.font(FONT_REGULAR).fontSize(FS_PAGE).fillColor("#000000");

  doc.text(
    `Halaman ${pageIndex + 1}/${totalPages}`,
    PAGE_WIDTH - px(40) - width,
    px(20),
    {
      width,
      align: "right",
      lineBreak: false,
    },
  );
}

/* =========================================================
 * MAIN SERVICE
 * ========================================================= */

function invoiceBarangKeluarPdf(
  data: InvoiceBarangKeluarData,
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    try {
      /* ===================================================
       * PDF
       * =================================================== */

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

      /* ===================================================
       * PAGINATION
       *
       * Pertahankan pagination existing.
       * =================================================== */

      const pages = paginate(data.items, 12, 6);

      /*
       * Pastikan minimal ada satu halaman.
       */

      const renderPages = pages.length > 0 ? pages : [[]];

      const totalPages = renderPages.length;

      /* ===================================================
       * RENDER
       * =================================================== */

      renderPages.forEach((pageItems, pageIndex) => {
        /*
         * Page pertama otomatis tersedia.
         */

        if (pageIndex > 0) {
          doc.addPage({
            size: [PAGE_WIDTH, PAGE_HEIGHT],
            margin: 0,
          });
        }

        const isLastPage = pageIndex === totalPages - 1;

        /* =================================================
         * ROW OFFSET
         * ================================================= */

        const rowOffset = renderPages
          .slice(0, pageIndex)
          .reduce((total, page) => total + page.length, 0);

        /* =================================================
         * BORDER
         * ================================================= */

        drawOuterBorder(doc);

        /* =================================================
         * HEADER
         * ================================================= */

        const headerBottom = drawHeader(doc, data);

        /* =================================================
         * DOCUMENT INFO
         * ================================================= */

        const documentInfoBottom = drawDocumentInfo(doc, headerBottom, data);

        /* =================================================
         * TABLE
         *
         * CSS:
         *
         * margin-top: 8px;
         * ================================================= */

        const tableStartY = documentInfoBottom + px(8);

        let y = drawTableHeader(doc, tableStartY);

        /* =================================================
         * ITEMS
         * ================================================= */

        pageItems.forEach((item, index) => {
          const isLastRow = index === pageItems.length - 1;

          y = drawTableRow(
            doc,
            y,
            item,
            rowOffset,
            index,
            isLastPage,
            isLastRow,
          );
        });

        /* =================================================
         * SUMMARY
         *
         * Hanya halaman terakhir.
         * ================================================= */

        if (isLastPage) {
          /*
           * Separator
           */

          y = drawSummarySeparator(doc, y);

          /*
           * Summary
           */

          y = drawSummary(doc, y, data.summary);

          /*
           * Signature
           */

          drawSignature(doc, y);
        }

        /* =================================================
         * PAGE NUMBER
         * ================================================= */

        drawPageNumber(doc, pageIndex, totalPages);
      });

      /* ===================================================
       * END
       * =================================================== */

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
}

export default invoiceBarangKeluarPdf;
