/**
 * invoiceBarangMasukPdfService.ts
 * Service untuk generate PDF dokumen "Barang Masuk" menggunakan PDFKit,
 * mereplikasi tampilan invoice-barang-masuk.ejs + invoice-barang-masuk.css.
 *
 * Ukuran halaman: 9.5in x 5.5in (sama seperti @page di CSS)
 * Konversi satuan: 1 css px = 0.75 pt (96px/inch -> 72pt/inch)
 */

import PDFDocument from "pdfkit";
import { paginate } from "./invoicePdf.service";

/* ==========================================================
 * TYPES
 * ========================================================== */
export interface InvoiceCompany {
  name: string;
  address: string;
  phone: string;
}

export interface BarangMasukMeta {
  kodeReferensi: string;
  tanggal: string | Date;
  author?: string | null;
}

export interface ProdukInfo {
  kode: string;
  nama: string;
  hargaBeli: number;
  isiPerBox: number;
}

export interface BarangMasukItem {
  produk: ProdukInfo;
  jumlahBox: number;
  jumlahStok: number;
}

export interface BarangMasukSummary {
  keterangan?: string | null;
  totalItem: number;
  totalNilai: number;
  terbilang?: string | null;
}

export interface InvoiceBarangMasukData {
  company: InvoiceCompany;
  meta: BarangMasukMeta;
  items: BarangMasukItem[];
  sumary: BarangMasukSummary; // nama field dipertahankan sesuai EJS asli ("sumary", bukan "summary")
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

const FS_BASE = px(12);
const FS_BRAND = px(28);
const FS_ADDR = px(10);
const FS_DOC_TITLE = px(18);
const FS_GRAND_TOTAL = px(14);
const FS_PAGE_NO = px(10);

// Header: kiri 55%, kanan 40%
const LEFT_HEADER_WIDTH = CONTENT_WIDTH * 0.55;
const RIGHT_HEADER_WIDTH = CONTENT_WIDTH * 0.4;
const HEADER_MARGIN_BOTTOM = px(10);

const INFO_LABEL_WIDTH = px(120);
const INFO_COLON_WIDTH = px(10);
const INFO_ROW_GAP = px(3); // .document-info gap: 3px
const INFO_ROW_LINE_HEIGHT = FS_BASE * 1.35; // .info-row p line-height: 1.35

// Kolom tabel (table-layout: fixed, lebar sesuai CSS)
const TABLE_COLUMNS: TableColumn[] = [
  { label: "No", pct: 5, align: "left" }, // .col-no tidak ada class center di <th>, tapi <td> pakai class="center"
  { label: "Kode Barang", pct: 14, align: "left" },
  { label: "Nama Barang", pct: 21, align: "left" },
  { label: "Harga Beli", pct: 13, align: "right" },
  { label: "Jumlah Box", pct: 10, align: "center" },
  { label: "Isi Per Box", pct: 10, align: "center" },
  { label: "Total Item", pct: 10, align: "center" },
  { label: "Total Nilai", pct: 17, align: "right" },
];
// Data td "No" pakai class="center" walau <th> col-no tidak eksplisit center di HTML.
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

const TABLE_MARGIN_TOP = px(8);
const THEAD_HEIGHT = px(30);
const TABLE_ROW_HEIGHT = px(24);
const CELL_PAD_X = px(4);

// Summary
const SUMMARY_SEPARATOR_HEIGHT = px(4);
const SUMMARY_ROW_PAD_Y = px(3);
const SUMMARY_ROW_TEXT_HEIGHT = FS_BASE * 1.35;
const SUMMARY_ROW_HEIGHT = SUMMARY_ROW_PAD_Y * 2 + SUMMARY_ROW_TEXT_HEIGHT;
const SUMMARY_LABEL_PAD_RIGHT = px(10);

const GRAND_TOTAL_PAD_TOP = px(6);
const GRAND_TOTAL_PAD_BOTTOM = px(3);
const GRAND_TOTAL_ROW_HEIGHT =
  GRAND_TOTAL_PAD_TOP + GRAND_TOTAL_PAD_BOTTOM + FS_GRAND_TOTAL * 1.2;

// Bottom section (signature)
const BOTTOM_SECTION_MARGIN_TOP = px(20); // hasil collapsing bottom-section(10px) & signature(20px)
const SIGNATURE_BOX_WIDTH = px(200);
const SIGNATURE_SPACE_HEIGHT = px(65);
const SIGNATURE_LABEL_HEIGHT = px(14);

/**
 * PENTING: nilai maxRows & lastPageMaxRows di bawah ini PERKIRAAN.
 * Sesuaikan dengan nilai paginate() yang sudah Anda uji cocok di controller Anda.
 */
const ROWS_PER_PAGE = 12;
const ROWS_LAST_PAGE = 5;

/* ==========================================================
 * HELPER FORMAT
 * ========================================================== */
export function formatRupiah(num: number | null | undefined): string {
  if (num === null || num === undefined || Number.isNaN(Number(num)))
    return "-";
  return `Rp${Number(num).toLocaleString("id-ID")}`;
}

export function formatAngka(num: number | null | undefined): string {
  if (num === null || num === undefined || Number.isNaN(Number(num)))
    return "-";
  return Number(num).toLocaleString("id-ID");
}

export function formatTanggalPanjang(date: string | Date): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function paginateItems(items: BarangMasukItem[]): BarangMasukItem[][] {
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
 * GAMBAR: SATU INFO ROW (label : value)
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
  doc.font(FONT_BOLD).fontSize(FS_BASE).fillColor(COLOR_BLACK);
  doc.text(label, x, y, { width: labelWidth, lineBreak: false });

  doc.font(FONT_REGULAR).fontSize(FS_BASE);
  doc.text(":", x + labelWidth, y, {
    width: INFO_COLON_WIDTH,
    align: "center",
    lineBreak: false,
  });

  doc.font(boldValue ? FONT_BOLD : FONT_REGULAR);
  doc.text(value, x + labelWidth + INFO_COLON_WIDTH, y, {
    width: rowWidth - labelWidth - INFO_COLON_WIDTH,
    lineBreak: true,
  });
}

function drawInfoColumn(
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  rows: InfoRowSpec[],
  labelWidth: number,
  colWidth: number,
): number {
  let cursorY = y;
  rows.forEach((row, i) => {
    drawInfoRow(
      doc,
      x,
      cursorY,
      row.label,
      row.value,
      labelWidth,
      colWidth,
      row.bold,
    );
    cursorY += INFO_ROW_LINE_HEIGHT;
    if (i < rows.length - 1) cursorY += INFO_ROW_GAP;
  });
  return cursorY - y;
}

/* ==========================================================
 * GAMBAR: HEADER
 * ========================================================== */
function drawHeader(
  doc: PDFKit.PDFDocument,
  data: InvoiceBarangMasukData,
): number {
  const { company, meta } = data;

  const x0 = PADDING;
  const y0 = PADDING;

  /* ---------- KIRI (55%) ---------- */
  let cursorY = y0;

  doc.font(FONT_BOLD).fontSize(FS_BRAND).fillColor(COLOR_BLACK);
  doc.text(company.name, x0, cursorY, { width: LEFT_HEADER_WIDTH, lineGap: 0 });
  cursorY += FS_BRAND * 1.05;

  cursorY += px(5); // .address margin-top: 5px
  doc.font(FONT_REGULAR).fontSize(FS_ADDR);
  doc.text(company.address, x0, cursorY, { width: LEFT_HEADER_WIDTH });
  cursorY = doc.y;

  cursorY += px(1); // .phone margin-top: 1px
  doc.text(`Telp : ${company.phone}`, x0, cursorY, {
    width: LEFT_HEADER_WIDTH,
  });
  cursorY = doc.y;

  cursorY += px(15); // .document-info margin-top: 15px

  const infoRows: InfoRowSpec[] = [
    { label: "Kode Referensi", value: meta.kodeReferensi, bold: true },
    { label: "Tanggal", value: formatTanggalPanjang(meta.tanggal) },
    { label: "Dibuat Oleh", value: meta.author || "-" },
  ];

  const infoHeight = drawInfoColumn(
    doc,
    x0,
    cursorY,
    infoRows,
    INFO_LABEL_WIDTH,
    LEFT_HEADER_WIDTH,
  );
  const leftBottomY = cursorY + infoHeight;

  /* ---------- KANAN (40%, konten di-center) ---------- */
  const xRight = PADDING + CONTENT_WIDTH - RIGHT_HEADER_WIDTH;
  const titleY = y0 + px(1); // .document-title margin-top: 1px

  doc.font(FONT_BOLD).fontSize(FS_DOC_TITLE).fillColor(COLOR_BLACK);
  doc.text("Barang Masuk", xRight, titleY, {
    width: RIGHT_HEADER_WIDTH,
    align: "center",
  });
  const rightBottomY = doc.y;

  return Math.max(leftBottomY, rightBottomY);
}

/* ==========================================================
 * GAMBAR: TABEL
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
  item: BarangMasukItem,
  rowOffset: number,
  index: number,
): number {
  doc.font(FONT_REGULAR).fontSize(FS_BASE).fillColor(COLOR_BLACK);

  const totalNilaiBaris =
    Number(item.produk.hargaBeli) * Number(item.jumlahStok);

  const cells: string[] = [
    String(rowOffset + index + 1),
    item.produk.kode,
    item.produk.nama,
    formatRupiah(item.produk.hargaBeli),
    formatAngka(item.jumlahBox),
    formatAngka(item.produk.isiPerBox),
    formatAngka(item.jumlahStok),
    formatRupiah(totalNilaiBaris),
  ];

  cells.forEach((val, i) => {
    const x = getColumnX(i);
    const w = getColumnWidth(i);
    doc.text(val, x + CELL_PAD_X, y + px(5), {
      width: w - CELL_PAD_X * 2,
      align: BODY_COLUMN_ALIGN[i],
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
 * GAMBAR: BARIS RINGKASAN (hanya halaman terakhir)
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

/**
 * Baris ringkasan generik: kolom kiri (colspan 1-6, konten bebas via drawLeftContent)
 * + kolom label & value (2 kolom terakhir tabel).
 */
function drawSummaryRow(
  doc: PDFKit.PDFDocument,
  y: number,
  label: string,
  value: string,
  drawLeftContent: (x: number, y: number, width: number) => void,
): number {
  const leftX = PADDING;
  const leftWidth = getColumnX(6) - PADDING; // gabungan kolom 0..5 (colspan 6)
  const labelX = getColumnX(6);
  const labelWidth = getColumnWidth(6);
  const valueX = getColumnX(7);
  const valueWidth = getColumnWidth(7);

  const textY = y + SUMMARY_ROW_PAD_Y;

  drawLeftContent(leftX + CELL_PAD_X, textY, leftWidth - CELL_PAD_X * 2);

  doc.font(FONT_BOLD).fontSize(FS_BASE).fillColor(COLOR_BLACK);
  doc.text(label, labelX, textY, {
    width: labelWidth - SUMMARY_LABEL_PAD_RIGHT,
    align: "right",
  });

  doc.text(value, valueX + CELL_PAD_X, textY, {
    width: valueWidth - CELL_PAD_X * 2,
    align: "right",
  });

  return y + SUMMARY_ROW_HEIGHT;
}

function drawGrandTotalRow(
  doc: PDFKit.PDFDocument,
  y: number,
  value: string,
): number {
  const labelX = getColumnX(5); // colspan="2" (kolom Isi Per Box + Total Item digabung)
  const labelWidth = getColumnWidth(5) + getColumnWidth(6);
  const valueX = getColumnX(7);
  const valueWidth = getColumnWidth(7);

  const textY = y + GRAND_TOTAL_PAD_TOP;

  doc.font(FONT_BOLD).fontSize(FS_GRAND_TOTAL).fillColor(COLOR_BLACK);
  doc.text("GRAND TOTAL", labelX, textY, {
    width: labelWidth - SUMMARY_LABEL_PAD_RIGHT,
    align: "right",
  });

  doc.text(value, valueX + CELL_PAD_X, textY, {
    width: valueWidth - CELL_PAD_X * 2,
    align: "right",
  });

  return y + GRAND_TOTAL_ROW_HEIGHT;
}

/* ==========================================================
 * GAMBAR: TANDA TANGAN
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
 * GAMBAR: NOMOR HALAMAN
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
export function invoiceBarangMasukPdf(
  data: InvoiceBarangMasukData,
): Promise<Buffer> {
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
        const tableStartY =
          headerBottomY + HEADER_MARGIN_BOTTOM + TABLE_MARGIN_TOP;

        let y = drawTableHeader(doc, tableStartY);

        pageItems.forEach((item, i) => {
          y = drawTableRow(doc, y, item, rowOffset, i);
        });

        if (isLastPage) {
          const { sumary } = data;

          y = drawSummarySeparator(doc, y);

          y = drawSummaryRow(
            doc,
            y,
            "Total Item",
            formatAngka(sumary.totalItem),
            (x, textY, width) => {
              doc.font(FONT_BOLD).fontSize(FS_BASE).fillColor(COLOR_BLACK);
              doc.text("Keterangan : ", x, textY, {
                width,
                continued: true,
                lineBreak: false,
              });
              doc.font(FONT_REGULAR);
              doc.text(sumary.keterangan || "-", { width, lineBreak: false });
            },
          );

          y = drawSummaryRow(
            doc,
            y,
            "Total Nilai",
            formatRupiah(sumary.totalNilai),
            (x, textY, width) => {
              if (sumary.terbilang) {
                doc.font(FONT_ITALIC).fontSize(FS_BASE).fillColor(COLOR_BLACK);
                doc.text(`Terbilang : ${sumary.terbilang}`, x, textY, {
                  width,
                });
              }
            },
          );

          y = drawGrandTotalRow(doc, y, formatRupiah(sumary.totalNilai));

          drawSignature(doc, y + BOTTOM_SECTION_MARGIN_TOP);
        }

        drawPageNumber(doc, pageIndex, totalPages);
      });

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}
