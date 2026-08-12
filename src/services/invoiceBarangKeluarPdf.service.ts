import PDFDocument from "pdfkit";
import { paginate } from "../helpers/paginate";

/* =========================================================
 * TYPES
 * ========================================================= */

export interface InvoiceBarangKeluarCompany {
  name: string;
  address: string;
  phone: string;
}

export interface InvoiceBarangKeluarMeta {
  kodeReferensi: string;
  tanggal: string;
  author?: string | null;
  jenisKeluar?: string | null;
}

export interface InvoiceBarangKeluarProduk {
  kode: string;
  nama: string;
}

export interface InvoiceBarangKeluarItem {
  produk: InvoiceBarangKeluarProduk;
  hargaModalSatuan: number;
  jumlahStok: number;
}

export interface InvoiceBarangKeluarSummary {
  totalItem: number;
  totalNilai: number;
  terbilang?: string | null;
  keterangan?: string | null;
}

export interface InvoiceBarangKeluarData {
  company: InvoiceBarangKeluarCompany;
  meta: InvoiceBarangKeluarMeta;
  items: InvoiceBarangKeluarItem[];
  summary: InvoiceBarangKeluarSummary;
}

/* =========================================================
 * PAGE
 *
 * 9.5 inch × 5.5 inch
 *
 * 1 inch = 72 point
 * ========================================================= */

const PAGE_WIDTH = 9.5 * 72;
const PAGE_HEIGHT = 5.5 * 72;

/* =========================================================
 * PX -> PT
 *
 * Browser CSS:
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
 * ========================================================= */

const INVOICE_PADDING = px(24);

const CONTENT_WIDTH = PAGE_WIDTH - INVOICE_PADDING * 2;

/* =========================================================
 * FONT
 * ========================================================= */

const FONT_REGULAR = "Helvetica";

const FONT_BOLD = "Helvetica-Bold";

const FONT_ITALIC = "Helvetica-Oblique";

/* =========================================================
 * FONT SIZE
 * ========================================================= */

const FS_BASE = px(12);

const FS_BRAND = px(28);

const FS_ADDRESS = px(10);

const FS_PHONE = px(10);

const FS_DOCUMENT_TITLE = px(18);

const FS_PAGE = px(10);

const FS_NOTES = px(12);

/* =========================================================
 * HEADER
 *
 * CSS:
 *
 * .left-header {
 *   width: 55%;
 * }
 *
 * .right-header {
 *   width: 40%;
 * }
 * ========================================================= */

const LEFT_HEADER_WIDTH = CONTENT_WIDTH * 0.55;

const RIGHT_HEADER_WIDTH = CONTENT_WIDTH * 0.4;

/* =========================================================
 * INFO
 *
 * CSS:
 *
 * grid-template-columns:
 * 120px 10px 1fr;
 * ========================================================= */

const INFO_LABEL_WIDTH = px(120);

const INFO_COLON_WIDTH = px(10);

const INFO_ROW_GAP = px(2.5);

const INFO_LINE_HEIGHT = FS_BASE * 1.35;

/* =========================================================
 * DOCUMENT INFO
 *
 * CSS:
 *
 * .document-info {
 *   display: flex;
 *   flex-direction: row;
 *   gap: 8rem;
 *   margin-top: 15px;
 * }
 * ========================================================= */

const DOCUMENT_INFO_GAP = px(128);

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
 *
 * Total = 100%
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
 * ========================================================= */

const TABLE_HEADER_HEIGHT = px(30);

const TABLE_ROW_HEIGHT = px(24);

const TABLE_CELL_PADDING_X = px(4);

/* =========================================================
 * SUMMARY
 * ========================================================= */

const SUMMARY_ROW_HEIGHT = px(22);

const GRAND_TOTAL_HEIGHT = px(28);

/* =========================================================
 * SIGNATURE
 * ========================================================= */

const SIGNATURE_MARGIN_TOP = px(10);

const SIGNATURE_BOX_WIDTH = px(200);

const SIGNATURE_SPACE_HEIGHT = px(65);

/* =========================================================
 * PAGINATION
 *
 * Sama seperti pola barang masuk sebelumnya.
 * ========================================================= */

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
    .lineWidth(0.75)
    .strokeColor("#000000")
    .rect(0.5, 0.5, PAGE_WIDTH - 1, PAGE_HEIGHT - 1)
    .stroke()
    .undash()
    .restore();
}

/* =========================================================
 * INFO ROW
 * ========================================================= */

function drawInfoRow(
  doc: PDFKit.PDFDocument,

  x: number,

  y: number,

  label: string,

  value: string | number | null | undefined,

  boldValue = false,
): void {
  /*
   * LABEL
   */

  doc.font(FONT_BOLD).fontSize(FS_BASE).fillColor("#000000");

  doc.text(label, x, y, {
    width: INFO_LABEL_WIDTH,

    lineBreak: false,
  });

  /*
   * COLON
   */

  doc.font(FONT_REGULAR).fontSize(FS_BASE);

  doc.text(
    ":",
    x + INFO_LABEL_WIDTH,

    y,
    {
      width: INFO_COLON_WIDTH,

      align: "center",

      lineBreak: false,
    },
  );

  /*
   * VALUE
   */

  doc.font(boldValue ? FONT_BOLD : FONT_REGULAR).fontSize(FS_BASE);

  doc.text(
    value === null || value === undefined ? "-" : String(value),

    x + INFO_LABEL_WIDTH + INFO_COLON_WIDTH,

    y,
    {
      width: CONTENT_WIDTH - INFO_LABEL_WIDTH - INFO_COLON_WIDTH,

      lineBreak: false,
    },
  );
}

/* =========================================================
 * HEADER
 * ========================================================= */

function drawHeader(
  doc: PDFKit.PDFDocument,
  data: InvoiceBarangKeluarData,
): number {
  const { company, meta } = data;

  const x0 = INVOICE_PADDING;

  const y0 = INVOICE_PADDING;

  /* =======================================================
   * COMPANY
   * ======================================================= */

  let companyY = y0;

  /*
   * BRAND
   */

  doc.font(FONT_BOLD).fontSize(FS_BRAND).fillColor("#000000");

  doc.text(company.name, x0, companyY, {
    width: LEFT_HEADER_WIDTH,

    lineBreak: false,
  });

  companyY += FS_BRAND;

  /*
   * ADDRESS
   *
   * margin-top: 5px
   */

  companyY += px(5);

  doc.font(FONT_REGULAR).fontSize(FS_ADDRESS);

  doc.text(company.address, x0, companyY, {
    width: LEFT_HEADER_WIDTH,

    lineBreak: false,
  });

  companyY += FS_ADDRESS * 1.35;

  /*
   * PHONE
   *
   * margin-top: 1px
   */

  companyY += px(1);

  doc.font(FONT_REGULAR).fontSize(FS_PHONE);

  doc.text(`Telp : ${company.phone}`, x0, companyY, {
    width: LEFT_HEADER_WIDTH,

    lineBreak: false,
  });

  companyY += FS_PHONE * 1.35;

  /* =======================================================
   * DOCUMENT TITLE
   * ======================================================= */

  const titleX = x0 + CONTENT_WIDTH - RIGHT_HEADER_WIDTH;

  const titleY = y0 + px(1);

  doc.font(FONT_BOLD).fontSize(FS_DOCUMENT_TITLE).fillColor("#000000");

  doc.text("Barang Keluar", titleX, titleY, {
    width: RIGHT_HEADER_WIDTH,

    align: "right",

    lineBreak: false,
  });

  /* =======================================================
   * HEADER BOTTOM
   * ======================================================= */

  return Math.max(companyY, titleY + FS_DOCUMENT_TITLE * 1.2);
}

/* =========================================================
 * DOCUMENT INFORMATION
 * ========================================================= */

function drawDocumentInfo(
  doc: PDFKit.PDFDocument,

  y: number,

  data: InvoiceBarangKeluarData,
): number {
  const { meta } = data;

  /*
   * CSS:
   *
   * margin-top: 15px;
   */

  const startY = y + px(15);

  const leftX = INVOICE_PADDING;

  /*
   * Posisi kolom kedua.
   *
   * Mengikuti:
   *
   * display: flex
   * gap: 8rem
   */

  const rightX = leftX + LEFT_HEADER_WIDTH + DOCUMENT_INFO_GAP;

  /* =======================================================
   * LEFT COLUMN
   * ======================================================= */

  let leftY = startY;

  drawInfoRow(doc, leftX, leftY, "Kode Referensi", meta.kodeReferensi, true);

  leftY += INFO_LINE_HEIGHT + INFO_ROW_GAP;

  drawInfoRow(doc, leftX, leftY, "Tanggal", meta.tanggal);

  leftY += INFO_LINE_HEIGHT;

  /* =======================================================
   * RIGHT COLUMN
   * ======================================================= */

  let rightY = startY;

  drawInfoRow(doc, rightX, rightY, "Dibuat Oleh", meta.author || "-");

  rightY += INFO_LINE_HEIGHT + INFO_ROW_GAP;

  drawInfoRow(doc, rightX, rightY, "Jenis Keluar", meta.jenisKeluar || "-");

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
 * ========================================================= */

function drawTableHeader(doc: PDFKit.PDFDocument, y: number): number {
  doc.font(FONT_BOLD).fontSize(FS_BASE).fillColor("#000000");

  TABLE_COLUMNS.forEach((column, index) => {
    const x = getTableColumnX(index);

    const width = getTableColumnWidth(index);

    doc.text(
      column.label,

      x + TABLE_CELL_PADDING_X,

      y + px(6),

      {
        width: width - TABLE_CELL_PADDING_X * 2,

        align: column.align,

        lineBreak: false,
      },
    );
  });

  /*
   * border-bottom:
   * 1.5px solid #000;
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
 * ITEM TOTAL NILAI
 * ========================================================= */

function calculateItemTotal(item: InvoiceBarangKeluarItem): number {
  return Number(item.hargaModalSatuan) * Number(item.jumlahStok);
}

/* =========================================================
 * TABLE ROW
 * ========================================================= */

function drawTableRow(
  doc: PDFKit.PDFDocument,

  y: number,

  item: InvoiceBarangKeluarItem,

  rowOffset: number,

  index: number,

  isLastRow: boolean,
): number {
  const itemTotal = calculateItemTotal(item);

  const values = [
    String(rowOffset + index + 1),

    item.produk.kode,

    item.produk.nama,

    formatRupiah(item.hargaModalSatuan),

    formatAngka(item.jumlahStok),

    formatRupiah(itemTotal),
  ];

  doc.font(FONT_REGULAR).fontSize(FS_BASE).fillColor("#000000");

  values.forEach((value, index) => {
    const column = TABLE_COLUMNS[index];

    const x = getTableColumnX(index);

    const width = getTableColumnWidth(index);

    doc.text(
      value,

      x + TABLE_CELL_PADDING_X,

      y + px(5),

      {
        width: width - TABLE_CELL_PADDING_X * 2,

        align: column.align,

        lineBreak: false,
      },
    );
  });

  /*
   * tbody item:
   *
   * border-bottom:
   * 1px dashed #999;
   */

  const lineY = y + TABLE_ROW_HEIGHT;

  /*
   * Jangan gambar dashed border pada
   * item terakhir halaman terakhir.
   *
   * Karena setelah ini akan dibuat
   * summary separator berupa garis solid.
   */
  if (!isLastRow) {
    doc
      .save()
      .dash(2, {
        space: 1.5,
      })
      .lineWidth(0.75)
      .strokeColor("#999999")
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
 * ========================================================= */

function drawSummarySeparator(doc: PDFKit.PDFDocument, y: number): number {
  const lineY = y + px(4);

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
   * Layout HTML:
   *
   * colspan="4"
   * summary-label
   * summary-value
   *
   * Jadi area kiri menggunakan 4 kolom.
   */

  const leftWidth = TABLE_COLUMNS.slice(0, 4).reduce(
    (total, column) => total + (column.percentage / 100) * CONTENT_WIDTH,

    0,
  );

  const rightLabelWidth = getTableColumnWidth(4);

  const rightValueWidth = getTableColumnWidth(5);

  const leftX = INVOICE_PADDING;

  const labelX = INVOICE_PADDING + leftWidth;

  const valueX = labelX + rightLabelWidth;

  /* =======================================================
   * TOTAL ITEM
   * ======================================================= */

  doc.font(FONT_BOLD).fontSize(FS_BASE).fillColor("#000000");

  doc.text("Keterangan :", leftX, y + px(3), {
    width: px(75),

    lineBreak: false,
  });

  doc.font(FONT_REGULAR).fontSize(FS_BASE);

  doc.text(summary.keterangan || "-", leftX + px(75), y + px(3), {
    width: leftWidth - px(75),

    lineBreak: false,
  });

  doc.font(FONT_BOLD).fontSize(FS_BASE);

  doc.text("Total Item", labelX, y + px(3), {
    width: rightLabelWidth - px(10),

    align: "right",

    lineBreak: false,
  });

  doc.text(
    formatAngka(summary.totalItem),

    valueX,

    y + px(3),

    {
      width: rightValueWidth - TABLE_CELL_PADDING_X,

      align: "right",

      lineBreak: false,
    },
  );

  /* =======================================================
   * TOTAL NILAI
   * ======================================================= */

  const secondRowY = y + SUMMARY_ROW_HEIGHT;

  if (summary.terbilang) {
    doc.font(FONT_ITALIC).fontSize(FS_NOTES);

    doc.text(
      `Terbilang : ${summary.terbilang}`,

      leftX,

      secondRowY + px(3),

      {
        width: leftWidth,

        lineBreak: false,
      },
    );
  }

  doc.font(FONT_BOLD).fontSize(FS_BASE);

  doc.text(
    "Total Nilai",

    labelX,

    secondRowY + px(3),

    {
      width: rightLabelWidth - px(10),

      align: "right",

      lineBreak: false,
    },
  );

  doc.text(
    formatRupiah(summary.totalNilai),

    valueX,

    secondRowY + px(3),

    {
      width: rightValueWidth - TABLE_CELL_PADDING_X,

      align: "right",

      lineBreak: false,
    },
  );

  /* =======================================================
   * GRAND TOTAL
   *
   * HTML:
   *
   * colspan="3"
   * colspan="2"
   * value
   * ======================================================= */

  const grandY = secondRowY + GRAND_TOTAL_HEIGHT;

  /*
   * Grand total label:
   *
   * 3 kolom + 2 kolom
   *
   * = 5 kolom
   */

  const grandLabelX =
    INVOICE_PADDING +
    TABLE_COLUMNS.slice(0, 5).reduce(
      (total, column) => total + (column.percentage / 100) * CONTENT_WIDTH,

      0,
    );

  doc.font(FONT_BOLD).fontSize(px(14));

  doc.text(
    "GRAND TOTAL",

    grandLabelX - px(110),

    grandY + px(6),

    {
      width: px(110),

      align: "right",

      lineBreak: false,
    },
  );

  const grandValueX = INVOICE_PADDING + CONTENT_WIDTH - getTableColumnWidth(5);

  doc.text(
    formatRupiah(summary.totalNilai),

    grandValueX,

    grandY + px(6),

    {
      width: getTableColumnWidth(5) - TABLE_CELL_PADDING_X,

      align: "right",

      lineBreak: false,
    },
  );

  return grandY + GRAND_TOTAL_HEIGHT;
}

/* =========================================================
 * SIGNATURE
 * ========================================================= */

function drawSignature(
  doc: PDFKit.PDFDocument,

  y: number,
): number {
  /*
   * CSS:
   *
   * .signature {
   *   width: 100%;
   *   display: flex;
   *   justify-content: space-between;
   *   margin-top: 20px;
   * }
   */

  const signatureY = y + SIGNATURE_MARGIN_TOP;

  const leftX = INVOICE_PADDING;

  const rightX = INVOICE_PADDING + CONTENT_WIDTH - SIGNATURE_BOX_WIDTH;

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
    doc.font(FONT_REGULAR).fontSize(FS_BASE).fillColor("#000000");

    doc.text(
      label,

      x,

      signatureY,

      {
        width: SIGNATURE_BOX_WIDTH,

        align: "center",

        lineBreak: false,
      },
    );

    const lineY = signatureY + px(14) + SIGNATURE_SPACE_HEIGHT;

    doc
      .save()
      .lineWidth(0.75)
      .strokeColor("#000000")
      .moveTo(x, lineY)
      .lineTo(x + SIGNATURE_BOX_WIDTH, lineY)
      .stroke()
      .restore();
  });

  return signatureY + px(14) + SIGNATURE_SPACE_HEIGHT;
}

/* =========================================================
 * PAGE NUMBER
 * ========================================================= */

function drawPageNumber(
  doc: PDFKit.PDFDocument,

  pageIndex: number,

  totalPages: number,
): void {
  const width = px(80);

  doc.font(FONT_REGULAR).fontSize(FS_PAGE).fillColor("#000000");

  doc.text(
    `Halaman ${pageIndex + 1}/${totalPages}`,

    PAGE_WIDTH - INVOICE_PADDING - width,

    px(10),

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

/**
 * Generate PDF Invoice Barang Keluar.
 *
 * Layout mengikuti:
 *
 * invoice-barang-keluar.ejs
 * +
 * invoice-barang-keluar.css
 *
 * Ukuran:
 * 9.5 × 5.5 inch
 */
export function invoiceBarangKeluarPdf(
  data: InvoiceBarangKeluarData,
): Promise<Buffer> {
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

      /* ===================================================
       * PAGINATION
       *
       * 12 item per page.
       * Halaman terakhir maksimal 6 item
       * sebelum summary.
       * =================================================== */

      const pages = paginate(data.items, 12, 5);

      const totalPages = pages.length;

      /* ===================================================
       * RENDER PAGE
       * =================================================== */

      pages.forEach((pageItems, pageIndex) => {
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

        const rowOffset = pages.slice(0, pageIndex).reduce(
          (total, page) => total + page.length,

          0,
        );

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
            isLastPage && isLastRow,
          );
        });

        /* =================================================
         * LAST PAGE SUMMARY
         * ================================================= */

        if (isLastPage) {
          y = drawSummarySeparator(doc, y);

          y = drawSummary(doc, y, data.summary);

          /* ===============================================
           * SIGNATURE
           * =============================================== */

          drawSignature(doc, y);
        }

        /* =================================================
         * PAGE NUMBER
         * ================================================= */

        drawPageNumber(doc, pageIndex, totalPages);
      });

      /* ===================================================
       * END PDF
       * =================================================== */

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
}

export default invoiceBarangKeluarPdf;
