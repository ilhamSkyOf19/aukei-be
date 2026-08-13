// services/pdf/statistikBookingDashboard.service.ts

import PDFDocument from "pdfkit";
import { formatAngka, formatRupiah } from "../helpers/currency";

// ==================== TYPES ====================

export interface BookingStatistikData {
  totalBookingAktif: number;
  totalPotensiOmzetBooking: number;
  totalSisaTagihanBooking: number;
  totalDpBooking: number;
  totalProdukBooking: number;
  totalItemBooking: number;
  totalKebutuhanStok: number;
  totalProdukPerluRestock: number;
}

export interface ProdukBookingItem {
  id: number;
  nama: string;
  kode: string;
  stokBooking: number;
  stokTersedia: number;
  totalKebutuhanStok: number;
  img?: string;
  stokMinimum: number;
  isActive: number | boolean;
  kategori: string;
}

export interface StatistikBookingDashboardPayload {
  statistik: BookingStatistikData;
  produkBooking: ProdukBookingItem[];
  startDate?: string; // format ISO atau string tanggal apa pun yang bisa di-parse Date
  endDate?: string;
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
};

const PAGE_MARGIN_TOP = 30;
const PAGE_MARGIN_BOTTOM = 30;
const PAGE_MARGIN_LEFT = 15;
const PAGE_MARGIN_RIGHT = 15;
const A4_WIDTH = 595.28;
const A4_HEIGHT = 841.89;
const CONTENT_WIDTH = A4_WIDTH - PAGE_MARGIN_LEFT - PAGE_MARGIN_RIGHT;

type KpiFormat = "rupiah" | "angka";

// Konfigurasi kartu KPI booking — 1 baris 3 card, jadi total 6 item = 2 baris.
// Tinggal tambah/kurangi item di sini kalau field-nya berubah.
// KPI_BOOKING sekarang hanya untuk 6 field yang terikat filter tanggal
const KPI_BOOKING: {
  key: keyof BookingStatistikData;
  label: string;
  description: string;
  format: KpiFormat;
}[] = [
  {
    key: "totalBookingAktif",
    label: "Booking Aktif",
    description: "Jumlah transaksi booking yang masih aktif",
    format: "angka",
  },
  {
    key: "totalPotensiOmzetBooking",
    label: "Potensi Omzet Booking",
    description: "Potensi omzet dari seluruh booking",
    format: "rupiah",
  },
  {
    key: "totalSisaTagihanBooking",
    label: "Sisa Tagihan Booking",
    description: "Total sisa tagihan booking yang belum dibayar",
    format: "rupiah",
  },
  {
    key: "totalDpBooking",
    label: "Total DP Booking",
    description: "Total DP yang sudah diterima dari booking",
    format: "rupiah",
  },
  {
    key: "totalProdukBooking",
    label: "Produk pada Booking",
    description: "Jumlah produk unik pada booking",
    format: "angka",
  },
  {
    key: "totalItemBooking",
    label: "Item pada Booking",
    description: "Jumlah item pada booking",
    format: "angka",
  },
];

// KPI_STOK: 2 field baru, sumbernya dari SELURUH data produk booking (tidak terikat filter tanggal)
const KPI_STOK: {
  key: keyof BookingStatistikData;
  label: string;
  description: string;
  format: KpiFormat;
}[] = [
  {
    key: "totalKebutuhanStok",
    label: "Total Kebutuhan Stok",
    description: "Total kekurangan stok dari seluruh produk booking",
    format: "angka",
  },
  {
    key: "totalProdukPerluRestock",
    label: "Produk Perlu Restock",
    description: "Jumlah produk yang stoknya belum mencukupi kebutuhan booking",
    format: "angka",
  },
];

// ==================== HELPER FORMAT & UTIL ====================

function formatKpiValue(value: number, format: KpiFormat): string {
  return format === "rupiah" ? formatRupiah(value) : formatAngka(value);
}

function ensureSpace(doc: PDFKit.PDFDocument, neededHeight: number) {
  const FOOTER_RESERVED_HEIGHT = 55;
  const bottomLimit = A4_HEIGHT - PAGE_MARGIN_BOTTOM - FOOTER_RESERVED_HEIGHT;
  if (doc.y + neededHeight > bottomLimit) {
    doc.addPage();
    doc.y = PAGE_MARGIN_TOP;
  }
}

function drawSectionTitle(
  doc: PDFKit.PDFDocument,
  title: string,
  followingContentHeight: number = 0,
  forceNewPage: boolean = false,
) {
  const SPACING_AFTER_TITLE = 16;
  const titleHeight = 14 + SPACING_AFTER_TITLE;

  if (forceNewPage) {
    doc.addPage();
    doc.y = PAGE_MARGIN_TOP;
  } else {
    ensureSpace(doc, titleHeight + followingContentHeight);
  }

  doc
    .fontSize(12)
    .font("Helvetica-Bold")
    .fillColor(COLORS.textDark)
    .text(title, PAGE_MARGIN_LEFT, doc.y);

  doc.y += SPACING_AFTER_TITLE;
}

// ==================== MAIN SERVICE ====================

/**
 * Generate PDF statistik booking.
 * Contoh pemakaian di controller:
 *   const doc = generateStatistikBookingDashboardPDF(payload);
 *   res.setHeader("Content-Type", "application/pdf");
 *   doc.pipe(res);
 *   doc.end();
 */
export function generateStatistikBookingDashboardPDF(
  payload: StatistikBookingDashboardPayload,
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
    info: { Title: "Statistik Booking", Author: "Sistem Kasir" },
  });

  drawHeader(doc, payload.startDate, payload.endDate);

  // section statistik utama (terikat filter tanggal)
  const kpiRows = Math.ceil(KPI_BOOKING.length / 3);
  drawSectionTitle(doc, "Ringkasan Booking", kpiRows * 68);
  drawNote(
    doc,
    `Data di bawah ini dihitung berdasarkan periode tanggal ${payload.startDate} sampai ${payload.endDate}.`,
  );
  drawKpiGrid(doc, payload.statistik, KPI_BOOKING);

  // section stok (TIDAK terikat filter tanggal, sumbernya dari seluruh data produk booking)
  const kpiStokRows = Math.ceil(KPI_STOK.length / 3);
  drawSectionTitle(doc, "Ringkasan Stok Booking", kpiStokRows * 68 + 20);
  drawNote(
    doc,
    "Data di bawah ini dihitung dari seluruh produk booking yang ada, tidak dipengaruhi oleh filter periode tanggal.",
  );
  drawKpiGrid(doc, payload.statistik, KPI_STOK);

  if (payload.produkBooking && payload.produkBooking.length > 0) {
    drawSectionTitle(
      doc,
      "Daftar Produk Booking",
      24 + payload.produkBooking.length * 26,
    );
    drawNote(
      doc,
      "Daftar produk booking berikut juga tidak dipengaruhi oleh filter periode tanggal.",
    );
    drawProdukBookingTable(doc, payload.produkBooking);
  }

  drawFooterAllPages(doc);

  return doc;
}

// helper untuk menampilkan catatan/disclaimer kecil di bawah judul section
function drawNote(doc: PDFKit.PDFDocument, text: string) {
  doc
    .fontSize(7.5)
    .font("Helvetica-Oblique")
    .fillColor(COLORS.textMuted)
    .text(text, PAGE_MARGIN_LEFT, doc.y, { width: CONTENT_WIDTH });
  doc.y += 10;
}

// ==================== SECTION: HEADER ====================

function drawHeader(
  doc: PDFKit.PDFDocument,
  startDate?: string,
  endDate?: string,
) {
  doc.rect(0, 0, doc.page.width, 80).fill(COLORS.primary);

  // Judul
  doc
    .fillColor(COLORS.white)
    .fontSize(18)
    .font("Helvetica-Bold")
    .text("Laporan Statistik Booking", PAGE_MARGIN_LEFT, 20);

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

  // Periode
  doc
    .fontSize(9)
    .font("Helvetica-Bold")
    .fillColor(COLORS.white)
    .text(
      `Periode: ${startDate ?? "-"} - ${endDate ?? "-"}`,
      PAGE_MARGIN_LEFT,
      44,
    );

  // Waktu cetak
  doc
    .fontSize(8)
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
      58,
    );

  doc.y = 100;
  doc.fillColor(COLORS.textDark);
}

// format teks periode, fallback ke "Seluruh Waktu" kalau tanggal tidak diberikan

// ==================== SECTION: KPI GRID (1 BARIS 3 CARD, TANPA TREND) ====================

function drawKpiGrid(
  doc: PDFKit.PDFDocument,
  statistik: BookingStatistikData,
  config: {
    key: keyof BookingStatistikData;
    label: string;
    description: string;
    format: KpiFormat;
  }[],
) {
  const perRow = 3;
  const gap = 10;
  const cardW = (CONTENT_WIDTH - gap * (perRow - 1)) / perRow;
  const cardH = 60; // lebih tinggi dari versi sebelumnya karena ada deskripsi tambahan
  const rows = Math.ceil(config.length / perRow);

  ensureSpace(doc, rows * (cardH + gap));

  const startY = doc.y;

  config.forEach((cfg, i) => {
    const value = statistik[cfg.key];
    if (value === undefined || value === null) return;

    const row = Math.floor(i / perRow);
    const col = i % perRow;
    const x = PAGE_MARGIN_LEFT + col * (cardW + gap);
    const y = startY + row * (cardH + gap);

    doc.roundedRect(x, y, cardW, cardH, 6).fill(COLORS.bgLight);
    doc.rect(x, y, 3, cardH).fill(COLORS.accent);

    doc
      .fillColor(COLORS.textMuted)
      .fontSize(7.5)
      .font("Helvetica")
      .text(cfg.label.toUpperCase(), x + 12, y + 10, { width: cardW - 20 });

    doc
      .fillColor(COLORS.primary)
      .fontSize(12)
      .font("Helvetica-Bold")
      .text(formatKpiValue(value, cfg.format), x + 12, y + 22, {
        width: cardW - 20,
      });

    doc
      .fillColor(COLORS.textMuted)
      .fontSize(6.5)
      .font("Helvetica")
      .text(cfg.description, x + 12, y + 40, { width: cardW - 20 });
  });

  doc.y = startY + rows * (cardH + gap) + 12;
}

// ==================== SECTION: TABEL PRODUK BOOKING ====================

// Kolom dihitung proporsional dari CONTENT_WIDTH, otomatis menyesuaikan
// kalau margin kiri/kanan berubah — sama seperti pola di service PDF lainnya.
function buildProdukBookingCols() {
  return {
    no: {
      x: 5,
      w: 25,
    },

    produk: {
      x: 25,
      w: 150,
    },

    kategori: {
      x: 175,
      w: 80,
    },

    stokBooking: {
      x: 255,
      w: 70,
    },

    stokTersedia: {
      x: 325,
      w: 70,
    },

    kebutuhanStok: {
      x: 395,
      w: 70,
    },

    status: {
      x: 465,
      w: CONTENT_WIDTH - 465,
    },
  };
}

function drawProdukBookingTable(
  doc: PDFKit.PDFDocument,
  produk: ProdukBookingItem[],
) {
  const cols = buildProdukBookingCols();
  const rowHeight = 26;
  const headerHeight = 22;

  drawTableHeader(doc, cols, headerHeight);

  produk.forEach((p, index) => {
    if (doc.y + rowHeight > A4_HEIGHT - PAGE_MARGIN_BOTTOM - 55) {
      doc.addPage();
      doc.y = PAGE_MARGIN_TOP;
      drawTableHeader(doc, cols, headerHeight);
    }

    const y = doc.y;
    const isEven = index % 2 === 0;

    if (isEven)
      doc
        .rect(PAGE_MARGIN_LEFT, y, CONTENT_WIDTH, rowHeight)
        .fill(COLORS.bgCard);

    const rowY = y + 7;
    const baseX = PAGE_MARGIN_LEFT;

    doc
      .fontSize(8)
      .font("Helvetica")
      .fillColor(COLORS.textDark)
      .text(String(index + 1), baseX + cols.no.x, rowY, { width: cols.no.w });

    doc
      .fontSize(8.5)
      .font("Helvetica-Bold")
      .fillColor(COLORS.textDark)
      .text(p.nama, baseX + cols.produk.x, y + 5, {
        width: cols.produk.w,
        lineBreak: false,
        ellipsis: true,
      });
    doc
      .fontSize(7)
      .font("Helvetica")
      .fillColor(COLORS.textMuted)
      .text(p.kode, baseX + cols.produk.x, y + 16, {
        width: cols.produk.w,
        lineBreak: false,
        ellipsis: true,
      });

    doc
      .fontSize(8)
      .font("Helvetica")
      .fillColor(COLORS.textDark)
      .text(p.kategori, baseX + cols.kategori.x, rowY, {
        width: cols.kategori.w,
      });

    doc.text(formatAngka(p.stokBooking), baseX + cols.stokBooking.x, rowY, {
      width: cols.stokBooking.w,
    });
    doc.text(formatAngka(p.stokTersedia), baseX + cols.stokTersedia.x, rowY, {
      width: cols.stokTersedia.w,
    });

    doc
      .font("Helvetica-Bold")
      .fillColor(COLORS.primary)
      .text(
        formatAngka(p.totalKebutuhanStok),
        baseX + cols.kebutuhanStok.x,
        rowY,
        {
          width: cols.kebutuhanStok.w,
        },
      );

    drawStatusBadge(
      doc,
      p.totalKebutuhanStok,
      baseX + cols.status.x,
      y + 4,
      cols.status.w,
    );

    doc.y = y + rowHeight;

    doc
      .moveTo(PAGE_MARGIN_LEFT, doc.y)
      .lineTo(PAGE_MARGIN_LEFT + CONTENT_WIDTH, doc.y)
      .strokeColor(COLORS.border)
      .lineWidth(0.5)
      .stroke();
  });

  doc.y += 12;
}

function drawTableHeader(
  doc: PDFKit.PDFDocument,
  cols: ReturnType<typeof buildProdukBookingCols>,
  headerHeight: number,
) {
  const y = doc.y;
  doc
    .rect(PAGE_MARGIN_LEFT, y, CONTENT_WIDTH, headerHeight)
    .fill(COLORS.primary);

  const headers: [string, keyof typeof cols][] = [
    ["No", "no"],
    ["Produk", "produk"],
    ["Kategori", "kategori"],
    ["Stok Booking", "stokBooking"],
    ["Stok Tersedia", "stokTersedia"],
    ["Kebutuhan Stok", "kebutuhanStok"],
    ["Status", "status"],
  ];

  doc.fillColor(COLORS.white).fontSize(7.5).font("Helvetica-Bold");

  headers.forEach(([label, key]) => {
    doc.text(label, PAGE_MARGIN_LEFT + cols[key].x, y + 7, {
      width: cols[key].w,
    });
  });

  doc.y = y + headerHeight;
}

// status "Perlu Restock" kalau kebutuhan stok masih > 0, selain itu "Aman"
function drawStatusBadge(
  doc: PDFKit.PDFDocument,
  kebutuhanStok: number,
  x: number,
  y: number,
  colW: number,
) {
  const needsRestock = kebutuhanStok > 0;
  const style = needsRestock
    ? { label: "Perlu Restock", bg: COLORS.warningBg, color: COLORS.warning }
    : { label: "Aman", bg: COLORS.successBg, color: COLORS.success };

  const badgeW = Math.min(colW - 4, 68);
  const badgeH = 15;

  doc.roundedRect(x, y, badgeW, badgeH, 7).fill(style.bg);
  doc
    .fontSize(6.5)
    .font("Helvetica-Bold")
    .fillColor(style.color)
    .text(style.label, x, y + 4.5, { width: badgeW, align: "center" });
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
      .text("Laporan Statistik Booking", PAGE_MARGIN_LEFT, bottomY + 6, {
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
