import PDFDocument from "pdfkit";
import { TempoScheduleItem } from "../models/invoice.model";
import { paginateKredit } from "../helpers/paginate";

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

export type InvoiceKreditStatus = "LUNAS" | "BELUM_LUNAS" | string;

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
 *
 * @page {
 *   size: 9.5in 5.5in;
 * }
 *
 * 1 inch = 72pt
 * ========================================================= */

const PAGE_WIDTH = 9.5 * 72;
const PAGE_HEIGHT = 5.5 * 72;

/* =========================================================
 * CSS PX -> PDF POINT
 *
 * Browser:
 * 96 px = 1 inch
 *
 * PDF:
 * 72 pt = 1 inch
 *
 * therefore:
 *
 * 1 px = 72 / 96 = 0.75 pt
 * ========================================================= */

const PX_TO_PT = 0.75;

function px(value: number): number {
  return value * PX_TO_PT;
}

/* =========================================================
 * INVOICE CSS VALUES
 * ========================================================= */

const INVOICE_PADDING = px(24);

/* =========================================================
 * CONTENT
 * ========================================================= */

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
 * mengikuti CSS:
 *
 * * {
 *   font-size: 12px;
 * }
 *
 * .brand {
 *   font-size: 28px;
 * }
 *
 * .address {
 *   font-size: 10px;
 * }
 *
 * .tipe-invoice {
 *   font-size: 18px;
 * }
 * ========================================================= */

const FS_BASE = px(12);
const FS_BRAND = px(28);
const FS_ADDRESS = px(10);
const FS_PHONE = px(10);
const FS_DOCUMENT_TITLE = px(18);
const FS_PAGE = px(10);
const FS_NOTES = px(11);

/* =========================================================
 * HEADER
 *
 * .left-header {
 *   width: 80%;
 * }
 *
 * .right-header {
 *   width: 20%;
 * }
 * ========================================================= */

const LEFT_HEADER_WIDTH = CONTENT_WIDTH * 0.8;

const RIGHT_HEADER_WIDTH = CONTENT_WIDTH * 0.2;

/* =========================================================
 * INFO ROW
 *
 * grid-template-columns:
 *
 * 120px 10px 1fr
 * ========================================================= */

const INFO_LABEL_WIDTH = px(120);

const INFO_COLON_WIDTH = px(10);

const INFO_ROW_GAP = px(2.5);

const INFO_LINE_HEIGHT = FS_BASE * 1.4;

/* =========================================================
 * CREDIT INFO
 *
 * width: 80%
 * grid-template-columns: 1fr 1fr
 * ========================================================= */

const CREDIT_INFO_WIDTH = CONTENT_WIDTH * 0.8;

const CREDIT_COLUMN_WIDTH = CREDIT_INFO_WIDTH / 2;

/* =========================================================
 * TABLE
 *
 * CSS:
 *
 * No              6%
 * Cicilan         12%
 * Jatuh Tempo     22%
 * Nominal         22%
 * Status          18%
 * Tgl. Lunas      20%
 *
 * Total = 100%
 * ========================================================= */

interface TableColumn {
  key: "no" | "cicilan" | "jatuhTempo" | "nominal" | "status" | "tanggalLunas";

  label: string;

  pct: number;

  align: "left" | "center" | "right";
}

const TABLE_COLUMNS: TableColumn[] = [
  {
    key: "no",
    label: "No",
    pct: 6,
    align: "center",
  },

  {
    key: "cicilan",
    label: "Cicilan",
    pct: 12,
    align: "center",
  },

  {
    key: "jatuhTempo",
    label: "Jatuh Tempo",
    pct: 22,
    align: "left",
  },

  {
    key: "nominal",
    label: "Nominal",
    pct: 22,
    align: "right",
  },

  {
    key: "status",
    label: "Status",
    pct: 18,
    align: "center",
  },

  {
    key: "tanggalLunas",
    label: "Tgl. Lunas",
    pct: 20,
    align: "center",
  },
];

/* =========================================================
 * TABLE HEIGHT
 *
 * CSS:
 *
 * th {
 *   padding: 6px 4px;
 * }
 *
 * td {
 *   padding: 5px 4px;
 * }
 *
 * Kita menggunakan fixed height agar PDF pagination
 * konsisten.
 * ========================================================= */

const TABLE_HEADER_HEIGHT = px(30);

const TABLE_ROW_HEIGHT = px(24);

const TABLE_CELL_PADDING_X = px(4);

/* =========================================================
 * NOTES
 * ========================================================= */

const NOTES_MARGIN_TOP = px(14);

const NOTES_TITLE_MARGIN_BOTTOM = px(6);

const NOTES_LINE_HEIGHT = px(15.4);

/* =========================================================
 * SIGNATURE
 * ========================================================= */

const SIGNATURE_MARGIN_TOP = px(20);

const SIGNATURE_BOX_WIDTH = px(200);

const SIGNATURE_SPACE_HEIGHT = px(65);

const SIGNATURE_LABEL_HEIGHT = px(14);

/* =========================================================
 * PAGE
 * ========================================================= */

const PAGE_NUMBER_TOP = px(10);

const PAGE_NUMBER_WIDTH = px(80);

/* =========================================================
 * HELPER
 * ========================================================= */

function formatRupiah(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return "-";
  }

  return Number(value).toLocaleString("id-ID");
}

/* =========================================================
 * PAGINATION
 *
 * Sama dengan:
 *
 * paginate(items, 12, 6)
 *
 * dari template EJS Anda.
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

  const pages: T[][] = [];

  for (let i = 0; i < items.length; i += maxRows) {
    pages.push(items.slice(i, i + maxRows));
  }

  const last = pages[pages.length - 1];

  if (last.length > lastPageMaxRows) {
    pages[pages.length - 1] = last.slice(0, lastPageMaxRows);

    pages.push(last.slice(lastPageMaxRows));
  }

  return pages;
}

function paginateInstallments(
  items: TempoScheduleItem[],
): TempoScheduleItem[][] {
  return paginate(items, 12, 6);
}

/* =========================================================
 * OUTER BORDER
 *
 * CSS:
 *
 * .invoice {
 *   border: 1px dashed #000;
 * }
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
 *
 * HTML:
 *
 * <div class="info-row">
 *
 *   <p class="label">
 *     ...
 *   </p>
 *
 *   <p class="colon">:</p>
 *
 *   <p class="value">
 *     ...
 *   </p>
 *
 * </div>
 * ========================================================= */

function drawInfoRow(
  doc: PDFKit.PDFDocument,

  x: number,

  y: number,

  label: string,

  value: string | number | null | undefined,
): void {
  doc.font(FONT_BOLD).fontSize(FS_BASE).fillColor("#000000");

  doc.text(label, x, y, {
    width: INFO_LABEL_WIDTH,
    lineBreak: false,
  });

  doc.font(FONT_REGULAR).fontSize(FS_BASE);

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
      width: CREDIT_COLUMN_WIDTH - INFO_LABEL_WIDTH - INFO_COLON_WIDTH,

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

  const y0 = INVOICE_PADDING;

  /* =======================================================
   * LEFT HEADER
   * ======================================================= */

  let cursorY = y0;

  /* BRAND */

  doc.font(FONT_BOLD).fontSize(FS_BRAND).fillColor("#000000");

  doc.text(company.name, x0, cursorY, {
    width: LEFT_HEADER_WIDTH,
    lineBreak: false,
  });

  cursorY += FS_BRAND * 1.2;

  /* ADDRESS */

  doc.font(FONT_REGULAR).fontSize(FS_ADDRESS);

  doc.text(company.address, x0, cursorY, {
    width: LEFT_HEADER_WIDTH,

    lineBreak: false,
  });

  cursorY = doc.y + px(1);

  /* PHONE */

  doc.text(`Telp : ${company.phone}`, x0, cursorY, {
    width: LEFT_HEADER_WIDTH,

    lineBreak: false,
  });

  /*
   * .invoice-info {
   *   margin-top: 15px;
   * }
   */

  cursorY = doc.y + px(15);

  /* =======================================================
   * HEADER INFO GRID
   *
   * grid-template-columns:
   * 1fr 1fr
   * ======================================================= */

  const leftInfoX = x0;

  const rightInfoX = x0 + LEFT_HEADER_WIDTH / 2;

  /* LEFT COLUMN */

  drawInfoRow(doc, leftInfoX, cursorY, "No. Transaksi", meta.noTransaksi);

  cursorY += INFO_LINE_HEIGHT + INFO_ROW_GAP;

  drawInfoRow(doc, leftInfoX, cursorY, "Tgl. Transaksi", meta.tglPenjualan);

  cursorY += INFO_LINE_HEIGHT + INFO_ROW_GAP;

  drawInfoRow(doc, leftInfoX, cursorY, "Kasir", kasir.nama);

  /* =======================================================
   * RIGHT COLUMN
   * ======================================================= */

  let rightCursorY = doc.y - 25 - INFO_LINE_HEIGHT - INFO_ROW_GAP;

  drawInfoRow(doc, rightInfoX, rightCursorY, "Pelanggan", customer.nama);

  rightCursorY += INFO_LINE_HEIGHT + INFO_ROW_GAP;

  drawInfoRow(doc, rightInfoX, rightCursorY, "Tlp.", customer.noWa || "-");

  /* =======================================================
   * RIGHT HEADER TITLE
   * ======================================================= */

  const titleX = INVOICE_PADDING + CONTENT_WIDTH - RIGHT_HEADER_WIDTH;

  let titleY = y0;

  doc.font(FONT_BOLD).fontSize(FS_DOCUMENT_TITLE).fillColor("#000000");

  doc.text("Kredit", titleX, titleY, {
    width: RIGHT_HEADER_WIDTH,

    lineBreak: false,
  });

  /*
   * Header total height.
   *
   * Karena setelah header ada:
   *
   * <hr>
   *
   * maka gunakan posisi terendah dari
   * dua bagian header.
   */

  const leftHeaderBottom = cursorY + INFO_LINE_HEIGHT;

  const rightHeaderBottom = titleY + FS_DOCUMENT_TITLE * 1.2;

  return Math.max(leftHeaderBottom, rightHeaderBottom);
}

/* =========================================================
 * DIVIDER
 *
 * HTML:
 *
 * <hr class="section-divider">
 *
 * CSS:
 *
 * margin-top: 4px;
 * margin-bottom: 8px;
 * border-top: 1px solid #000;
 * ========================================================= */

function drawSectionDivider(doc: PDFKit.PDFDocument, y: number): number {
  const lineY = y + px(4);

  doc
    .save()
    .lineWidth(0.75)
    .strokeColor("#000000")
    .moveTo(INVOICE_PADDING, lineY)
    .lineTo(INVOICE_PADDING + CONTENT_WIDTH, lineY)
    .stroke()
    .restore();

  return lineY + px(8);
}

/* =========================================================
 * CREDIT INFORMATION
 * ========================================================= */

function drawCreditInfo(
  doc: PDFKit.PDFDocument,
  y: number,
  data: InvoiceKreditData,
): number {
  const { meta } = data;

  /*
   * .credit-info {
   *   width: 80%;
   *   display: grid;
   *   grid-template-columns: 1fr 1fr;
   *   margin-top: 4px;
   * }
   */

  const x0 = INVOICE_PADDING;

  const leftX = x0;

  const rightX = x0 + CREDIT_COLUMN_WIDTH;

  let leftY = y + px(4);

  let rightY = y + px(4);

  /* =======================================================
   * LEFT
   * ======================================================= */

  drawInfoRow(
    doc,
    leftX,
    leftY,
    "Total Tagihan",
    formatRupiah(meta.totalTagihan),
  );

  leftY += INFO_LINE_HEIGHT + INFO_ROW_GAP;

  drawInfoRow(doc, leftX, leftY, "Uang Muka", formatRupiah(meta.uangMuka));

  leftY += INFO_LINE_HEIGHT + INFO_ROW_GAP;

  drawInfoRow(
    doc,
    leftX,
    leftY,
    "Sisa Tagihan",
    formatRupiah(meta.sisaTagihan),
  );

  leftY += INFO_LINE_HEIGHT;

  /* =======================================================
   * RIGHT
   * ======================================================= */

  drawInfoRow(
    doc,
    rightX,
    rightY,
    "Periode",
    `${meta.periodeWeeks} Minggu / ${meta.periodeDays} Hari`,
  );

  rightY += INFO_LINE_HEIGHT + INFO_ROW_GAP;

  drawInfoRow(
    doc,
    rightX,
    rightY,
    "Jumlah Cicilan",
    `${meta.jumlahCicilan} Kali`,
  );

  rightY += INFO_LINE_HEIGHT + INFO_ROW_GAP;

  drawInfoRow(
    doc,
    rightX,
    rightY,
    "Tenor",
    `${meta.tenorWeeks} Minggu / ${meta.tenorDays} Hari`,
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
  doc.font(FONT_BOLD).fontSize(FS_BASE).fillColor("#000000");

  TABLE_COLUMNS.forEach((column, index) => {
    const x = getTableColumnX(index);

    const width = getTableColumnWidth(index);

    doc.text(column.label, x + TABLE_CELL_PADDING_X, y + px(6), {
      width: width - TABLE_CELL_PADDING_X * 2,

      align: column.align,

      lineBreak: false,
    });
  });

  /*
   * CSS:
   *
   * thead tr {
   *   border-bottom: 1.5px solid #000;
   * }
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
 * TABLE ROW
 * ========================================================= */

function drawTableRow(
  doc: PDFKit.PDFDocument,
  y: number,
  item: TempoScheduleItem,
  rowOffset: number,
  index: number,
  isLastRow: boolean = false, // <-- baru
): number {
  const values = [
    String(rowOffset + index + 1),
    `Ke-${item.cicilanKe}`,
    item.jatuhTempo,
    formatRupiah(item.nominal),
    item.status === "LUNAS" ? "Lunas" : "Belum Lunas",
    item.tanggalLunas ?? "-",
  ];

  doc.font(FONT_REGULAR).fontSize(FS_BASE).fillColor("#000000");

  values.forEach((value, index) => {
    const column = TABLE_COLUMNS[index];
    const x = getTableColumnX(index);
    const width = getTableColumnWidth(index);

    doc.text(value, x + TABLE_CELL_PADDING_X, y + px(5), {
      width: width - TABLE_CELL_PADDING_X * 2,
      align: column.align,
      lineBreak: false,
    });
  });

  const lineY = y + TABLE_ROW_HEIGHT;

  if (isLastRow) {
    /*
     * Baris terakhir: border solid (bukan dashed),
     * meniru penutup tabel seperti border-bottom thead.
     */
    doc
      .save()
      .lineWidth(1.125) // 1.5px solid, senada dengan garis thead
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

function drawNotes(doc: PDFKit.PDFDocument, y: number): number {
  /*
   * CSS:
   *
   * .notes {
   *   margin-top: 14px;
   * }
   */

  let cursorY = y + NOTES_MARGIN_TOP;

  doc.font(FONT_BOLD).fontSize(FS_BASE).fillColor("#000000");

  doc.text("Catatan", INVOICE_PADDING, cursorY, {
    lineBreak: false,
  });

  cursorY += FS_BASE + NOTES_TITLE_MARGIN_BOTTOM;

  /* NOTE 1 */

  doc.font(FONT_REGULAR).fontSize(FS_NOTES);

  doc.text("1.", INVOICE_PADDING, cursorY, {
    width: px(18),
    lineBreak: false,
  });

  doc.text(
    "Simpan dokumen ini sebagai jadwal pembayaran cicilan.",
    INVOICE_PADDING + px(18),
    cursorY,
    {
      width: CREDIT_INFO_WIDTH - px(18),

      lineBreak: false,
    },
  );

  cursorY += NOTES_LINE_HEIGHT;

  /* NOTE 2 */

  doc.text("2.", INVOICE_PADDING, cursorY, {
    width: px(18),
    lineBreak: false,
  });

  doc.text(
    "Pembayaran cicilan dapat dilakukan sebelum atau pada tanggal jatuh tempo.",
    INVOICE_PADDING + px(18),
    cursorY,
    {
      width: CREDIT_INFO_WIDTH - px(18),

      lineBreak: false,
    },
  );

  return cursorY + FS_NOTES;
}

/* =========================================================
 * SIGNATURE
 * ========================================================= */

function drawSignature(doc: PDFKit.PDFDocument, y: number): number {
  const box1X = INVOICE_PADDING;

  const box2X = INVOICE_PADDING + CONTENT_WIDTH - SIGNATURE_BOX_WIDTH;

  /*
   * CSS:
   *
   * .signature {
   *   display: flex;
   *   justify-content: space-between;
   *   margin-top: 20px;
   * }
   */

  const signatureY = y + SIGNATURE_MARGIN_TOP;

  const boxes = [
    {
      x: box1X,
      label: "Diketahui oleh",
    },

    {
      x: box2X,
      label: "Diterima oleh",
    },
  ];

  boxes.forEach(({ x, label }) => {
    doc.font(FONT_REGULAR).fontSize(FS_BASE).fillColor("#000000");

    doc.text(label, x, signatureY, {
      width: SIGNATURE_BOX_WIDTH,

      align: "center",

      lineBreak: false,
    });

    /*
     * .sign-space {
     *   height: 65px;
     * }
     */

    const lineY = signatureY + SIGNATURE_LABEL_HEIGHT + SIGNATURE_SPACE_HEIGHT;

    /*
     * .line {
     *   border-top: 1px solid #000;
     * }
     */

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

    PAGE_WIDTH - INVOICE_PADDING - PAGE_NUMBER_WIDTH,

    PAGE_NUMBER_TOP,

    {
      width: PAGE_NUMBER_WIDTH,

      align: "right",

      lineBreak: false,
    },
  );
}

/* =========================================================
 * MAIN SERVICE
 * ========================================================= */

/**
 * Generate invoice kredit PDF.
 *
 * Layout dibuat mengikuti:
 *
 * invoice-kredit.ejs
 * +
 * invoice-kredit.css
 *
 * Ukuran:
 * 9.5 × 5.5 inch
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

      /*
       * PAGINATION
       *
       * Sama dengan EJS:
       *
       * paginate(
       *   invoice.installments,
       *   12,
       *   6
       * )
       */

      const pages = paginateKredit<TempoScheduleItem>(data.installments, 10);

      const totalPages = pages.length;

      pages.forEach((pageItems, pageIndex) => {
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
         * OFFSET NOMOR CICILAN
         */

        const rowOffset = pages
          .slice(0, pageIndex)
          .reduce((total, page) => total + page.length, 0);

        /*
         * BORDER
         */

        drawOuterBorder(doc);

        /*
         * HEADER
         */

        const headerBottom = drawHeader(doc, data);

        /*
         * DIVIDER
         */

        const creditInfoStart = drawSectionDivider(doc, headerBottom);

        /*
         * CREDIT INFO
         */

        const creditInfoBottom = drawCreditInfo(doc, creditInfoStart, data);

        /*
         * TABLE
         */

        const tableStartY = creditInfoBottom + px(8);

        let y = drawTableHeader(doc, tableStartY);

        /*
         * INSTALLMENTS
         */

        pageItems.forEach((item, index) => {
          const isVeryLastRow = isLastPage && index === pageItems.length - 1;
          y = drawTableRow(doc, y, item, rowOffset, index, isVeryLastRow);
        });

        /*
         * LAST PAGE
         *
         * Notes + signature
         */

        if (isLastPage) {
          const notesBottom = drawNotes(doc, y);

          drawSignature(doc, notesBottom);
        }

        /*
         * PAGE NUMBER
         */

        drawPageNumber(doc, pageIndex, totalPages);
      });

      /*
       * SELESAI
       */

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
}

export default invoiceKreditPdf;
