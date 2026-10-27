import PDFDocument from "pdfkit";

import { paginate } from "../helpers/paginate";

import { PAYMENT_METHOD_TYPE } from "../types/constant.types";

import { formatAngka } from "../helpers/currency";

type JenisTransaksi = "TEMPO" | "BOOKING" | "COMPLETED";

interface InvoiceCompany {
  name: string;
  address: string;
  phone: string;
}

interface InvoicePayment {
  method: PAYMENT_METHOD_TYPE;
  lunas?: boolean;
  dibayar?: number;
}

interface InvoiceMeta {
  noTransaksi: string;
  tglPenjualan: string;
  tglJatuhTempo?: string;
  jenisTransaksi: JenisTransaksi;
}

interface InvoiceCustomer {
  nama: string;
  noWa?: string;
}

interface InvoiceKasir {
  nama: string;
}

interface InvoiceItem {
  namaBarang: string;
  qty: number;
  harga: number;
  diskon: number;
  jumlah: number;
}

interface InvoiceSummary {
  totalQty: number;
  grandTotal: number;
  terbilangText: string;
  kembalian?: number | null;
  sisaTagihan?: number | null;
  ongkir?: number;
}

type DiskonType = "PERSEN" | "RUPIAH";

interface InvoiceData {
  diskonType: DiskonType;
  company: InvoiceCompany;
  payment: InvoicePayment;
  meta: InvoiceMeta;
  customer: InvoiceCustomer;
  kasir: InvoiceKasir;
  items: InvoiceItem[];
  summary: InvoiceSummary;
}

interface TableColumn {
  key: keyof InvoiceItem | "no";
  label: string;
  pct: number;
  align: "left" | "center" | "right";
}

const PX_TO_PT = 0.75;

const px = (value: number): number => value * PX_TO_PT;

const PAGE_WIDTH = 9.5 * 72;
const PAGE_HEIGHT = 6 * 72;

const PADDING_X = px(28.8);
const PADDING_TOP = px(48);

const CONTENT_WIDTH = PAGE_WIDTH - PADDING_X * 2;

const FONT_REGULAR = "Helvetica";
const FONT_BOLD = "Helvetica-Bold";
const FONT_ITALIC = "Helvetica-Oblique";

const BLACK = "#000000";

const FS_BASE = px(15);
const FS_INFO = px(14);
const FS_RIGHT = px(13);
const FS_BRAND = px(22);
const FS_KET = px(13);
const FS_ADDRESS = px(11);
const FS_INVOICE = px(16);
const FS_CUSTOMER = px(13);
const FS_TABLE_HEADER = px(14);
const FS_TABLE = px(14);
const FS_PRODUCT_NAME = px(14);
const FS_SUMMARY = px(15);
const FS_GRAND_TOTAL = px(17);

const FS_TERBILANG = px(13);
const SUMMARY_GAP = px(8);
const FS_NOTE = px(11);
const FS_PAGE = px(11);

const LEFT_HEADER_WIDTH = CONTENT_WIDTH * 0.6;
const RIGHT_HEADER_WIDTH = CONTENT_WIDTH * 0.4;

const INFO_LABEL_WIDTH = px(110);
const INFO_COLON_WIDTH = px(10);

const KASIR_LABEL_WIDTH = px(50);

const INFO_LINE_HEIGHT = px(14 * 1.35);
const INFO_GAP = px(1);

const TABLE_COLUMNS: TableColumn[] = [
  {
    key: "no",
    label: "No",
    pct: 6,
    align: "center",
  },
  {
    key: "namaBarang",
    label: "Nama Barang",
    pct: 40,
    align: "left",
  },
  {
    key: "qty",
    label: "Qty",
    pct: 10,
    align: "center",
  },
  {
    key: "harga",
    label: "Harga",
    pct: 14,
    align: "right",
  },
  {
    key: "diskon",
    label: "Diskon",
    pct: 14,
    align: "right",
  },
  {
    key: "jumlah",
    label: "Jumlah",
    pct: 16,
    align: "right",
  },
];

const TABLE_HEADER_HEIGHT = px(26);
const TABLE_ROW_HEIGHT = px(22);
const CELL_PAD_X = px(3);

const SUMMARY_ROW_HEIGHT = px(22);

const SIGNATURE_MARGIN_TOP = px(16);
const SIGNATURE_WIDTH = px(180);
const SIGNATURE_SPACE = px(58);

const PAGE_NUMBER_RIGHT = px(40);
const PAGE_NUMBER_TOP = px(20);

function paymentLabelOf(method: PAYMENT_METHOD_TYPE): string {
  const labels: Record<PAYMENT_METHOD_TYPE, string> = {
    CASH: "Tunai",
    QRIS: "QRIS",
    TRANSFER: "Transfer",
    TEMPO: "Tempo",
  };

  return labels[method] || method;
}

function jenisTransaksiLabelOf(jenis: JenisTransaksi): string {
  const labels: Record<JenisTransaksi, string> = {
    TEMPO: "Tempo",
    BOOKING: "Booking",
    COMPLETED: "Selesai",
  };

  return labels[jenis] || jenis;
}

function drawInfoRow(
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  label: string,
  value: string,
  labelWidth: number,
  containerWidth: number,
  fontSize = FS_INFO,
): number {
  doc.font(FONT_BOLD).fontSize(fontSize).fillColor(BLACK);

  doc.text(label, x, y, {
    width: labelWidth,
    lineBreak: false,
  });

  doc.font(FONT_REGULAR).fontSize(fontSize);

  doc.text(":", x + labelWidth, y, {
    width: INFO_COLON_WIDTH,
    align: "center",
    lineBreak: false,
  });

  doc.text(value, x + labelWidth + INFO_COLON_WIDTH, y, {
    width: containerWidth - labelWidth - INFO_COLON_WIDTH,
    lineBreak: false,
  });

  return y + INFO_LINE_HEIGHT + INFO_GAP;
}

function drawBrand(
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  companyName: string,
): number {
  const gap = px(8);

  doc.font(FONT_BOLD).fontSize(FS_BRAND).fillColor(BLACK);

  const companyWidth = doc.widthOfString(companyName);
  const textHeight = doc.currentLineHeight();

  doc.text(companyName, x, y, {
    lineBreak: false,
  });

  const dividerX = x + companyWidth + gap;
  const dividerHeight = px(18);
  const dividerWidth = px(1.5);
  const dividerY = y + (textHeight - dividerHeight) / 2;

  doc
    .save()
    .lineWidth(dividerWidth)
    .strokeColor(BLACK)
    .moveTo(dividerX, dividerY)
    .lineTo(dividerX, dividerY + dividerHeight)
    .stroke()
    .restore();

  doc
    .font(FONT_BOLD)
    .fontSize(FS_BRAND)
    .fillColor(BLACK)
    .text("JAVAFON", dividerX + gap, y, {
      lineBreak: false,
    });

  return textHeight;
}

function drawHeader(doc: PDFKit.PDFDocument, data: InvoiceData): number {
  const xLeft = PADDING_X;
  const xRight = PADDING_X + LEFT_HEADER_WIDTH;

  const yStart = PADDING_TOP - px(20);

  const paymentLabel = paymentLabelOf(data.payment.method);

  const jenisTransaksiLabel = jenisTransaksiLabelOf(data.meta.jenisTransaksi);

  let leftY = yStart;

  leftY += drawBrand(doc, xLeft, leftY, data.company.name);

  leftY += px(8);

  doc.font(FONT_REGULAR).fontSize(FS_KET).fillColor(BLACK);

  doc.text("Aukei distributor JAVAFON Tulang Bawang", xLeft, leftY, {
    width: LEFT_HEADER_WIDTH,
    lineBreak: false,
  });

  leftY = doc.y + px(3);

  doc.font(FONT_REGULAR).fontSize(FS_ADDRESS).fillColor(BLACK);

  doc.text(data.company.address, xLeft, leftY, {
    width: LEFT_HEADER_WIDTH,
    lineBreak: false,
  });

  leftY = doc.y + px(12);
  leftY += px(12);

  leftY = drawInfoRow(
    doc,
    xLeft,
    leftY,
    "No. Transaksi",
    data.meta.noTransaksi,
    INFO_LABEL_WIDTH,
    LEFT_HEADER_WIDTH,
  );

  leftY = drawInfoRow(
    doc,
    xLeft,
    leftY,
    "Tgl. Penjualan",
    data.meta.tglPenjualan,
    INFO_LABEL_WIDTH,
    LEFT_HEADER_WIDTH,
  );

  if (data.meta.tglJatuhTempo && data.meta.tglJatuhTempo !== "-") {
    leftY = drawInfoRow(
      doc,
      xLeft,
      leftY,
      "Jatuh Tempo",
      data.meta.tglJatuhTempo,
      INFO_LABEL_WIDTH,
      LEFT_HEADER_WIDTH,
    );
  }

  leftY = drawInfoRow(
    doc,
    xLeft,
    leftY,
    "Pembayaran",
    paymentLabel,
    INFO_LABEL_WIDTH,
    LEFT_HEADER_WIDTH,
  );

  if (data.meta.jenisTransaksi === "BOOKING") {
    leftY = drawInfoRow(
      doc,
      xLeft,
      leftY,
      "Status",
      jenisTransaksiLabel,
      INFO_LABEL_WIDTH,
      LEFT_HEADER_WIDTH,
    );
  }

  if (data.payment.lunas !== undefined) {
    leftY = drawInfoRow(
      doc,
      xLeft,
      leftY,
      "Status",
      data.payment.lunas ? "Lunas" : "Belum Lunas",
      INFO_LABEL_WIDTH,
      LEFT_HEADER_WIDTH,
    );
  }

  let rightY = yStart;

  doc.font(FONT_BOLD).fontSize(FS_INVOICE).fillColor(BLACK);

  doc.text("Invoice", xRight, rightY, {
    width: RIGHT_HEADER_WIDTH,
    lineBreak: false,
  });

  rightY = doc.y + px(10);

  doc.font(FONT_BOLD).fontSize(FS_RIGHT).fillColor(BLACK);

  doc.text("Kepada Yth.", xRight, rightY, {
    width: RIGHT_HEADER_WIDTH,
    lineBreak: false,
  });

  rightY = doc.y + px(2);

  doc.font(FONT_REGULAR).fontSize(FS_CUSTOMER).fillColor(BLACK);

  doc.text(data.customer.nama, xRight, rightY, {
    width: RIGHT_HEADER_WIDTH,
    lineBreak: false,
  });

  rightY = doc.y + px(13);

  if (data.customer.noWa) {
    doc.font(FONT_REGULAR).fontSize(FS_RIGHT).fillColor(BLACK);

    doc.text(`Tlp. ${data.customer.noWa}`, xRight, rightY, {
      width: RIGHT_HEADER_WIDTH,
      lineBreak: false,
    });

    rightY = doc.y + px(2);
  }

  rightY += px(22);

  rightY = drawInfoRow(
    doc,
    xRight,
    rightY,
    "Kasir",
    data.kasir.nama,
    KASIR_LABEL_WIDTH,
    RIGHT_HEADER_WIDTH,
    px(13),
  );

  return Math.max(leftY, rightY);
}

function getColumnX(index: number): number {
  let x = PADDING_X;

  for (let i = 0; i < index; i++) {
    x += (TABLE_COLUMNS[i].pct / 100) * CONTENT_WIDTH;
  }

  return x;
}

function getColumnWidth(index: number): number {
  return (TABLE_COLUMNS[index].pct / 100) * CONTENT_WIDTH;
}

function drawLine(
  doc: PDFKit.PDFDocument,
  y: number,
  lineWidth = px(1.5),
): void {
  doc
    .save()
    .lineWidth(lineWidth)
    .strokeColor(BLACK)
    .moveTo(PADDING_X, y)
    .lineTo(PADDING_X + CONTENT_WIDTH, y)
    .stroke()
    .restore();
}

function drawTableHeader(doc: PDFKit.PDFDocument, y: number): number {
  drawLine(doc, y);

  TABLE_COLUMNS.forEach((column, index) => {
    const x = getColumnX(index);
    const width = getColumnWidth(index);

    doc.font(FONT_BOLD).fontSize(FS_TABLE_HEADER).fillColor(BLACK);

    doc.text(column.label, x + CELL_PAD_X, y + px(5), {
      width: width - CELL_PAD_X * 2,
      align: column.align,
      lineBreak: false,
    });
  });

  const lineY = y + TABLE_HEADER_HEIGHT;

  drawLine(doc, lineY);

  return lineY;
}

function drawTableRow(
  doc: PDFKit.PDFDocument,
  y: number,
  item: InvoiceItem,
  rowNumber: number,
  isLastItem = false,
  data: InvoiceData,
): number {
  const values = [
    String(rowNumber),
    item.namaBarang,
    String(item.qty),
    formatAngka(item.harga),
    data.diskonType === "PERSEN" ? `${item.diskon}%` : formatAngka(item.diskon),
    formatAngka(item.jumlah),
  ];

  values.forEach((value, index) => {
    const x = getColumnX(index);
    const width = getColumnWidth(index);

    doc
      .font(FONT_REGULAR)
      .fontSize(index === 1 ? FS_PRODUCT_NAME : FS_TABLE)
      .fillColor(BLACK);

    doc.text(value, x + CELL_PAD_X, y + px(4), {
      width: width - CELL_PAD_X * 2,
      align: TABLE_COLUMNS[index].align,
      lineBreak: false,
    });
  });

  const lineY = y + TABLE_ROW_HEIGHT;

  if (isLastItem) {
    drawLine(doc, lineY);
  }

  return lineY;
}

function drawSummaryRows(
  doc: PDFKit.PDFDocument,
  y: number,
  data: InvoiceData,
): number {
  const { summary, payment, meta } = data;

  /*
   * Beri jarak antara tabel barang dan summary.
   * Garis bawah item terakhir tetap berada di posisi sebelumnya,
   * sedangkan isi summary dimulai sedikit di bawahnya.
   */
  y += SUMMARY_GAP;

  const qtyX = getColumnX(2);
  const qtyW = getColumnWidth(2);

  const summaryLabelX = getColumnX(3);

  const summaryLabelW = getColumnWidth(3) + getColumnWidth(4);

  const amountX = getColumnX(5);
  const amountW = getColumnWidth(5);

  const leftWidth = getColumnX(3) - PADDING_X;

  /*
   * =========================
   * GRAND TOTAL
   * =========================
   */

  doc.font(FONT_REGULAR).fontSize(FS_SUMMARY).fillColor(BLACK);

  doc.text(String(summary.totalQty), qtyX + CELL_PAD_X, y + px(2), {
    width: qtyW - CELL_PAD_X * 2,
    align: "center",
    lineBreak: false,
  });

  doc.font(FONT_BOLD).fontSize(FS_SUMMARY).fillColor(BLACK);

  doc.text("Grand Total", summaryLabelX + CELL_PAD_X, y + px(2), {
    width: summaryLabelW - CELL_PAD_X * 2,
    align: "right",
    lineBreak: false,
  });

  doc.font(FONT_BOLD).fontSize(FS_GRAND_TOTAL).fillColor(BLACK);

  doc.text(formatAngka(summary.grandTotal), amountX + CELL_PAD_X, y + px(1), {
    width: amountW - CELL_PAD_X * 2,
    align: "right",
    lineBreak: false,
  });

  y += SUMMARY_ROW_HEIGHT;

  /*
   * =========================
   * UANG MUKA / PEMBAYARAN
   * =========================
   */

  const showBayarInfo = payment.lunas === undefined || payment.lunas === false;

  const labelBayar = showBayarInfo
    ? meta.jenisTransaksi === "BOOKING" || payment.method === "TEMPO"
      ? "Uang Muka"
      : paymentLabelOf(payment.method)
    : "";

  const nilaiBayar = showBayarInfo
    ? payment.dibayar
      ? formatAngka(payment.dibayar)
      : "-"
    : "";

  const terbilangText = `Terbilang : ${summary.terbilangText}`;

  const terbilangWidth = leftWidth - CELL_PAD_X * 2;

  /*
   * Terbilang dibuat lebih kecil dari
   * teks summary lainnya.
   */
  doc.font(FONT_REGULAR).fontSize(FS_TERBILANG).fillColor(BLACK);

  doc.text(terbilangText, PADDING_X + CELL_PAD_X, y + px(3), {
    width: terbilangWidth,
    lineGap: 0,
    lineBreak: false,
  });

  doc.font(FONT_BOLD).fontSize(FS_SUMMARY).fillColor(BLACK);

  doc.text(labelBayar, summaryLabelX + CELL_PAD_X, y + px(2), {
    width: summaryLabelW - CELL_PAD_X * 2,
    align: "right",
    lineBreak: false,
  });

  doc.font(FONT_BOLD).fontSize(FS_GRAND_TOTAL).fillColor(BLACK);

  doc.text(nilaiBayar, amountX + CELL_PAD_X, y + px(1), {
    width: amountW - CELL_PAD_X * 2,
    align: "right",
    lineBreak: false,
  });

  /*
   * Karena font Terbilang sekarang lebih kecil,
   * tinggi baris tetap mengikuti SUMMARY_ROW_HEIGHT.
   */
  y += SUMMARY_ROW_HEIGHT;

  /*
   * =========================
   * SISA TAGIHAN
   * =========================
   */

  if (payment.method === "TEMPO") {
    doc.font(FONT_BOLD).fontSize(FS_SUMMARY).fillColor(BLACK);

    doc.text("Sisa Tagihan", summaryLabelX + CELL_PAD_X, y + px(2), {
      width: summaryLabelW - CELL_PAD_X * 2,
      align: "right",
      lineBreak: false,
    });

    doc.font(FONT_BOLD).fontSize(FS_GRAND_TOTAL).fillColor(BLACK);

    doc.text(
      summary.sisaTagihan != null ? formatAngka(summary.sisaTagihan) : "-",
      amountX + CELL_PAD_X,
      y + px(1),
      {
        width: amountW - CELL_PAD_X * 2,
        align: "right",
        lineBreak: false,
      },
    );

    y += SUMMARY_ROW_HEIGHT;
  }

  /*
   * =========================
   * ONGKIR
   * =========================
   */

  if (summary.ongkir != null && summary.ongkir > 0) {
    doc.font(FONT_BOLD).fontSize(FS_SUMMARY).fillColor(BLACK);

    doc.text("Ongkir", summaryLabelX + CELL_PAD_X, y + px(2), {
      width: summaryLabelW - CELL_PAD_X * 2,
      align: "right",
      lineBreak: false,
    });

    doc.font(FONT_BOLD).fontSize(FS_GRAND_TOTAL).fillColor(BLACK);

    doc.text(formatAngka(summary.ongkir), amountX + CELL_PAD_X, y + px(1), {
      width: amountW - CELL_PAD_X * 2,
      align: "right",
      lineBreak: false,
    });

    y += SUMMARY_ROW_HEIGHT;
  }

  /*
   * =========================
   * CATATAN + KEMBALIAN
   * =========================
   */

  doc.font(FONT_ITALIC).fontSize(FS_NOTE).fillColor(BLACK);

  doc.text(
    "*Barang yang sudah diterima tidak dapat dikembalikan",
    PADDING_X + CELL_PAD_X,
    y + px(2),
    {
      width: leftWidth - CELL_PAD_X * 2,
      lineBreak: false,
    },
  );

  if (payment.method === "CASH") {
    doc.font(FONT_BOLD).fontSize(FS_SUMMARY).fillColor(BLACK);

    doc.text("Kembalian", summaryLabelX + CELL_PAD_X, y + px(2), {
      width: summaryLabelW - CELL_PAD_X * 2,
      align: "right",
      lineBreak: false,
    });

    doc.font(FONT_BOLD).fontSize(FS_SUMMARY).fillColor(BLACK);

    doc.text(
      summary.kembalian != null ? formatAngka(summary.kembalian) : "-",
      amountX + CELL_PAD_X,
      y + px(2),
      {
        width: amountW - CELL_PAD_X * 2,
        align: "right",
        lineBreak: false,
      },
    );
  }

  return y + SUMMARY_ROW_HEIGHT;
}

function drawSignature(doc: PDFKit.PDFDocument, y: number): void {
  const freeWidth = CONTENT_WIDTH - SIGNATURE_WIDTH * 2;

  const edgeGap = freeWidth / 4;

  const leftX = PADDING_X + edgeGap;

  const rightX = leftX + SIGNATURE_WIDTH + freeWidth / 2;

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
    doc.font(FONT_REGULAR).fontSize(FS_BASE).fillColor(BLACK);

    doc.text(label, x, y, {
      width: SIGNATURE_WIDTH,
      align: "center",
      lineBreak: false,
    });

    const lineY = y + px(15 * 1.2) + SIGNATURE_SPACE + px(3);

    doc
      .save()
      .lineWidth(px(1))
      .strokeColor(BLACK)
      .moveTo(x, lineY)
      .lineTo(x + SIGNATURE_WIDTH, lineY)
      .stroke()
      .restore();
  });
}

function drawPageNumber(
  doc: PDFKit.PDFDocument,
  pageIndex: number,
  totalPages: number,
): void {
  const text = `Halaman ${pageIndex + 1}/${totalPages}`;

  const width = px(80);

  doc.font(FONT_REGULAR).fontSize(FS_PAGE).fillColor(BLACK);

  doc.text(text, PAGE_WIDTH - PAGE_NUMBER_RIGHT - width, PAGE_NUMBER_TOP, {
    width,
    align: "right",
    lineBreak: false,
  });
}

function drawOuterBorder(_doc: PDFKit.PDFDocument): void {
  // The current invoice CSS does not render an outer border.
}

export function generateInvoicePdf(data: InvoiceData): Promise<Buffer> {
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

      const pages = paginate(data.items, 14, 7);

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

        let y = drawTableHeader(doc, headerBottom + px(8));

        pageItems.forEach((item, index) => {
          y = drawTableRow(
            doc,
            y,
            item,
            rowOffset + index + 1,
            index === pageItems.length - 1,
            data,
          );
        });

        if (isLastPage) {
          // The last product row already
          // carries the summary-top line.
          y = drawSummaryRows(doc, y, data);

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
