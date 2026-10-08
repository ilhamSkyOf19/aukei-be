// services/pdf/statistikDashboard.service.ts

import PDFDocument from "pdfkit";
import {
  ResponseChartType,
  ResponseStatistikTopPelangganWithMetaType,
  ResponseStatistikTopProdukWithMetaType,
  ResponseStatistikWithPersentaseType,
  StatistikTrendType,
} from "../models/statistik.model";
import { formatPhoneNumber } from "../helpers/helpers";
import { formatAngka, formatRupiah } from "../helpers/currency";

// ==================== TYPES ====================
// Struktur longgar & generic supaya mudah dipakai ulang untuk chart/section lain.

interface ChartPoint {
  date: string;
  value: number;
}

interface MetodePembayaranItem {
  label: string;
  value: number;
  persentase: number;
}

interface TopProdukItem {
  id: number;
  nama: string;
  kode: string;
  kategori: string;
  totalTerjual: number;
  totalOmzet: number;
  value: number; // persentase kontribusi
}

interface TopPelangganItem {
  id: number;
  nama: string;
  noWa: string;
  isActive: boolean;
  totalTransaksi: number;
  totalNilaiTransaksi: number;
}

interface StatistikDashboardPayload {
  statistik: ResponseStatistikWithPersentaseType;
  chartOmzet?: ResponseChartType[];
  chartModal?: ResponseChartType[];
  chartLaba?: ResponseChartType[];
  chartKasMasuk?: ResponseChartType[];
  chartKerugian?: ResponseChartType[];
  chartProdukTerjual?: ChartPoint[];
  chartItemTerjual?: ChartPoint[];
  chartBarangRusak?: ChartPoint[];
  chartBarangHilang?: ChartPoint[];
  metodePembayaran?: MetodePembayaranItem[];
  topProduk?: ResponseStatistikTopProdukWithMetaType;
  topPelanggan?: ResponseStatistikTopPelangganWithMetaType;
  startDate: Date;
  endDate: Date;
}

// ==================== KONFIGURASI DESAIN ====================
const COLORS = {
  primary: "#1E3A5F",
  accent: "#2563EB",
  textDark: "#1F2937",
  textMuted: "#374151",
  border: "#E5E7EB",
  bgLight: "#F3F4F6",
  bgCard: "#F8FAFC",
  success: "#16A34A",
  successBg: "#DCFCE7",
  danger: "#DC2626",
  dangerBg: "#FEE2E2",
  warning: "#D97706",
  warningBg: "#FEF3C7",
  white: "#FFFFFF",
  chartLine: "#2563EB",
  chartFill: "#DBEAFE",
  chartBarA: "#2563EB",
  chartBarB: "#93C5FD",
  chartBarC: "#1E3A5F",
  chartBarD: "#D97706",
};

const PAGE_MARGIN_TOP = 30;
const PAGE_MARGIN_BOTTOM = 30;
const PAGE_MARGIN_LEFT = 30;
const PAGE_MARGIN_RIGHT = 30;
const A4_WIDTH = 595.28;
const A4_HEIGHT = 841.89;
const CONTENT_WIDTH = A4_WIDTH - PAGE_MARGIN_LEFT - PAGE_MARGIN_RIGHT;

// Konfigurasi label & format untuk tiap key statistik.
// Tambah/kurangi item di sini kalau mau ubah kartu KPI mana yang tampil.
type KpiFormat = "rupiah" | "angka" | "persen";

const KPI_UTAMA: {
  key: keyof ResponseStatistikWithPersentaseType;
  label: string;
  format: KpiFormat;
}[] = [
  { key: "totalKasMasuk", label: "Kas Masuk", format: "rupiah" },
  { key: "totalOmzetSelesai", label: "Omzet Selesai", format: "rupiah" },
  { key: "totalTransaksiSelesai", label: "Transaksi Selesai", format: "angka" },
  {
    key: "rataRataTransaksiSelesai",
    label: "Rata-rata / Transaksi",
    format: "rupiah",
  },
  { key: "totalModalSelesai", label: "Modal", format: "rupiah" },
  { key: "totalLabaSelesai", label: "Laba", format: "rupiah" },
  { key: "totalPiutang", label: "Piutang", format: "rupiah" },
  { key: "totalProdukTerjual", label: "Produk Terjual", format: "angka" },
  { key: "totalItemTerjual", label: "Item Terjual", format: "angka" },
];

const KPI_BOOKING: {
  key: keyof ResponseStatistikWithPersentaseType;
  label: string;
  format: KpiFormat;
}[] = [
  { key: "totalBookingAktif", label: "Booking Aktif", format: "angka" },
  {
    key: "totalPotensiOmzetBooking",
    label: "Potensi Omzet Booking",
    format: "rupiah",
  },
  { key: "totalDpBooking", label: "DP Booking", format: "rupiah" },
  {
    key: "totalSisaTagihanBooking",
    label: "Sisa Tagihan Booking",
    format: "rupiah",
  },
  { key: "totalProdukBooking", label: "Produk Booking", format: "angka" },
  { key: "totalItemBooking", label: "Item Booking", format: "angka" },
  { key: "totalKerugian", label: "Kerugian", format: "rupiah" },
  { key: "totalBarangRusak", label: "Barang Rusak", format: "angka" },
  { key: "totalBarangHilang", label: "Barang Hilang", format: "angka" },
  { key: "totalRefund", label: "Refund", format: "rupiah" },
];

// ==================== HELPER FORMAT & UTIL ====================

function formatKpiValue(value: number, format: KpiFormat): string {
  if (format === "rupiah") return formatRupiah(value);
  if (format === "persen") return `${formatAngka(value)}%`;
  return formatAngka(value);
}

// ganti getTrendStyle: hilangkan properti "icon" berbasis karakter font,
// cukup return warna saja, segitiga digambar manual di drawKpiGrid
function getTrendColor(trend: "up" | "down" | "same"): string {
  switch (trend) {
    case "up":
      return COLORS.success;
    case "down":
      return COLORS.danger;
    default:
      return COLORS.textMuted;
  }
}

// helper baru: gambar segitiga kecil naik/turun/datar sebagai vector shape,
// bukan karakter font, supaya tidak bergantung pada dukungan glyph unicode
function drawTrendTriangle(
  doc: PDFKit.PDFDocument,
  trend: "up" | "down" | "same",
  x: number,
  y: number,
  size: number,
  color: string,
) {
  if (trend === "same") {
    // garis datar kecil
    doc
      .moveTo(x, y + size / 2)
      .lineTo(x + size, y + size / 2)
      .strokeColor(color)
      .lineWidth(1.5)
      .stroke();
    return;
  }

  doc.save();
  doc.fillColor(color);

  if (trend === "up") {
    doc
      .moveTo(x + size / 2, y)
      .lineTo(x + size, y + size)
      .lineTo(x, y + size)
      .closePath()
      .fill();
  } else {
    doc
      .moveTo(x, y)
      .lineTo(x + size, y)
      .lineTo(x + size / 2, y + size)
      .closePath()
      .fill();
  }

  doc.restore();
}

// Cek sisa ruang di halaman; kalau tidak cukup, pindah halaman baru.
function ensureSpace(doc: PDFKit.PDFDocument, neededHeight: number) {
  const bottomLimit = A4_HEIGHT - PAGE_MARGIN_BOTTOM - 40; // sisakan ruang footer
  if (doc.y + neededHeight > bottomLimit) {
    doc.addPage();
    doc.y = PAGE_MARGIN_TOP;
  }
}

function drawSectionTitle(
  doc: PDFKit.PDFDocument,
  title: string,
  followingContentHeight: number = 0,
) {
  const titleHeight = 30;
  ensureSpace(doc, titleHeight + followingContentHeight);

  doc
    .fontSize(12)
    .font("Helvetica-Bold")
    .fillColor(COLORS.textDark)
    .text(title, PAGE_MARGIN_LEFT, doc.y);
  doc.moveDown(0.5);
}

// ==================== MAIN SERVICE ====================

/**
 * Generate PDF statistik dashboard.
 * Contoh pemakaian di controller:
 *   const doc = generateStatistikDashboardPDF(payload);
 *   res.setHeader("Content-Type", "application/pdf");
 *   doc.pipe(res);
 *   doc.end();
 */
export function generateStatistikDashboardPDF(
  payload: StatistikDashboardPayload,
): PDFKit.PDFDocument {
  const doc = new PDFDocument({
    size: "A4",
    margins: {
      top: PAGE_MARGIN_TOP,
      bottom: PAGE_MARGIN_BOTTOM,
      left: PAGE_MARGIN_LEFT,
      right: PAGE_MARGIN_RIGHT,
    },
    bufferPages: true,
    info: { Title: "Statistik Dashboard", Author: "Sistem Kasir" },
  });

  drawHeader(doc, payload.startDate, payload.endDate);

  drawSectionTitle(doc, "Ringkasan Utama");
  drawKpiGrid(doc, payload.statistik, KPI_UTAMA);

  drawSectionTitle(doc, "Booking & Lainnya");
  drawKpiGrid(doc, payload.statistik, KPI_BOOKING);

  // ==================== CHART TREND (LINE CHART, format rupiah) ====================
  if (payload.chartOmzet && payload.chartOmzet.length > 0) {
    drawSectionTitle(
      doc,
      "Tren Omzet",
      getChartHeight(payload.chartOmzet) + 50,
    );
    drawLineChart(doc, payload.chartOmzet, { valueFormat: "rupiah" });
  }

  if (payload.chartModal && payload.chartModal.length > 0) {
    drawSectionTitle(
      doc,
      "Tren Modal",
      getChartHeight(payload.chartModal) + 50,
    );
    drawLineChart(doc, payload.chartModal, { valueFormat: "rupiah" });
  }

  if (payload.chartLaba && payload.chartLaba.length > 0) {
    drawSectionTitle(doc, "Tren Laba", getChartHeight(payload.chartLaba) + 50);
    drawLineChart(doc, payload.chartLaba, { valueFormat: "rupiah" });
  }

  if (payload.chartKasMasuk && payload.chartKasMasuk.length > 0) {
    drawSectionTitle(
      doc,
      "Tren Kas Masuk",
      getChartHeight(payload.chartKasMasuk) + 50,
    );
    drawLineChart(doc, payload.chartKasMasuk, { valueFormat: "rupiah" });
  }

  if (payload.chartKerugian && payload.chartKerugian.length > 0) {
    drawSectionTitle(
      doc,
      "Tren Kerugian",
      getChartHeight(payload.chartKerugian) + 50,
    );
    drawLineChart(doc, payload.chartKerugian, { valueFormat: "rupiah" });
  }
  // ==================== CHART TREND (BAR CHART, format angka) ====================

  if (payload.chartProdukTerjual && payload.chartProdukTerjual.length > 0) {
    drawSectionTitle(doc, "Tren Produk Terjual", 140 + 50);
    drawBarChart(doc, payload.chartProdukTerjual, { valueFormat: "angka" });
  }

  if (payload.chartItemTerjual && payload.chartItemTerjual.length > 0) {
    drawSectionTitle(doc, "Tren Item Terjual", 140 + 50);
    drawBarChart(doc, payload.chartItemTerjual, { valueFormat: "angka" });
  }

  if (payload.chartBarangRusak && payload.chartBarangRusak.length > 0) {
    drawSectionTitle(doc, "Tren Barang Rusak", 140 + 50);
    drawBarChart(doc, payload.chartBarangRusak, { valueFormat: "angka" });
  }

  if (payload.chartBarangHilang && payload.chartBarangHilang.length > 0) {
    drawSectionTitle(doc, "Tren Barang Hilang", 140 + 50);
    drawBarChart(doc, payload.chartBarangHilang, { valueFormat: "angka" });
  }

  // ==================== METODE PEMBAYARAN & TOP LIST ====================

  if (payload.metodePembayaran && payload.metodePembayaran.length > 0) {
    drawSectionTitle(
      doc,
      "Metode Pembayaran",
      payload.metodePembayaran.length * 26 + 10,
    );
    drawHorizontalBarChart(doc, payload.metodePembayaran);
  }

  if (payload.topProduk && payload.topProduk.data.length > 0) {
    drawSectionTitle(
      doc,
      "Produk Terlaris",
      payload.topProduk.data.length * 32 + 10,
    );
    drawTopProdukList(doc, payload.topProduk);
  }

  if (payload.topPelanggan && payload.topPelanggan.data.length > 0) {
    drawSectionTitle(
      doc,
      "Pelanggan Teratas",
      payload.topPelanggan.data.length * 30 + 10,
    );
    drawTopPelangganList(doc, payload.topPelanggan.data);
  }

  drawFooterAllPages(doc);

  return doc;
}

// ==================== SECTION: HEADER ====================

function drawHeader(doc: PDFKit.PDFDocument, startDate: Date, endDate: Date) {
  doc.rect(0, 0, doc.page.width, 95).fill(COLORS.primary);

  // Judul
  doc
    .fillColor(COLORS.white)
    .fontSize(18)
    .font("Helvetica-Bold")
    .text("Laporan Statistik Dashboard", PAGE_MARGIN_LEFT, 20);

  // Branding AUKEI di kanan
  doc
    .fillColor(COLORS.white)
    .fontSize(16)
    .font("Helvetica-Bold")
    .text("AUKEI", doc.page.width - PAGE_MARGIN_RIGHT - 100, 21, {
      width: 100,
      align: "right",
      lineBreak: false,
    });

  // Waktu cetak
  doc
    .fontSize(9)
    .font("Helvetica")
    .fillColor("#CBD5E1")
    .text(
      `Dicetak pada ${new Date().toLocaleString("id-ID", {
        day: "2-digit",
        month: "long",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })}`,
      PAGE_MARGIN_LEFT,
      45,
    );

  // Periode laporan
  doc
    .fontSize(9)
    .font("Helvetica-Bold")
    .fillColor(COLORS.white)
    .text(
      `Periode: ${startDate.toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "long",
        year: "numeric",
      })} - ${endDate.toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "long",
        year: "numeric",
      })}`,
      PAGE_MARGIN_LEFT,
      61,
    );

  doc.y = 115;
  doc.fillColor(COLORS.textDark);
}

// ==================== SECTION: KPI GRID (REUSABLE) ====================

function drawKpiGrid(
  doc: PDFKit.PDFDocument,
  statistik: ResponseStatistikWithPersentaseType,
  config: {
    key: keyof ResponseStatistikWithPersentaseType;
    label: string;
    format: KpiFormat;
  }[],
) {
  const perRow = 3;
  const gap = 8;
  const cardW = (CONTENT_WIDTH - gap * (perRow - 1)) / perRow;
  const cardH = 48;
  const rows = Math.ceil(config.length / perRow);

  ensureSpace(doc, rows * (cardH + gap));

  const startY = doc.y;

  config.forEach((cfg, i) => {
    const item = statistik[cfg.key];
    if (!item) return;

    const row = Math.floor(i / perRow);
    const col = i % perRow;
    const x = PAGE_MARGIN_LEFT + col * (cardW + gap);
    const y = startY + row * (cardH + gap);

    doc.roundedRect(x, y, cardW, cardH, 5).fill(COLORS.bgLight);
    doc.rect(x, y, 3, cardH).fill(COLORS.accent);

    doc
      .fillColor(COLORS.textMuted)
      .fontSize(7)
      .font("Helvetica")
      .text(cfg.label.toUpperCase(), x + 10, y + 8, { width: cardW - 45 });

    doc
      .fillColor(COLORS.primary)
      .fontSize(11)
      .font("Helvetica-Bold")
      .text(formatKpiValue(item.total, cfg.format), x + 10, y + 22, {
        width: cardW - 45,
      });

    // --- bagian trend, diletakkan di kanan-atas card dengan padding aman ---
    const trendColor = getTrendColor(item.trend);
    const trendText = `${formatAngka(item.persentase)}%`;
    const trendPaddingRight = 10; // jarak aman dari tepi kanan card
    const triangleSize = 6;

    doc.fontSize(8).font("Helvetica-Bold");
    const trendTextWidth = doc.widthOfString(trendText);
    const trendBlockWidth = triangleSize + 3 + trendTextWidth;

    const trendX = x + cardW - trendPaddingRight - trendBlockWidth;
    const trendY = y + 9;

    drawTrendTriangle(
      doc,
      item.trend,
      trendX,
      trendY + 1,
      triangleSize,
      trendColor,
    );

    doc
      .fillColor(trendColor)
      .fontSize(8)
      .font("Helvetica-Bold")
      .text(trendText, trendX + triangleSize + 3, trendY, {
        width: trendTextWidth + 2,
        lineBreak: false,
      });
  });

  doc.y = startY + rows * (cardH + gap) + 12;
}

// ==================== SECTION: LINE CHART (REUSABLE) ====================
function getChartHeight(data: ChartPoint[], baseHeight: number = 140): number {
  const hasNegative = data.some((d) => d.value < 0);
  return hasNegative ? baseHeight + 50 : baseHeight; // +50 khusus chart yang ada nilai minus
}

function drawLineChart(
  doc: PDFKit.PDFDocument,
  data: ChartPoint[],
  options: {
    valueFormat: "rupiah" | "angka";
    height?: number;
    labelEvery?: number;
  },
) {
  const baseHeight = options.height ?? 140;
  const chartHeight = getChartHeight(data, baseHeight); // <-- otomatis lebih tinggi kalau ada nilai negatif
  const chartW = CONTENT_WIDTH - 60;
  const chartX = PAGE_MARGIN_LEFT + 55;
  const axisLabelEvery = options.labelEvery ?? Math.ceil(data.length / 8);

  ensureSpace(doc, chartHeight + 50);
  const chartY = doc.y;

  const rawMax = Math.max(...data.map((d) => d.value), 0);
  const rawMin = Math.min(...data.map((d) => d.value), 0);
  const range = rawMax - rawMin || 1;
  const maxValue = rawMax;
  const minValue = rawMin;
  const hasNegative = minValue < 0;

  const valueToY = (value: number) =>
    chartY + chartHeight - ((value - minValue) / range) * chartHeight;

  const zeroY = valueToY(0);
  const gridLines = 4;

  // jarak minimum antara grid label dan label "Rp 0" supaya tidak tabrakan
  const MIN_LABEL_GAP = 10;

  for (let i = 0; i <= gridLines; i++) {
    const value = maxValue - (range / gridLines) * i;
    const y = valueToY(value);

    // skip grid line yang terlalu dekat dengan garis nol, biar tidak tabrakan
    // dengan label "Rp 0" yang akan digambar terpisah nanti
    const tooCloseToZero = hasNegative && Math.abs(y - zeroY) < MIN_LABEL_GAP;

    doc
      .moveTo(chartX, y)
      .lineTo(chartX + chartW, y)
      .strokeColor(COLORS.border)
      .lineWidth(0.5)
      .stroke();

    if (tooCloseToZero) continue; // label-nya dilewati, garis grid tetap digambar tipis

    doc
      .fontSize(6.5)
      .font("Helvetica")
      .fillColor(COLORS.textMuted)
      .text(
        options.valueFormat === "rupiah"
          ? formatRupiah(value)
          : formatAngka(Math.round(value)),
        PAGE_MARGIN_LEFT,
        y - 3,
        { width: 50, align: "right" },
      );
  }

  // garis + label baseline nol
  if (hasNegative) {
    doc
      .moveTo(chartX, zeroY)
      .lineTo(chartX + chartW, zeroY)
      .strokeColor(COLORS.textMuted)
      .lineWidth(0.8)
      .stroke();

    const zeroLabel =
      options.valueFormat === "rupiah" ? formatRupiah(0) : formatAngka(0);
    doc
      .fontSize(6.5)
      .font("Helvetica-Bold")
      .fillColor(COLORS.textDark)
      .text(zeroLabel, PAGE_MARGIN_LEFT, zeroY - 3, {
        width: 50,
        align: "right",
      });
  }

  const stepX = chartW / (data.length - 1 || 1);
  const points = data.map((d, i) => ({
    x: chartX + i * stepX,
    y: valueToY(d.value),
  }));

  const baselineY = zeroY;
  const areaPath = doc
    .moveTo(points[0].x, baselineY)
    .lineTo(points[0].x, points[0].y);
  points.slice(1).forEach((p) => areaPath.lineTo(p.x, p.y));
  areaPath.lineTo(points[points.length - 1].x, baselineY).closePath();
  areaPath.fillOpacity(0.4).fill(COLORS.chartFill).fillOpacity(1);

  doc.moveTo(points[0].x, points[0].y);
  points.slice(1).forEach((p) => doc.lineTo(p.x, p.y));
  doc.strokeColor(COLORS.chartLine).lineWidth(1.5).stroke();

  points.forEach((p) => {
    doc.circle(p.x, p.y, 2).fill(COLORS.chartLine);
  });

  data.forEach((d, i) => {
    if (i % axisLabelEvery !== 0 && i !== data.length - 1) return;
    doc
      .fontSize(6.5)
      .font("Helvetica")
      .fillColor(COLORS.textMuted)
      .text(d.date, points[i].x - 12, chartY + chartHeight + 4, {
        width: 24,
        align: "center",
      });
  });

  doc.y = chartY + chartHeight + 20;
}

// ==================== SECTION: BAR CHART (REUSABLE) ====================

function drawBarChart(
  doc: PDFKit.PDFDocument,
  data: ChartPoint[],
  options: {
    valueFormat: "rupiah" | "angka";
    height?: number;
    labelEvery?: number;
  },
) {
  const chartHeight = options.height ?? 140;
  const chartW = CONTENT_WIDTH - 60;
  const chartX = PAGE_MARGIN_LEFT + 55;
  const axisLabelEvery = options.labelEvery ?? Math.ceil(data.length / 8);

  ensureSpace(doc, chartHeight + 50);
  const chartY = doc.y;

  const maxValue = Math.max(...data.map((d) => d.value), 1);
  const gridLines = 4;

  for (let i = 0; i <= gridLines; i++) {
    const y = chartY + (chartHeight / gridLines) * i;
    const value = maxValue - (maxValue / gridLines) * i;

    doc
      .moveTo(chartX, y)
      .lineTo(chartX + chartW, y)
      .strokeColor(COLORS.border)
      .lineWidth(0.5)
      .stroke();

    doc
      .fontSize(6.5)
      .font("Helvetica")
      .fillColor(COLORS.textMuted)
      .text(
        options.valueFormat === "rupiah"
          ? formatRupiah(value)
          : formatAngka(Math.round(value)),
        PAGE_MARGIN_LEFT,
        y - 3,
        { width: 50, align: "right" },
      );
  }

  const barGap = 3;
  const barW = chartW / data.length - barGap;

  data.forEach((d, i) => {
    const barH = (d.value / maxValue) * chartHeight;
    const x = chartX + i * (chartW / data.length) + barGap / 2;
    const y = chartY + chartHeight - barH;

    doc.rect(x, y, barW, barH).fill(COLORS.chartBarA);

    if (i % axisLabelEvery === 0 || i === data.length - 1) {
      doc
        .fontSize(6.5)
        .font("Helvetica")
        .fillColor(COLORS.textMuted)
        .text(d.date, x - 10, chartY + chartHeight + 4, {
          width: barW + 20,
          align: "center",
        });
    }
  });

  doc.y = chartY + chartHeight + 20;
}

// ==================== SECTION: HORIZONTAL BAR CHART (METODE PEMBAYARAN, dll) ====================

function drawHorizontalBarChart(
  doc: PDFKit.PDFDocument,
  data: MetodePembayaranItem[],
) {
  const rowHeight = 26;
  const barMaxWidth = CONTENT_WIDTH - 140; // sisakan ruang label kiri & angka kanan
  const barX = PAGE_MARGIN_LEFT + 90;
  const barColors = [
    COLORS.chartBarA,
    COLORS.chartBarB,
    COLORS.chartBarC,
    COLORS.chartBarD,
  ];

  ensureSpace(doc, data.length * rowHeight + 10);
  const startY = doc.y;

  const maxValue = Math.max(...data.map((d) => d.value), 1);

  data.forEach((item, i) => {
    const y = startY + i * rowHeight;
    const barW = (item.value / maxValue) * barMaxWidth;
    const color = barColors[i % barColors.length];

    doc
      .fontSize(8.5)
      .font("Helvetica-Bold")
      .fillColor(COLORS.textDark)
      .text(item.label, PAGE_MARGIN_LEFT, y + 6, { width: 80 });

    doc.roundedRect(barX, y + 4, barMaxWidth, 12, 3).fill(COLORS.bgLight);
    doc.roundedRect(barX, y + 4, Math.max(barW, 2), 12, 3).fill(color);

    doc
      .fontSize(8)
      .font("Helvetica-Bold")
      .fillColor(COLORS.textMuted)
      .text(
        `${formatAngka(item.value)}x (${formatAngka(item.persentase)}%)`,
        barX + barMaxWidth + 6,
        y + 6,
        { width: 50 },
      );
  });

  doc.y = startY + data.length * rowHeight + 12;
}

// ==================== SECTION: TOP PRODUK ====================

function drawTopProdukList(
  doc: PDFKit.PDFDocument,
  produk: Pick<ResponseStatistikTopProdukWithMetaType, "data">,
) {
  const rowHeight = 32;
  ensureSpace(doc, produk.data.length * rowHeight + 10);
  const startY = doc.y;

  produk.data.forEach((p, i) => {
    const y = startY + i * rowHeight;
    const isEven = i % 2 === 0;

    if (isEven)
      doc
        .rect(PAGE_MARGIN_LEFT, y, CONTENT_WIDTH, rowHeight)
        .fill(COLORS.bgCard);

    // rank badge
    doc
      .circle(PAGE_MARGIN_LEFT + 14, y + rowHeight / 2, 10)
      .fill(COLORS.primary);
    doc
      .fontSize(8)
      .font("Helvetica-Bold")
      .fillColor(COLORS.white)
      .text(String(i + 1), PAGE_MARGIN_LEFT + 4, y + rowHeight / 2 - 4, {
        width: 20,
        align: "center",
      });

    doc
      .fontSize(9)
      .font("Helvetica-Bold")
      .fillColor(COLORS.textDark)
      .text(p.nama, PAGE_MARGIN_LEFT + 32, y + 5, { width: 140 });
    doc
      .fontSize(7.5)
      .font("Helvetica")
      .fillColor(COLORS.textMuted)
      .text(`${p.kode} • ${p.kategori}`, PAGE_MARGIN_LEFT + 32, y + 18, {
        width: 140,
      });

    doc
      .fontSize(8.5)
      .font("Helvetica")
      .fillColor(COLORS.textDark)
      .text(
        `${formatAngka(p.totalTerjual)} terjual`,
        PAGE_MARGIN_LEFT + 190,
        y + 5,
        { width: 100 },
      );
    doc
      .fontSize(9)
      .font("Helvetica-Bold")
      .fillColor(COLORS.primary)
      .text(formatRupiah(p.totalOmzet), PAGE_MARGIN_LEFT + 190, y + 18, {
        width: 100,
      });

    // mini progress bar kontribusi (value = persentase)
    const barX = PAGE_MARGIN_LEFT + 320;
    const barW = CONTENT_WIDTH - 320 - 50;
    doc.roundedRect(barX, y + 12, barW, 8, 2).fill(COLORS.bgLight);
    doc
      .roundedRect(barX, y + 12, Math.max((p.value / 100) * barW, 2), 8, 2)
      .fill(COLORS.accent);
    doc
      .fontSize(8)
      .font("Helvetica-Bold")
      .fillColor(COLORS.textMuted)
      .text(`${formatAngka(p.value)}%`, barX + barW + 6, y + 9, { width: 40 });
  });

  doc.y = startY + produk.data.length * rowHeight + 12;
}

// ==================== SECTION: TOP PELANGGAN ====================

// ==================== GRID KOLOM UNTUK TOP PELANGGAN ====================
// posisi & lebar tiap kolom dihitung dari CONTENT_WIDTH, supaya otomatis
// menyesuaikan kalau margin kiri/kanan berubah, dan supaya rapi seperti tabel/grid
// ==================== GRID KOLOM UNTUK TOP PELANGGAN ====================
// Kolom mengalir dari kiri ke kanan dengan lebar tetap (bukan mundur dari kanan),
// supaya jarak antar kolom konsisten dan tidak ada celah kosong yang tidak wajar.
function buildPelangganGridCols() {
  const gap = 24;

  const rankColW = 28;
  const namaColW = 190;
  const jumlahColW = 40; // kolom "12x" / "4x" — lebar tetap, rata kiri
  const nominalColW = 120; // kolom "Rp 10,169,000" — lebar tetap, rata kiri
  const badgeColW = 80;

  const rankX = PAGE_MARGIN_LEFT;
  const namaX = rankX + rankColW + gap;
  const jumlahX = namaX + namaColW + gap;
  const nominalX = jumlahX + jumlahColW + 8; // jarak lebih rapat antara jumlah & nominal

  const badgeX = PAGE_MARGIN_LEFT + CONTENT_WIDTH - badgeColW;

  return {
    rank: { x: rankX, w: rankColW },
    nama: { x: namaX, w: namaColW },
    jumlah: { x: jumlahX, w: jumlahColW },
    nominal: { x: nominalX, w: nominalColW },
    badge: { x: badgeX, w: badgeColW },
  };
}

function drawTopPelangganList(
  doc: PDFKit.PDFDocument,
  pelanggan: TopPelangganItem[],
) {
  const rowHeight = 34; // sedikit ditinggikan supaya lebih lega
  const cols = buildPelangganGridCols();

  ensureSpace(doc, pelanggan.length * rowHeight + 24);
  drawPelangganGridHeader(doc, cols);

  const startY = doc.y;

  pelanggan.forEach((p, i) => {
    const y = startY + i * rowHeight;
    const isEven = i % 2 === 0;
    const centerY = y + rowHeight / 2;

    if (isEven)
      doc
        .rect(PAGE_MARGIN_LEFT, y, CONTENT_WIDTH, rowHeight)
        .fill(COLORS.bgCard);

    // --- kolom rank ---
    doc.circle(cols.rank.x + cols.rank.w / 2, centerY, 10).fill(COLORS.primary);
    doc
      .fontSize(8)
      .font("Helvetica-Bold")
      .fillColor(COLORS.white)
      .text(String(i + 1), cols.rank.x, centerY - 4, {
        width: cols.rank.w,
        align: "center",
      });

    // --- kolom nama + no wa ---
    doc
      .fontSize(9)
      .font("Helvetica-Bold")
      .fillColor(COLORS.textDark)
      .text(p.nama, cols.nama.x, y + 8, {
        width: cols.nama.w,
        lineBreak: false,
        ellipsis: true,
      });
    doc
      .fontSize(7.5)
      .font("Helvetica")
      .fillColor(COLORS.textMuted)
      .text(formatPhoneNumber(p.noWa), cols.nama.x, y + 20, {
        width: cols.nama.w,
        lineBreak: false,
        ellipsis: true,
      });

    // --- kolom info transaksi (jumlah + nominal, 1 baris) ---
    // --- kolom jumlah transaksi (rata kiri, posisi tetap) ---
    doc
      .fontSize(8.5)
      .font("Helvetica")
      .fillColor(COLORS.textDark)
      .text(`${formatAngka(p.totalTransaksi)}x`, cols.jumlah.x, centerY - 5, {
        width: cols.jumlah.w,
        lineBreak: false,
      });

    // --- kolom nominal (rata kiri, posisi tetap — lurus di semua baris) ---
    doc
      .fontSize(9.5)
      .font("Helvetica-Bold")
      .fillColor(COLORS.primary)
      .text(formatRupiah(p.totalNilaiTransaksi), cols.nominal.x, centerY - 5, {
        width: cols.nominal.w,
        lineBreak: false,
      });
    // --- kolom badge status ---
    const badge = p.isActive
      ? { label: "Aktif", bg: COLORS.successBg, color: COLORS.success }
      : { label: "Tidak Aktif", bg: COLORS.dangerBg, color: COLORS.danger };
    const badgeH = 18;
    doc
      .roundedRect(cols.badge.x, centerY - badgeH / 2, cols.badge.w, badgeH, 9)
      .fill(badge.bg);
    doc
      .fontSize(7.5)
      .font("Helvetica-Bold")
      .fillColor(badge.color)
      .text(badge.label, cols.badge.x, centerY - 4, {
        width: cols.badge.w,
        align: "center",
      });
  });

  doc.y = startY + pelanggan.length * rowHeight + 12;
}

function drawPelangganGridHeader(
  doc: PDFKit.PDFDocument,
  cols: ReturnType<typeof buildPelangganGridCols>,
) {
  const y = doc.y;

  doc.fontSize(7.5).font("Helvetica-Bold").fillColor(COLORS.textMuted);
  doc.text("PELANGGAN", cols.nama.x, y, { width: cols.nama.w });
  doc.text("TRANSAKSI", cols.jumlah.x, y, {
    width: cols.jumlah.w + 8 + cols.nominal.w,
  });
  doc.text("STATUS", cols.badge.x, y, { width: cols.badge.w, align: "center" });

  doc.y = y + 14;

  doc
    .moveTo(PAGE_MARGIN_LEFT, doc.y)
    .lineTo(PAGE_MARGIN_LEFT + CONTENT_WIDTH, doc.y)
    .strokeColor(COLORS.border)
    .lineWidth(0.5)
    .stroke();

  doc.y += 8;
}

// ==================== SECTION: FOOTER (SEMUA HALAMAN) ====================

function drawFooterAllPages(doc: PDFKit.PDFDocument) {
  const range = doc.bufferedPageRange();

  for (let i = range.start; i < range.start + range.count; i++) {
    doc.switchToPage(i);

    const originalBottomMargin = doc.page.margins.bottom;
    doc.page.margins.bottom = 0;

    const bottomY = doc.page.height - 35;

    doc
      .moveTo(PAGE_MARGIN_LEFT, bottomY)
      .lineTo(doc.page.width - PAGE_MARGIN_RIGHT, bottomY)
      .strokeColor(COLORS.border)
      .lineWidth(0.5)
      .stroke();

    doc
      .fontSize(8)
      .font("Helvetica")
      .fillColor(COLORS.textMuted)
      .text("Laporan Statistik Dashboard", PAGE_MARGIN_LEFT, bottomY + 6, {
        width: 250,
        lineBreak: false,
      });

    doc.text(
      `Halaman ${i - range.start + 1} dari ${range.count}`,
      doc.page.width - PAGE_MARGIN_RIGHT - 150,
      bottomY + 6,
      { width: 150, align: "right", lineBreak: false },
    );

    doc.page.margins.bottom = originalBottomMargin;
  }
}
