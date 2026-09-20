// services/pdf/topProduk.service.ts

import PDFDocument from "pdfkit";
import { formatAngka, formatRupiah } from "../helpers/currency";

// ==================== TYPES ====================

interface TopProdukItem {
  id: number;
  nama: string;
  kode: string;
  totalTerjual: number;
  totalOmzet: number;
  value: number;
  img: string;
  kategori: string;
  rankOmzet: number | null;
  rankQty: number | null;
  rankKategori: number | null;
}

interface TopProdukPayload {
  produk: TopProdukItem[];
  startDate: string;
  endDate: string;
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
  white: "#FFFFFF",
};

const PAGE_MARGIN_TOP = 30;
const PAGE_MARGIN_BOTTOM = 30;
const PAGE_MARGIN_LEFT = 15;
const PAGE_MARGIN_RIGHT = 15;

const A4_WIDTH = 595.28;
const A4_HEIGHT = 841.89;

const CONTENT_WIDTH = A4_WIDTH - PAGE_MARGIN_LEFT - PAGE_MARGIN_RIGHT;

// ==================== HELPER FORMAT & UTIL ====================

function formatRank(rank: number | null): string {
  if (rank === null || rank === undefined) {
    return "-";
  }

  return `#${rank}`;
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
) {
  const SPACING_AFTER_TITLE = 16;

  const titleHeight = 14 + SPACING_AFTER_TITLE;

  ensureSpace(doc, titleHeight + followingContentHeight);

  doc
    .fontSize(12)
    .font("Helvetica-Bold")
    .fillColor(COLORS.textDark)
    .text(title, PAGE_MARGIN_LEFT, doc.y);

  doc.y += SPACING_AFTER_TITLE;
}

// ==================== MAIN SERVICE ====================

export function generateTopProdukPDF(
  payload: TopProdukPayload,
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

    info: {
      Title: "Laporan Top Produk",
      Author: "AUKEI",
    },
  });

  drawHeader(doc, payload.startDate, payload.endDate);

  if (payload.produk && payload.produk.length > 0) {
    const HEADER_HEIGHT = 24;
    const ROW_HEIGHT = 26;
    const minRows = Math.min(payload.produk.length, 3);

    drawSectionTitle(
      doc,
      "Top Produk Terlaris",
      HEADER_HEIGHT + minRows * ROW_HEIGHT,
    );

    drawProdukTable(doc, payload.produk);
  } else {
    doc
      .fontSize(10)
      .fillColor(COLORS.textMuted)
      .text("Belum ada data produk terjual.", PAGE_MARGIN_LEFT, doc.y + 20, {
        width: CONTENT_WIDTH,
        align: "center",
      });
  }

  drawFooterAllPages(doc);

  return doc;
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
    .text("Laporan Top Produk", PAGE_MARGIN_LEFT, 20);

  // Branding AUKEI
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
      43,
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
      57,
    );

  doc.y = 100;

  doc.fillColor(COLORS.textDark);
}

// ==================== SECTION: TABEL TOP PRODUK ====================

function buildProdukCols() {
  return {
    no: { x: 0, w: 22 },
    kode: { x: 22, w: 45 },
    nama: { x: 67, w: 130 },
    kategori: { x: 197, w: 82 },
    totalTerjual: { x: 279, w: 50 },
    totalOmzet: { x: 329, w: 84 },
    rankQty: { x: 413, w: 50 },
    rankOmzet: { x: 463, w: 54 },
    topKategori: { x: 517, w: CONTENT_WIDTH - 517 }, // ~48pt
  };
}

function drawProdukTable(doc: PDFKit.PDFDocument, produk: TopProdukItem[]) {
  const cols = buildProdukCols();

  const rowHeight = 26;
  const headerHeight = 24;

  drawTableHeader(doc, cols, headerHeight);

  produk.forEach((p, index) => {
    if (doc.y + rowHeight > A4_HEIGHT - PAGE_MARGIN_BOTTOM - 55) {
      doc.addPage();

      doc.y = PAGE_MARGIN_TOP;

      drawTableHeader(doc, cols, headerHeight);
    }

    const y = doc.y;

    const isEven = index % 2 === 0;

    if (isEven) {
      doc
        .rect(PAGE_MARGIN_LEFT, y, CONTENT_WIDTH, rowHeight)
        .fill(COLORS.bgCard);
    }

    const rowY = y + 8;

    const baseX = PAGE_MARGIN_LEFT;

    // =========================
    // NO
    // =========================

    doc
      .fontSize(8)
      .font("Helvetica")
      .fillColor(COLORS.textMuted)
      .text(String(index + 1), baseX + cols.no.x, rowY, {
        width: cols.no.w,
        align: "center",
        lineBreak: false,
      });

    // =========================
    // KODE
    // =========================

    doc
      .fontSize(8)
      .font("Helvetica")
      .fillColor(COLORS.textMuted)
      .text(p.kode, baseX + cols.kode.x, rowY, {
        width: cols.kode.w,
        lineBreak: false,
        ellipsis: true,
      });
    // NAMA (maks 2 baris, rata tengah vertikal)
    const TEXT_MAX_HEIGHT = 20;

    doc.fontSize(8).font("Helvetica-Bold");
    const namaHeight = Math.min(
      doc.heightOfString(p.nama, { width: cols.nama.w }),
      TEXT_MAX_HEIGHT,
    );

    doc
      .fillColor(COLORS.textDark)
      .text(p.nama, baseX + cols.nama.x, y + (rowHeight - namaHeight) / 2, {
        width: cols.nama.w,
        height: TEXT_MAX_HEIGHT,
        ellipsis: true,
      });

    // KATEGORI (maks 2 baris, rata tengah vertikal)
    doc.fontSize(8).font("Helvetica");
    const kategoriHeight = Math.min(
      doc.heightOfString(p.kategori, { width: cols.kategori.w }),
      TEXT_MAX_HEIGHT,
    );

    doc
      .fillColor(COLORS.textDark)
      .text(
        p.kategori,
        baseX + cols.kategori.x,
        y + (rowHeight - kategoriHeight) / 2,
        {
          width: cols.kategori.w,
          height: TEXT_MAX_HEIGHT,
          ellipsis: true,
        },
      );

    // =========================
    // TOTAL TERJUAL
    // =========================

    doc
      .fontSize(8.5)
      .font("Helvetica-Bold")
      .fillColor(COLORS.textDark)
      .text(formatAngka(p.totalTerjual), baseX + cols.totalTerjual.x, rowY, {
        width: cols.totalTerjual.w,
        align: "center", // <-- diubah dari "right" -> "center"
      });

    // =========================
    // TOTAL OMZET
    // =========================

    doc
      .fontSize(8.5)
      .font("Helvetica-Bold")
      .fillColor(COLORS.primary)
      .text(formatRupiah(p.totalOmzet), baseX + cols.totalOmzet.x, rowY, {
        width: cols.totalOmzet.w,
        align: "right", // tetap "right", sekarang konsisten dengan header
      });

    // =========================
    // RANK QTY
    // =========================

    drawRankBadge(
      doc,
      p.rankQty ?? 0,
      baseX + cols.rankQty.x,
      y + 5,
      cols.rankQty.w,
    );

    // =========================
    // RANK OMZET
    // =========================

    drawRankBadge(
      doc,
      p.rankOmzet ?? 0,
      baseX + cols.rankOmzet.x,
      y + 5,
      cols.rankOmzet.w,
    );

    // =========================
    // RANK KATEGORI
    // =========================

    doc
      .fontSize(8)
      .font("Helvetica")
      .fillColor(p.rankKategori === null ? COLORS.textMuted : COLORS.textDark)
      .text(formatRank(p.rankKategori), baseX + cols.topKategori.x, rowY, {
        width: cols.topKategori.w,
        align: "center",
      });

    doc.y = y + rowHeight;

    // Border bawah
    doc
      .moveTo(PAGE_MARGIN_LEFT, doc.y)
      .lineTo(PAGE_MARGIN_LEFT + CONTENT_WIDTH, doc.y)
      .strokeColor(COLORS.border)
      .lineWidth(0.5)
      .stroke();
  });

  doc.y += 12;
}

// ==================== TABLE HEADER ====================

function drawTableHeader(
  doc: PDFKit.PDFDocument,
  cols: ReturnType<typeof buildProdukCols>,
  headerHeight: number,
) {
  const y = doc.y;

  doc
    .rect(PAGE_MARGIN_LEFT, y, CONTENT_WIDTH, headerHeight)
    .fill(COLORS.primary);

  const headers: [string, keyof typeof cols][] = [
    ["No", "no"],
    ["Kode", "kode"],
    ["Nama", "nama"],
    ["Kategori", "kategori"],
    ["Total Terjual", "totalTerjual"],
    ["Total Omzet", "totalOmzet"],
    ["Rank Qty", "rankQty"],
    ["Rank Omzet", "rankOmzet"],
    ["Top Kategori", "topKategori"],
  ];

  // alignment header disamakan PERSIS dengan alignment value di baris data,
  // supaya header & isi kolom selalu sejajar/simetris
  const alignMap: Record<keyof typeof cols, "left" | "center" | "right"> = {
    no: "center",
    kode: "left",
    nama: "left",
    kategori: "left",
    totalTerjual: "center", // <-- disamakan dengan value (lihat perubahan #3)
    totalOmzet: "right", // <-- diubah dari "center" -> "right", disamakan dengan value
    rankQty: "center",
    rankOmzet: "center",
    topKategori: "center",
  };

  doc.fillColor(COLORS.white).fontSize(6.8).font("Helvetica-Bold"); // sedikit dikecilkan supaya muat

  headers.forEach(([label, key]) => {
    doc.text(label, PAGE_MARGIN_LEFT + cols[key].x, y + 8, {
      width: cols[key].w,
      align: alignMap[key],
      lineBreak: false,
    });
  });

  doc.y = y + headerHeight;
}

// ==================== RANK BADGE ====================

function drawRankBadge(
  doc: PDFKit.PDFDocument,
  rank: number,
  x: number,
  y: number,
  colW: number,
) {
  const isTop = rank === 1;

  const badgeW = Math.min(colW - 4, 34);

  const badgeH = 16;

  const bg = isTop ? COLORS.successBg : COLORS.bgLight;

  const color = isTop ? COLORS.success : COLORS.textDark;

  doc.roundedRect(x + (colW - badgeW) / 2, y, badgeW, badgeH, 8).fill(bg);

  doc
    .fontSize(7.5)
    .font("Helvetica-Bold")
    .fillColor(color)
    .text(formatRank(rank), x + (colW - badgeW) / 2, y + 4.5, {
      width: badgeW,
      align: "center",
    });
}

// ==================== FOOTER ====================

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
      .text("Laporan Top Produk", PAGE_MARGIN_LEFT, bottomY + 6, {
        width: 250,
        lineBreak: false,
      });

    doc.text(
      `Halaman ${i - range.start + 1} dari ${range.count}`,
      doc.page.width - PAGE_MARGIN_RIGHT - 150,
      bottomY + 6,
      {
        width: 150,
        align: "right",
        lineBreak: false,
      },
    );

    doc.page.margins.bottom = originalBottomMargin;
  }
}
