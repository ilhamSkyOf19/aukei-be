/**
 * invoicePdfService.ts
 * Service untuk generate PDF invoice menggunakan PDFKit,
 * mereplikasi tampilan invoice.ejs + invoice.css.
 *
 * Ukuran halaman: 9.5in x 5.5in (sama seperti @page di CSS)
 * Konversi satuan: 1 css px = 0.75 pt (96px/inch -> 72pt/inch)
 */

import PDFDocument from "pdfkit";

/* ==========================================================
 * TYPES
 * ========================================================== */
export type PaymentMethod = "CASH" | "QRIS" | "TRANSFER" | "TEMPO";
export type JenisTransaksi = "TEMPO" | "BOOKING" | "COMPLETED";

export interface InvoiceCompany {
  name: string;
  address: string;
  phone: string;
}

export interface InvoicePayment {
  method: PaymentMethod;
  /** undefined = tidak relevan (mis. transaksi tempo/booking belum ada status lunas) */
  lunas?: boolean;
  dibayar?: number;
}

export interface InvoiceMeta {
  noTransaksi: string;
  tglPenjualan: string;
  /** boleh diisi "-" atau kosong, akan otomatis disembunyikan */
  tglJatuhTempo?: string;
  jenisTransaksi: JenisTransaksi;
}

export interface InvoiceCustomer {
  nama: string;
  noWa?: string;
}

export interface InvoiceKasir {
  nama: string;
}

export interface InvoiceItem {
  kodeBarang: string;
  namaBarang: string;
  qty: number;
  harga: number;
  diskon: number;
  jumlah: number;
}

export interface InvoiceSummary {
  totalQty: number;
  grandTotal: number;
  terbilangText: string;
  kembalian?: number | null;
}

export interface InvoiceData {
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

/* ==========================================================
 * KONSTANTA & HELPER KONVERSI
 * ========================================================== */
const PX_TO_PT = 0.75;
const px = (v: number): number => v * PX_TO_PT;

const PAGE_WIDTH = 9.5 * 72; // 684 pt
const PAGE_HEIGHT = 5.5 * 72; // 396 pt
const PADDING = px(24); // .invoice padding: 1.5rem
const CONTENT_WIDTH = PAGE_WIDTH - PADDING * 2;

const FONT_REGULAR = "Helvetica";
const FONT_BOLD = "Helvetica-Bold";
const FONT_ITALIC = "Helvetica-Oblique";

const COLOR_BLACK = "#000000";
const COLOR_DASH_GRAY = "#999999";

// Ukuran font mengikuti CSS (elemen tanpa class spesifik = 12px via selector *)
const FS_BASE = px(12);
const FS_BRAND = px(28);
const FS_ADDR = px(10);
const FS_TIPE_INVOICE = px(18);
const FS_CUSTOMER = px(12);
const FS_SMALL = px(10);
const FS_GRAND_TOTAL = px(14);
const FS_PAGE_NO = px(10);

// Layout header
const LEFT_HEADER_WIDTH = CONTENT_WIDTH * 0.45;
const RIGHT_HEADER_WIDTH = CONTENT_WIDTH * 0.3;
const INFO_LABEL_WIDTH = px(120);
const INFO_COLON_WIDTH = px(10);
const KASIR_LABEL_WIDTH = px(60);
const INFO_ROW_GAP = px(2);
const INFO_ROW_LINE_HEIGHT = FS_BASE * 1.4;

// Layout tabel (persentase kolom, total harus 100)
// Catatan: "Kode Barang" & "Nama Barang" tidak punya width eksplisit di CSS asli,
// nilai di bawah adalah asumsi -- sesuaikan bila perlu.
const TABLE_COLUMNS: TableColumn[] = [
  { key: "no", label: "No", pct: 6, align: "left" },
  { key: "kodeBarang", label: "Kode Barang", pct: 12, align: "left" },
  { key: "namaBarang", label: "Nama Barang", pct: 28, align: "left" },
  { key: "qty", label: "Qty", pct: 12, align: "center" },
  { key: "harga", label: "Harga", pct: 12, align: "right" },
  { key: "diskon", label: "Diskon", pct: 12, align: "right" },
  { key: "jumlah", label: "Jumlah", pct: 18, align: "right" },
];

const THEAD_HEIGHT = px(30);
const TABLE_ROW_HEIGHT = px(24);
const CELL_PAD_X = px(4);

// Ringkasan & tanda tangan (hanya di halaman terakhir)
const SUMMARY_ROW_HEIGHT = px(24);
const SIGNATURE_MARGIN_TOP = px(20);
const SIGNATURE_BOX_WIDTH = px(200);
const SIGNATURE_SPACE_HEIGHT = px(65);
const SIGNATURE_LABEL_HEIGHT = px(14);

/* ==========================================================
 * HELPER FORMAT
 * ========================================================== */
export function formatAngka(num: number | null | undefined): string {
  if (num === null || num === undefined || Number.isNaN(Number(num)))
    return "-";
  return Number(num).toLocaleString("id-ID");
}

function paymentLabelOf(method: PaymentMethod): string {
  const map: Record<PaymentMethod, string> = {
    CASH: "Tunai",
    QRIS: "QRIS",
    TRANSFER: "Transfer",
    TEMPO: "Tempo",
  };
  return map[method] || method;
}

function jenisTransaksiLabelOf(jenis: JenisTransaksi): string {
  const map: Record<JenisTransaksi, string> = {
    TEMPO: "Tempo",
    BOOKING: "Booking",
    COMPLETED: "Selesai",
  };
  return map[jenis] || jenis;
}

/* ==========================================================
 * HITUNG TINGGI HEADER (dinamis, tergantung baris opsional)
 * Dipakai untuk menentukan posisi Y awal tabel, BUKAN untuk
 * menentukan jumlah baris per halaman (itu tugas paginate()).
 * ========================================================== */
function hitungJumlahBarisInfo(
  meta: InvoiceMeta,
  payment: InvoicePayment,
): number {
  let rows = 2; // No Transaksi, Tgl Penjualan (selalu ada)
  if (meta.tglJatuhTempo && meta.tglJatuhTempo !== "-") rows++;
  rows++; // Pembayaran (selalu ada)
  if (meta.jenisTransaksi === "BOOKING") rows++;
  if (payment.lunas !== undefined) rows++;
  return rows;
}

function hitungTinggiHeader(
  meta: InvoiceMeta,
  payment: InvoicePayment,
): number {
  const jumlahBaris = hitungJumlahBarisInfo(meta, payment);
  const infoRowsHeight =
    jumlahBaris * INFO_ROW_LINE_HEIGHT + (jumlahBaris - 1) * INFO_ROW_GAP;

  const brandHeight = FS_BRAND * 1.2;
  const addressHeight = FS_ADDR * 1.35 * 2; // asumsi maks 2 baris alamat
  const tlpHeight = FS_ADDR * 1.3;
  const invoiceInfoMarginTop = px(15);

  const leftHeight =
    brandHeight +
    addressHeight +
    tlpHeight +
    invoiceInfoMarginTop +
    infoRowsHeight;

  return Math.ceil(leftHeight);
}

/* ==========================================================
 * PAGINASI ITEM
 * Fungsi generic milik Anda (maxRows=12, lastPageMaxRows=5),
 * dipakai apa adanya agar jumlah baris per halaman identik
 * dengan hasil EJS/print selama ini.
 * ========================================================== */
export function paginate<T>(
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

const ROWS_PER_PAGE = 12;
const ROWS_LAST_PAGE = 5;

function paginateItems(items: InvoiceItem[]): InvoiceItem[][] {
  return paginate(items, ROWS_PER_PAGE, ROWS_LAST_PAGE);
}

/* ==========================================================
 * GAMBAR: BORDER LUAR INVOICE (dashed, seperti .invoice)
 * ========================================================== */
function drawOuterBorder(doc: PDFKit.PDFDocument): void {
  doc
    .save()
    .dash(3, { space: 2 })
    .lineWidth(0.75)
    .strokeColor(COLOR_BLACK)
    .rect(0.5, 0.5, PAGE_WIDTH - 1, PAGE_HEIGHT - 1)
    .stroke()
    .undash()
    .restore();
}

/* ==========================================================
 * GAMBAR: INFO ROW (label : value) - dipakai di kiri & kanan header
 * ========================================================== */
function drawInfoRow(
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  label: string,
  value: string | undefined,
  labelWidth: number,
): void {
  doc.font(FONT_BOLD).fontSize(FS_BASE).fillColor(COLOR_BLACK);
  doc.text(label, x, y, { width: labelWidth, lineBreak: false });

  doc.font(FONT_REGULAR).fontSize(FS_BASE);
  doc.text(":", x + labelWidth, y, {
    width: INFO_COLON_WIDTH,
    align: "center",
    lineBreak: false,
  });

  doc.text(value ?? "", x + labelWidth + INFO_COLON_WIDTH, y, {
    width: CONTENT_WIDTH - (x + labelWidth + INFO_COLON_WIDTH),
    lineBreak: true,
  });
}

/* ==========================================================
 * GAMBAR: HEADER (kiri: identitas toko + info transaksi,
 * kanan: judul invoice + data customer + kasir)
 * ========================================================== */
function drawHeader(doc: PDFKit.PDFDocument, data: InvoiceData): number {
  const { company, payment, meta, customer, kasir } = data;
  const paymentLabel = paymentLabelOf(payment.method);
  const jenisTransaksiLabel = jenisTransaksiLabelOf(meta.jenisTransaksi);

  const x0 = PADDING;
  const y0 = PADDING;

  /* ---------- KIRI ---------- */
  let cursorY = y0;

  doc.font(FONT_BOLD).fontSize(FS_BRAND).fillColor(COLOR_BLACK);
  doc.text(company.name, x0, cursorY, { width: LEFT_HEADER_WIDTH });
  cursorY += FS_BRAND * 1.2;

  doc.font(FONT_REGULAR).fontSize(FS_ADDR);
  doc.text(company.address, x0, cursorY, { width: LEFT_HEADER_WIDTH });
  cursorY = doc.y + px(2);

  doc.text(`Telp : ${company.phone}`, x0, cursorY, {
    width: LEFT_HEADER_WIDTH,
  });
  cursorY = doc.y + px(15); // margin-top .invoice-info

  const infoLabelWidth = INFO_LABEL_WIDTH;

  drawInfoRow(
    doc,
    x0,
    cursorY,
    "No. Transaksi",
    meta.noTransaksi,
    infoLabelWidth,
  );
  cursorY += INFO_ROW_LINE_HEIGHT + INFO_ROW_GAP;

  drawInfoRow(
    doc,
    x0,
    cursorY,
    "Tgl. Penjualan",
    meta.tglPenjualan,
    infoLabelWidth,
  );
  cursorY += INFO_ROW_LINE_HEIGHT + INFO_ROW_GAP;

  if (meta.tglJatuhTempo && meta.tglJatuhTempo !== "-") {
    drawInfoRow(
      doc,
      x0,
      cursorY,
      "Jatuh Tempo",
      meta.tglJatuhTempo,
      infoLabelWidth,
    );
    cursorY += INFO_ROW_LINE_HEIGHT + INFO_ROW_GAP;
  }

  drawInfoRow(doc, x0, cursorY, "Pembayaran", paymentLabel, infoLabelWidth);
  cursorY += INFO_ROW_LINE_HEIGHT + INFO_ROW_GAP;

  if (meta.jenisTransaksi === "BOOKING") {
    drawInfoRow(
      doc,
      x0,
      cursorY,
      "Status",
      jenisTransaksiLabel,
      infoLabelWidth,
    );
    cursorY += INFO_ROW_LINE_HEIGHT + INFO_ROW_GAP;
  }

  if (payment.lunas !== undefined) {
    drawInfoRow(
      doc,
      x0,
      cursorY,
      "Status",
      payment.lunas ? "Lunas" : "Belum Lunas",
      infoLabelWidth,
    );
    cursorY += INFO_ROW_LINE_HEIGHT + INFO_ROW_GAP;
  }

  /* ---------- KANAN ---------- */
  const xRight = PADDING + CONTENT_WIDTH - RIGHT_HEADER_WIDTH;
  let cursorYRight = y0;

  doc.font(FONT_BOLD).fontSize(FS_TIPE_INVOICE).fillColor(COLOR_BLACK);
  doc.text("Invoice", xRight, cursorYRight, { width: RIGHT_HEADER_WIDTH });
  cursorYRight = doc.y + px(12); // margin-bottom .tipe-invoice

  doc.font(FONT_BOLD).fontSize(FS_BASE);
  doc.text("Kepada Yth.", xRight, cursorYRight, { width: RIGHT_HEADER_WIDTH });
  cursorYRight = doc.y + px(2);

  doc.font(FONT_BOLD).fontSize(FS_CUSTOMER);
  doc.text(customer.nama, xRight, cursorYRight, { width: RIGHT_HEADER_WIDTH });
  cursorYRight = doc.y + px(18); // margin-bottom .customer-name

  if (customer.noWa) {
    doc.font(FONT_REGULAR).fontSize(FS_BASE);
    doc.text(`Tlp. ${customer.noWa}`, xRight, cursorYRight, {
      width: RIGHT_HEADER_WIDTH,
    });
    cursorYRight = doc.y + px(8);
  }

  cursorYRight += px(24); // margin-top .info-row-kasir
  drawInfoRow(
    doc,
    xRight,
    cursorYRight,
    "Kasir",
    kasir.nama,
    KASIR_LABEL_WIDTH,
  );

  return hitungTinggiHeader(meta, payment);
}

/* ==========================================================
 * GAMBAR: TABEL (header kolom + baris item)
 * ========================================================== */
function getColumnX(colIndex: number): number {
  let x = PADDING;
  for (let i = 0; i < colIndex; i++) {
    x += (TABLE_COLUMNS[i].pct / 100) * CONTENT_WIDTH;
  }
  return x;
}

function getColumnWidth(colIndex: number): number {
  return (TABLE_COLUMNS[colIndex].pct / 100) * CONTENT_WIDTH;
}

function drawTableHeader(doc: PDFKit.PDFDocument, y: number): number {
  doc.font(FONT_BOLD).fontSize(FS_BASE).fillColor(COLOR_BLACK);

  TABLE_COLUMNS.forEach((col, i) => {
    const x = getColumnX(i);
    const w = getColumnWidth(i);
    doc.text(col.label, x + CELL_PAD_X, y + px(6), {
      width: w - CELL_PAD_X * 2,
      align: col.align,
    });
  });

  const lineY = y + THEAD_HEIGHT;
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

function drawTableRow(
  doc: PDFKit.PDFDocument,
  y: number,
  rowValues: InvoiceItem,
  rowOffset: number,
  index: number,
): number {
  doc.font(FONT_REGULAR).fontSize(FS_BASE).fillColor(COLOR_BLACK);

  const cells: string[] = [
    String(rowOffset + index + 1),
    rowValues.kodeBarang,
    rowValues.namaBarang,
    String(rowValues.qty),
    formatAngka(rowValues.harga),
    formatAngka(rowValues.diskon),
    formatAngka(rowValues.jumlah),
  ];

  cells.forEach((val, i) => {
    const x = getColumnX(i);
    const w = getColumnWidth(i);
    doc.text(val, x + CELL_PAD_X, y + px(5), {
      width: w - CELL_PAD_X * 2,
      align: TABLE_COLUMNS[i].align,
    });
  });

  const lineY = y + TABLE_ROW_HEIGHT;
  doc
    .save()
    .dash(2, { space: 1.5 })
    .lineWidth(0.75)
    .strokeColor(COLOR_DASH_GRAY)
    .moveTo(PADDING, lineY)
    .lineTo(PADDING + CONTENT_WIDTH, lineY)
    .stroke()
    .undash()
    .restore();

  return lineY;
}

/* ==========================================================
 * GAMBAR: RINGKASAN (Grand Total, Terbilang, Uang Muka/Kembalian)
 * hanya tampil di halaman terakhir
 * ========================================================== */
function drawSummaryRows(
  doc: PDFKit.PDFDocument,
  y: number,
  data: InvoiceData,
): number {
  const { summary, payment, meta } = data;
  const paymentLabel = paymentLabelOf(payment.method);

  const colQtyX = getColumnX(3);
  const colQtyW = getColumnWidth(3);
  const colHargaX = getColumnX(4);
  const colHargaW = getColumnWidth(4);
  const colJumlahX = getColumnX(6);
  const colJumlahW = getColumnWidth(6);
  const terbilangWidth = getColumnX(3) - PADDING;

  let rowY = y;

  // Baris 1: Total Qty | "Grand Total" | Grand Total
  doc.font(FONT_REGULAR).fontSize(FS_BASE).fillColor(COLOR_BLACK);
  doc.text(String(summary.totalQty), colQtyX + CELL_PAD_X, rowY + px(5), {
    width: colQtyW - CELL_PAD_X * 2,
    align: "center",
  });

  doc.font(FONT_BOLD);
  doc.text("Grand Total", colHargaX + CELL_PAD_X, rowY + px(5), {
    width: colHargaW - CELL_PAD_X * 2,
    align: "right",
  });

  doc.font(FONT_BOLD).fontSize(FS_GRAND_TOTAL);
  doc.text(
    formatAngka(summary.grandTotal),
    colJumlahX + CELL_PAD_X,
    rowY + px(4),
    {
      width: colJumlahW - CELL_PAD_X * 2,
      align: "right",
    },
  );

  rowY += SUMMARY_ROW_HEIGHT;

  // Baris 2: Terbilang | label (Uang Muka/Tunai/dll) | nominal dibayar
  const showBayarInfo = payment.lunas === undefined || payment.lunas === false;
  const labelBayar = showBayarInfo
    ? meta.jenisTransaksi !== "COMPLETED" || payment.method === "TEMPO"
      ? "Uang Muka"
      : paymentLabel
    : "";
  const nilaiBayar = showBayarInfo
    ? payment.dibayar
      ? formatAngka(payment.dibayar)
      : "-"
    : "";

  doc.font(FONT_REGULAR).fontSize(FS_BASE);
  doc.text(
    `Terbilang : ${summary.terbilangText}`,
    PADDING + CELL_PAD_X,
    rowY + px(5),
    {
      width: terbilangWidth - CELL_PAD_X * 2,
    },
  );

  doc.font(FONT_BOLD);
  doc.text(labelBayar, colHargaX + CELL_PAD_X, rowY + px(5), {
    width: colHargaW - CELL_PAD_X * 2,
    align: "right",
  });
  doc.text(nilaiBayar, colJumlahX + CELL_PAD_X, rowY + px(5), {
    width: colJumlahW - CELL_PAD_X * 2,
    align: "right",
  });

  rowY += SUMMARY_ROW_HEIGHT;

  // Baris 3: catatan kecil | "Kembalian" (jika CASH) | nilai kembalian
  doc.font(FONT_ITALIC).fontSize(FS_SMALL);
  doc.text(
    "*Barang yang sudah diterima tidak dapat dikembalikan",
    PADDING + CELL_PAD_X,
    rowY + px(5),
    {
      width: terbilangWidth - CELL_PAD_X * 2,
    },
  );

  if (payment.method === "CASH") {
    doc.font(FONT_BOLD).fontSize(FS_BASE);
    doc.text("Kembalian", colHargaX + CELL_PAD_X, rowY + px(5), {
      width: colHargaW - CELL_PAD_X * 2,
      align: "right",
    });
    doc.text(
      summary.kembalian != null ? formatAngka(summary.kembalian) : "-",
      colJumlahX + CELL_PAD_X,
      rowY + px(5),
      { width: colJumlahW - CELL_PAD_X * 2, align: "right" },
    );
  }

  return rowY + SUMMARY_ROW_HEIGHT;
}

/* ==========================================================
 * GAMBAR: TANDA TANGAN (hanya halaman terakhir)
 * ========================================================== */
function drawSignature(doc: PDFKit.PDFDocument, y: number): void {
  const box1X = PADDING;
  const box2X = PADDING + CONTENT_WIDTH - SIGNATURE_BOX_WIDTH;

  const boxes: Array<{ x: number; label: string }> = [
    { x: box1X, label: "Diketahui oleh" },
    { x: box2X, label: "Diterima oleh" },
  ];

  boxes.forEach(({ x, label }) => {
    doc.font(FONT_REGULAR).fontSize(FS_BASE).fillColor(COLOR_BLACK);
    doc.text(label, x, y, { width: SIGNATURE_BOX_WIDTH, align: "center" });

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
 * GAMBAR: NOMOR HALAMAN (top-right, seperti .page di CSS)
 * ========================================================== */
function drawPageNumber(
  doc: PDFKit.PDFDocument,
  pageIndex: number,
  totalPages: number,
): void {
  doc.font(FONT_REGULAR).fontSize(FS_PAGE_NO).fillColor(COLOR_BLACK);
  doc.text(
    `Halaman ${pageIndex + 1}/${totalPages}`,
    PAGE_WIDTH - PADDING - px(80),
    px(10),
    {
      width: px(80),
      align: "right",
    },
  );
}

/* ==========================================================
 * FUNGSI UTAMA SERVICE
 * ========================================================== */
/**
 * Generate PDF invoice sebagai Buffer.
 */
export function generateInvoicePdf(data: InvoiceData): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        size: [PAGE_WIDTH, PAGE_HEIGHT],
        margin: 0,
        bufferPages: true,
      });

      const chunks: Buffer[] = [];
      doc.on("data", (chunk: Buffer) => chunks.push(chunk));
      doc.on("end", () => resolve(Buffer.concat(chunks)));
      doc.on("error", reject);

      const headerHeight = hitungTinggiHeader(data.meta, data.payment);
      const pages = paginateItems(data.items);
      const totalPages = pages.length;

      pages.forEach((pageItems, pageIndex) => {
        if (pageIndex > 0)
          doc.addPage({ size: [PAGE_WIDTH, PAGE_HEIGHT], margin: 0 });

        const isLastPage = pageIndex === totalPages - 1;
        const rowOffset = pages
          .slice(0, pageIndex)
          .reduce((n, p) => n + p.length, 0);

        drawOuterBorder(doc);
        drawHeader(doc, data);

        const tableStartY = PADDING + headerHeight;
        let y = drawTableHeader(doc, tableStartY);

        pageItems.forEach((item, i) => {
          y = drawTableRow(doc, y, item, rowOffset, i);
        });

        if (isLastPage) {
          y = drawSummaryRows(doc, y, data);
          drawSignature(doc, y + SIGNATURE_MARGIN_TOP);
        }

        drawPageNumber(doc, pageIndex, totalPages);
      });

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}
