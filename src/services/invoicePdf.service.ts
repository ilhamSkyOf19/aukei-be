/**
 * invoicePdfService.ts
 * Service untuk generate PDF invoice menggunakan PDFKit,
 * mereplikasi tampilan invoice.ejs + invoice.css.
 *
 * Ukuran halaman: 9.5in x 5.5in (sama seperti @page di CSS)
 * Konversi satuan: 1 css px = 0.75 pt (96px/inch -> 72pt/inch)
 *
 * CATATAN PERBAIKAN (lihat penjelasan lengkap di chat):
 * - PADDING .invoice: 2rem (32px), BUKAN 1.5rem (24px)
 * - Base font-size CSS adalah 16px (dari selector `*`), BUKAN 12px.
 *   Ini memengaruhi hampir semua teks tanpa class font-size spesifik:
 *   label/value info-row, isi tabel (td/th), "Kepada Yth.", teks kasir,
 *   "Terbilang", label "Grand Total"/"Uang Muka"/"Kembalian", tanda tangan.
 * - .brand = 24px (bukan 28px), .address/.tlp = 12px (bukan 10px),
 *   .customer-name = 15px (bukan 12px), .font-small = 14px (bukan 10px),
 *   .font-grand-total = 18px (bukan 14px), .page p = 12px (bukan 10px)
 * - .left-header = 60%, .right-header = 40% (bukan 45%/30%)
 * - Urutan kolom tabel EJS: No, Nama Barang, Kode Barang, Qty, Harga,
 *   Diskon, Jumlah (sebelumnya Kode & Nama tertukar)
 * - Ditambahkan: teks ".ket" (distributor line), brand divider + label
 *   "JAVAFON", dan ukuran font-grand-total untuk nilai "dibayar"
 * - Margin negatif `.header { margin-top: -20px }` & collapse margin
 *   header/table (10px) direplikasi pada posisi awal tabel
 * - [FIX] Ditambahkan baris "Sisa Tagihan" (khusus payment.method === "TEMPO")
 *   dan baris "Ongkir" (jika summary.ongkir > 0) pada bagian ringkasan,
 *   menyesuaikan invoice.ejs yang sebelumnya belum direplikasi di PDF.
 *   drawSummaryRows sekarang menambah tinggi secara dinamis per baris
 *   kondisional, dan posisi tanda tangan mengikuti posisi Y aktual
 *   terakhir (bukan asumsi jumlah baris tetap).
 *
 * Catatan jujur: PDFKit menggambar teks secara manual (bukan lewat mesin
 * layout browser), jadi tinggi baris/line-height tetap pendekatan terbaik,
 * bukan replikasi pixel-perfect literal dari rendering browser. Semua
 * nilai ukuran & posisi eksplisit (font-size, padding, width, margin)
 * sudah disamakan persis dengan CSS.
 */

import PDFDocument from "pdfkit";
import { paginate } from "../helpers/paginate";
import { PAYMENT_METHOD_TYPE } from "../types/constant.types";
import { formatAngka } from "../helpers/currency";

/* ==========================================================
 * TYPES
 * ========================================================== */
type JenisTransaksi = "TEMPO" | "BOOKING" | "COMPLETED";

interface InvoiceCompany {
  name: string;
  address: string;
  phone: string;
}

interface InvoicePayment {
  method: PAYMENT_METHOD_TYPE;
  /** undefined = tidak relevan (mis. transaksi tempo/booking belum ada status lunas) */
  lunas?: boolean;
  dibayar?: number;
}

interface InvoiceMeta {
  noTransaksi: string;
  tglPenjualan: string;
  /** boleh diisi "-" atau kosong, akan otomatis disembunyikan */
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
  kodeBarang?: string | null;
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
  /** hanya relevan/ditampilkan jika payment.method === "TEMPO" */
  sisaTagihan?: number | null;
  /** ditampilkan hanya jika > 0 */
  ongkir?: number;
}

interface InvoiceData {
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

// .invoice { padding: 2rem } -> 1rem = 16px (root font-size dari `*`) -> 32px
const PADDING = px(32);
const CONTENT_WIDTH = PAGE_WIDTH - PADDING * 2;

const FONT_REGULAR = "Helvetica";
const FONT_BOLD = "Helvetica-Bold";
const FONT_ITALIC = "Helvetica-Oblique";

const COLOR_BLACK = "#000000";

// Ukuran font mengikuti CSS.
// FS_BASE = default dari selector `* { font-size:16px }`, dipakai untuk
// semua elemen yang TIDAK punya class font-size sendiri (label/value
// info-row, isi tabel, "Kepada Yth.", info kasir, terbilang, dll).
const FS_BASE = px(16);
const FS_BRAND = px(20); // sebelumnya px(24), dikecilkan sesuai permintaan
const FS_KET = px(15); // .ket (baris "Aukei distributor JAVAFON...")
const FS_ADDR = px(12); // .address & .tlp (keduanya 12px)
const FS_TIPE_INVOICE = px(18); // .tipe-invoice
const FS_CUSTOMER = px(15); // .customer-name
const FS_SMALL = px(14); // .font-small
const FS_GRAND_TOTAL = px(18); // .font-grand-total
const FS_PAGE_NO = px(12); // .page p
// [FIX] Label ringkasan ("Grand Total", "Uang Muka", "Sisa Tagihan",
// "Ongkir", "Kembalian") dibuat lebih kecil dari FS_BASE agar tidak
// terlalu dominan dibanding nilai angkanya (FS_GRAND_TOTAL). Ubah nilai
// ini saja untuk memperbesar/memperkecil label ringkasan.
const FS_SUMMARY_LABEL = px(14);

// Layout header: .left-header { width:60% } .right-header { width:40% }
const LEFT_HEADER_WIDTH = CONTENT_WIDTH * 0.6;
const RIGHT_HEADER_WIDTH = CONTENT_WIDTH * 0.4;
const INFO_LABEL_WIDTH = px(120);
const INFO_COLON_WIDTH = px(10);
const KASIR_LABEL_WIDTH = px(60);
const INFO_ROW_GAP = px(2);
const INFO_ROW_LINE_HEIGHT = FS_BASE * 1.4;

// .header { margin-top: -20px; margin-bottom: 10px }
// table { margin-top: 10px } -> margin collapse dgn header (sama 10px -> 10px)
// Ubah HEADER_TABLE_GAP di bawah ini untuk memperbesar/memperkecil jarak
// antara header dan tabel.
const HEADER_MARGIN_TOP = px(-20);
const HEADER_TABLE_GAP = px(4); // sebelumnya px(10), dikurangi

// Layout tabel (persentase kolom, total harus 100)
// Urutan sesuai EJS: No, Nama Barang, Kode Barang, Qty, Harga, Diskon, Jumlah
// Nama Barang & Kode Barang tidak punya width eksplisit di CSS asli,
// nilai di bawah adalah asumsi proporsi -- sesuaikan bila perlu.
const TABLE_COLUMNS: TableColumn[] = [
  { key: "no", label: "No", pct: 6, align: "left" },
  { key: "namaBarang", label: "Nama Barang", pct: 22, align: "left" },
  { key: "kodeBarang", label: "Kode Barang", pct: 18, align: "left" },
  { key: "qty", label: "Qty", pct: 12, align: "center" },
  { key: "harga", label: "Harga", pct: 12, align: "right" },
  { key: "diskon", label: "Diskon", pct: 12, align: "right" },
  { key: "jumlah", label: "Jumlah", pct: 18, align: "right" },
];

const THEAD_HEIGHT = px(30);
const TABLE_ROW_HEIGHT = px(28);
const CELL_PAD_X = px(4);

const SUMMARY_SEPARATOR_HEIGHT = px(4);

// Ringkasan & tanda tangan (hanya di halaman terakhir)
const SUMMARY_ROW_HEIGHT = px(28);
const SIGNATURE_MARGIN_TOP = px(20);
const SIGNATURE_BOX_WIDTH = px(200);
const SIGNATURE_SPACE_HEIGHT = px(65);
const SIGNATURE_LABEL_HEIGHT = FS_BASE * 1.2;
const SIGNATURE_LINE_MARGIN_TOP = px(3);

// .page { right:40px; top:20px } .page p { font-size:12px }
const PAGE_NO_RIGHT = px(40);
const PAGE_NO_TOP = px(20);

/* ==========================================================
 * HELPER FORMAT
 * ========================================================== */

function paymentLabelOf(method: PAYMENT_METHOD_TYPE): string {
  const map: Record<PAYMENT_METHOD_TYPE, string> = {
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

function drawSummarySeparator(doc: PDFKit.PDFDocument, y: number): number {
  doc
    .save()
    .lineWidth(1.125) // 1.5px * 0.75 = garis solid, sama seperti thead
    .strokeColor(COLOR_BLACK)
    .moveTo(PADDING, y)
    .lineTo(PADDING + CONTENT_WIDTH, y)
    .stroke()
    .restore();

  return y + SUMMARY_SEPARATOR_HEIGHT; // px(4), lalu geser cursor Y ke bawah
}

/* ==========================================================
 * PAGINASI ITEM
 * Fungsi generic milik Anda (maxRows=12, lastPageMaxRows=6),
 * dipakai apa adanya agar jumlah baris per halaman identik
 * dengan hasil EJS/print selama ini.
 * ========================================================== */

const ROWS_PER_PAGE = 8;
const ROWS_LAST_PAGE = 3;

function paginateItems(items: InvoiceItem[]): InvoiceItem[][] {
  return paginate(items, ROWS_PER_PAGE, ROWS_LAST_PAGE);
}

/* ==========================================================
 * GAMBAR: BORDER LUAR INVOICE (dashed, seperti .invoice)
 * ========================================================== */
/**
 * Digambar sebagai 4 garis terpisah (bukan satu rect dash menyambung),
 * supaya pola dash di tiap sisi mulai fresh dari sudutnya masing-masing
 * dan terlihat simetris/rata di keempat sisi.
 */
function drawOuterBorder(doc: PDFKit.PDFDocument): void {
  const x0 = 0.5;
  const y0 = 0.5;
  const x1 = PAGE_WIDTH - 0.5;
  const y1 = PAGE_HEIGHT - 0.5;

  doc.save().dash(3, { space: 2 }).lineWidth(0.75).strokeColor(COLOR_BLACK);

  doc.moveTo(x0, y0).lineTo(x1, y0).stroke(); // atas
  doc.moveTo(x1, y0).lineTo(x1, y1).stroke(); // kanan
  doc.moveTo(x1, y1).lineTo(x0, y1).stroke(); // bawah
  doc.moveTo(x0, y1).lineTo(x0, y0).stroke(); // kiri

  doc.undash().restore();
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
 * GAMBAR: BRAND (nama toko | divider | "JAVAFON")
 * <h1 class="brand"> display:flex, gap:10px, align-items:center </h1>
 * ========================================================== */
function drawBrandHeader(
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  companyName: string,
): number {
  const gap = px(10);

  doc.font(FONT_BOLD).fontSize(FS_BRAND).fillColor(COLOR_BLACK);

  // =========================
  // AUKEI
  // =========================

  const nameWidth = doc.widthOfString(companyName);
  const textHeight = doc.currentLineHeight();

  doc.text(companyName, x, y, {
    lineBreak: false,
  });

  // =========================
  // DIVIDER
  // =========================

  const dividerHeight = px(20);
  const dividerWidth = px(2);

  const dividerX = x + nameWidth + gap;

  // Posisi divider agar tepat di tengah tinggi teks
  const dividerY = y + (textHeight - dividerHeight) / 2;

  doc
    .save()
    .lineWidth(dividerWidth)
    .strokeColor(COLOR_BLACK)
    .moveTo(dividerX, dividerY)
    .lineTo(dividerX, dividerY + dividerHeight)
    .stroke()
    .restore();

  // =========================
  // JAVAFON
  // =========================

  const javafonX = dividerX + gap;

  doc.font(FONT_BOLD).fontSize(FS_BRAND).fillColor(COLOR_BLACK);

  doc.text("JAVAFON", javafonX, y, {
    lineBreak: false,
  });

  return textHeight;
}

/* ==========================================================
 * GAMBAR: HEADER (kiri: identitas toko + info transaksi,
 * kanan: judul invoice + data customer + kasir)
 * ========================================================== */
/**
 * Menggambar header dan mengembalikan posisi Y AKTUAL paling bawah dari
 * konten header (kiri atau kanan, mana yang lebih panjang). Ini dipakai
 * langsung untuk menentukan posisi awal tabel, sehingga jarak antara
 * info header dan tabel mengikuti tinggi konten sesungguhnya -- bukan
 * estimasi/asumsi (mis. asumsi alamat toko 2 baris padahal cuma 1 baris).
 */
function drawHeader(doc: PDFKit.PDFDocument, data: InvoiceData): number {
  const { company, payment, meta, customer, kasir } = data;
  const paymentLabel = paymentLabelOf(payment.method);
  const jenisTransaksiLabel = jenisTransaksiLabelOf(meta.jenisTransaksi);

  const x0 = PADDING;
  // .header { margin-top: -20px } relatif terhadap padding .invoice
  const y0 = PADDING + HEADER_MARGIN_TOP;

  /* ---------- KIRI ---------- */
  let cursorY = y0;

  const brandHeight = drawBrandHeader(doc, x0, cursorY, company.name);
  cursorY += brandHeight;

  // .ket { font-weight:500; font-size:15px; line-height:1.35 }
  doc.font(FONT_REGULAR).fontSize(FS_KET).fillColor(COLOR_BLACK);
  const marginTop = px(10);

  cursorY += marginTop;

  doc.text("Aukei distributor JAVAFON Tulang Bawang", x0, cursorY, {
    width: LEFT_HEADER_WIDTH,
  });
  cursorY = doc.y + px(3); // sedikit jarak sebelum alamat

  doc.font(FONT_REGULAR).fontSize(FS_ADDR);
  doc.text(company.address, x0, cursorY, { width: LEFT_HEADER_WIDTH });
  cursorY = doc.y + px(15); // margin-top .invoice-info (nomor telepon dihapus)

  const infoLabelWidth = INFO_LABEL_WIDTH;

  cursorY += px(20);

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
  cursorYRight = doc.y + px(2); // .right-header p margin-bottom:2px

  doc.font(FONT_BOLD).fontSize(FS_CUSTOMER);
  doc.text(customer.nama, xRight, cursorYRight, { width: RIGHT_HEADER_WIDTH });
  cursorYRight = doc.y + px(18); // .customer-name margin-bottom:18px

  if (customer.noWa) {
    doc.font(FONT_REGULAR).fontSize(FS_BASE);
    doc.text(`Tlp. ${customer.noWa}`, xRight, cursorYRight, {
      width: RIGHT_HEADER_WIDTH,
    });
    cursorYRight = doc.y + px(2);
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
  const bottomRight = cursorYRight + INFO_ROW_LINE_HEIGHT;

  const bottomLeft = cursorY; // cursorY kiri sudah di posisi setelah baris info terakhir

  // Ambil sisi yang paling bawah (kiri biasanya lebih panjang karena
  // banyak baris info transaksi), lalu kembalikan sebagai posisi Y
  // aktual -- bukan estimasi.
  return Math.max(bottomLeft, bottomRight);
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

  // Urutan sesuai EJS: No, Nama Barang, Kode Barang, Qty, Harga, Diskon, Jumlah
  const cells: string[] = [
    String(rowOffset + index + 1),
    rowValues.namaBarang,
    rowValues?.kodeBarang ?? "-",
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
    .strokeColor(COLOR_BLACK)
    .moveTo(PADDING, lineY)
    .lineTo(PADDING + CONTENT_WIDTH, lineY)
    .stroke()
    .undash()
    .restore();

  return lineY;
}

/* ==========================================================
 * GAMBAR: RINGKASAN (Grand Total, Terbilang, Sisa Tagihan, Ongkir,
 * Uang Muka/Kembalian) hanya tampil di halaman terakhir.
 *
 * [FIX] Sebelumnya fungsi ini hanya menggambar 3 baris tetap (Grand
 * Total, Terbilang/Uang Muka, catatan/Kembalian), sehingga baris
 * "Sisa Tagihan" (khusus TEMPO) dan "Ongkir" (jika ada) dari invoice.ejs
 * tidak pernah muncul di PDF. Sekarang jumlah baris dinamis mengikuti
 * kondisi yang sama seperti EJS, dan fungsi mengembalikan posisi Y
 * aktual paling bawah (bukan asumsi 3 baris tetap) supaya tanda tangan
 * tidak menimpa/terlalu jauh dari ringkasan.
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

  /* ---------- Baris 1: Total Qty | "Grand Total" | nilai Grand Total ---------- */
  doc.font(FONT_REGULAR).fontSize(FS_BASE).fillColor(COLOR_BLACK);
  doc.text(String(summary.totalQty), colQtyX + CELL_PAD_X, rowY + px(5), {
    width: colQtyW - CELL_PAD_X * 2,
    align: "center",
  });

  doc.font(FONT_BOLD).fontSize(FS_SUMMARY_LABEL);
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

  /* ---------- Baris 2: Terbilang | Uang Muka/label pembayaran | nilai dibayar ---------- */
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

  const terbilangFullText = `Terbilang : ${summary.terbilangText}`;
  const terbilangTextWidth = terbilangWidth - CELL_PAD_X * 2;

  doc.font(FONT_REGULAR).fontSize(11);
  doc.text(terbilangFullText, PADDING + CELL_PAD_X, rowY + px(5), {
    width: terbilangTextWidth,
  });

  doc.font(FONT_BOLD).fontSize(FS_SUMMARY_LABEL);
  doc.text(labelBayar, colHargaX + CELL_PAD_X, rowY + px(5), {
    width: colHargaW - CELL_PAD_X * 2,
    align: "right",
  });

  // nilaiBayar juga class "font-grand-total" -> 18px bold, BUKAN ukuran default
  doc.font(FONT_BOLD).fontSize(FS_GRAND_TOTAL);
  doc.text(nilaiBayar, colJumlahX + CELL_PAD_X, rowY + px(4), {
    width: colJumlahW - CELL_PAD_X * 2,
    align: "right",
  });

  // [FIX] "Terbilang" bisa panjang & wrap ke lebih dari 1 baris, sementara
  // baris lain di sisi kanan (label/nilai bayar) selalu pendek/1 baris.
  // Sebelumnya rowY selalu maju dengan SUMMARY_ROW_HEIGHT tetap (28px),
  // sehingga saat terbilang wrap 2+ baris, baris berikutnya (Sisa
  // Tagihan/Ongkir/catatan) mulai digambar SEBELUM terbilang selesai ->
  // tertumpuk. Sekarang tinggi baris dihitung dari yang paling tinggi:
  // tinggi teks terbilang aktual vs SUMMARY_ROW_HEIGHT minimum.
  doc.font(FONT_REGULAR).fontSize(FS_BASE);
  const terbilangTextHeight = doc.heightOfString(terbilangFullText, {
    width: terbilangTextWidth,
  });
  const terbilangRowHeight = Math.max(
    SUMMARY_ROW_HEIGHT,
    px(5) + terbilangTextHeight + px(4),
  );

  rowY += terbilangRowHeight;

  /* ---------- Baris 3 (kondisional): "Sisa Tagihan" -- hanya jika TEMPO ---------- */
  // Menyamai EJS: <% if (payment.method === "TEMPO") { %> ... Sisa Tagihan ... <% } %>
  if (payment.method === "TEMPO") {
    doc.font(FONT_BOLD).fontSize(FS_SUMMARY_LABEL);
    doc.text("Sisa Tagihan", colHargaX + CELL_PAD_X, rowY + px(5), {
      width: colHargaW - CELL_PAD_X * 2,
      align: "right",
    });

    doc.font(FONT_BOLD).fontSize(FS_GRAND_TOTAL);
    doc.text(
      summary.sisaTagihan != null ? formatAngka(summary.sisaTagihan) : "-",
      colJumlahX + CELL_PAD_X,
      rowY + px(4),
      {
        width: colJumlahW - CELL_PAD_X * 2,
        align: "right",
      },
    );

    rowY += SUMMARY_ROW_HEIGHT;
  }

  /* ---------- Baris 4 (kondisional): "Ongkir" -- hanya jika > 0 ---------- */
  // Menyamai EJS: <% if (summary.ongkir > 0) { %> ... Ongkir ... <% } %>
  if (summary.ongkir && summary.ongkir > 0) {
    doc.font(FONT_BOLD).fontSize(FS_SUMMARY_LABEL);
    doc.text("Ongkir", colHargaX + CELL_PAD_X, rowY + px(5), {
      width: colHargaW - CELL_PAD_X * 2,
      align: "right",
    });

    doc.font(FONT_BOLD).fontSize(FS_GRAND_TOTAL);
    doc.text(
      formatAngka(summary.ongkir),
      colJumlahX + CELL_PAD_X,
      rowY + px(4),
      {
        width: colJumlahW - CELL_PAD_X * 2,
        align: "right",
      },
    );

    rowY += SUMMARY_ROW_HEIGHT;
  }

  /* ---------- Baris terakhir: catatan kecil | "Kembalian" (jika CASH) | nilai kembalian ---------- */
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
    doc.font(FONT_BOLD).fontSize(FS_SUMMARY_LABEL);
    doc.text("Kembalian", colHargaX + CELL_PAD_X, rowY + px(5), {
      width: colHargaW - CELL_PAD_X * 2,
      align: "right",
    });
    doc.font(FONT_BOLD).fontSize(FS_BASE);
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

    // label height + sign-space (65px) + .line margin-top (3px)
    const lineY =
      y +
      SIGNATURE_LABEL_HEIGHT +
      SIGNATURE_SPACE_HEIGHT +
      SIGNATURE_LINE_MARGIN_TOP;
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
 * GAMBAR: NOMOR HALAMAN
 * .page { position:absolute; right:40px; top:20px } .page p { font-size:12px }
 * ========================================================== */
function drawPageNumber(
  doc: PDFKit.PDFDocument,
  pageIndex: number,
  totalPages: number,
): void {
  doc.font(FONT_REGULAR).fontSize(FS_PAGE_NO).fillColor(COLOR_BLACK);
  const text = `Halaman ${pageIndex + 1}/${totalPages}`;
  const boxWidth = px(100);
  doc.text(text, PAGE_WIDTH - PAGE_NO_RIGHT - boxWidth, PAGE_NO_TOP, {
    width: boxWidth,
    align: "right",
  });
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
        const headerBottomY = drawHeader(doc, data);

        // Posisi awal tabel = posisi Y aktual paling bawah dari header,
        // ditambah jarak header-ke-tabel (margin-bottom header 10px
        // collapse dengan table margin-top 10px -> HEADER_TABLE_GAP).
        const tableStartY = headerBottomY + HEADER_TABLE_GAP;
        let y = drawTableHeader(doc, tableStartY);

        pageItems.forEach((item, i) => {
          y = drawTableRow(doc, y, item, rowOffset, i);
        });

        if (isLastPage) {
          y = drawSummarySeparator(doc, y);

          // drawSummaryRows sekarang mengembalikan posisi Y aktual
          // (jumlah baris bisa berbeda tergantung Sisa Tagihan/Ongkir),
          // jadi drawSignature otomatis mengikuti tanpa perlu offset manual.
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
