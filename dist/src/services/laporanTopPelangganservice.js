"use strict";
// services/pdf/topPelanggan.service.ts
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateTopPelangganPDF = generateTopPelangganPDF;
const pdfkit_1 = __importDefault(require("pdfkit"));
const currency_1 = require("../helpers/currency");
// ==================== KONFIGURASI DESAIN ====================
const COLORS = {
    primary: "#1E3A5F",
    accent: "#2563EB",
    textDark: "#1F2937",
    textMuted: "#6B7280",
    border: "#E5E7EB",
    bgLight: "#F3F4F6",
    bgCard: "#F8FAFC",
    success: "#16A34A",
    successBg: "#DCFCE7",
    danger: "#DC2626",
    dangerBg: "#FEE2E2",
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
function formatRank(rank) {
    if (rank === null || rank === undefined) {
        return "-";
    }
    return `#${rank}`;
}
function ensureSpace(doc, neededHeight) {
    const FOOTER_RESERVED_HEIGHT = 55;
    const bottomLimit = A4_HEIGHT - PAGE_MARGIN_BOTTOM - FOOTER_RESERVED_HEIGHT;
    if (doc.y + neededHeight > bottomLimit) {
        doc.addPage();
        doc.y = PAGE_MARGIN_TOP;
    }
}
function drawSectionTitle(doc, title, followingContentHeight = 0) {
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
/**
 * Generate PDF Top Pelanggan.
 * Contoh pemakaian di controller:
 *   const doc = generateTopPelangganPDF(payload);
 *   res.setHeader("Content-Type", "application/pdf");
 *   doc.pipe(res);
 *   doc.end();
 */
function generateTopPelangganPDF(payload) {
    const doc = new pdfkit_1.default({
        size: "A4",
        margins: {
            top: PAGE_MARGIN_TOP,
            bottom: PAGE_MARGIN_BOTTOM,
            left: PAGE_MARGIN_LEFT,
            right: PAGE_MARGIN_RIGHT,
        },
        bufferPages: true,
        info: {
            Title: "Laporan Top Pelanggan",
            Author: "AUKEI",
        },
    });
    drawHeader(doc, payload.startDate, payload.endDate);
    if (payload.pelanggan && payload.pelanggan.length > 0) {
        drawSectionTitle(doc, "Top Pelanggan", 24 + payload.pelanggan.length * 26);
        drawPelangganTable(doc, payload.pelanggan);
    }
    else {
        doc
            .fontSize(10)
            .fillColor(COLORS.textMuted)
            .text("Belum ada data pelanggan.", PAGE_MARGIN_LEFT, doc.y + 20, {
            width: CONTENT_WIDTH,
            align: "center",
        });
    }
    drawFooterAllPages(doc);
    return doc;
}
// ==================== SECTION: HEADER ====================
function drawHeader(doc, startDate, endDate) {
    doc.rect(0, 0, doc.page.width, 80).fill(COLORS.primary);
    doc
        .fillColor(COLORS.white)
        .fontSize(18)
        .font("Helvetica-Bold")
        .text("Laporan Top Pelanggan", PAGE_MARGIN_LEFT, 20);
    doc
        .fillColor(COLORS.white)
        .fontSize(16)
        .font("Helvetica-Bold")
        .text("AUKEI", doc.page.width - PAGE_MARGIN_RIGHT - 100, 21, {
        width: 100,
        align: "right",
        lineBreak: false,
    });
    doc
        .fontSize(9)
        .font("Helvetica-Bold")
        .fillColor(COLORS.white)
        .text(`Periode: ${startDate ?? "-"} - ${endDate ?? "-"}`, PAGE_MARGIN_LEFT, 43);
    doc
        .fontSize(8)
        .font("Helvetica")
        .fillColor("#CBD5E1")
        .text(`Dicetak pada ${new Date().toLocaleString("id-ID", {
        day: "2-digit",
        month: "long",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    })}`, PAGE_MARGIN_LEFT, 57);
    doc.y = 100;
    doc.fillColor(COLORS.textDark);
}
// ==================== SECTION: TABEL TOP PELANGGAN ====================
// Kolom: No, Nama, No. WhatsApp, Total Transaksi, Total Nilai Transaksi,
// Rank Transaksi, Rank Nilai Transaksi, Status
function buildPelangganCols() {
    return {
        no: {
            x: 0,
            w: 26,
        },
        nama: {
            x: 26,
            w: 115,
        },
        noWa: {
            x: 141,
            w: 100,
        },
        totalTransaksi: {
            x: 241,
            w: 75,
        },
        totalNilai: {
            x: 316,
            w: 100,
        },
        rankTransaksi: {
            x: 416,
            w: 60,
        },
        rankNilai: {
            x: 476,
            w: 60,
        },
        status: {
            x: 536,
            w: CONTENT_WIDTH - 536, // kolom terakhir, menghabiskan sisa ruang
        },
    };
}
function drawPelangganTable(doc, pelanggan) {
    const cols = buildPelangganCols();
    const rowHeight = 28;
    const headerHeight = 24;
    drawTableHeader(doc, cols, headerHeight);
    pelanggan.forEach((p, index) => {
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
        const rowY = y + 9;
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
        // NAMA
        // =========================
        doc
            .fontSize(8.5)
            .font("Helvetica-Bold")
            .fillColor(COLORS.textDark)
            .text(p.nama, baseX + cols.nama.x, rowY, {
            width: cols.nama.w,
            lineBreak: false,
            ellipsis: true,
        });
        // =========================
        // NO WHATSAPP
        // =========================
        doc
            .fontSize(8)
            .font("Helvetica")
            .fillColor(COLORS.textMuted)
            .text(p.noWa, baseX + cols.noWa.x, rowY, {
            width: cols.noWa.w,
            lineBreak: false,
            ellipsis: true,
        });
        // =========================
        // TOTAL TRANSAKSI
        // =========================
        doc
            .fontSize(8.5)
            .font("Helvetica-Bold")
            .fillColor(COLORS.textDark)
            .text(`${(0, currency_1.formatAngka)(p.totalTransaksi)}x`, baseX + cols.totalTransaksi.x, rowY, {
            width: cols.totalTransaksi.w,
            align: "center",
        });
        // =========================
        // TOTAL NILAI TRANSAKSI
        // =========================
        doc
            .fontSize(8.5)
            .font("Helvetica-Bold")
            .fillColor(COLORS.primary)
            .text((0, currency_1.formatRupiah)(p.totalNilaiTransaksi), baseX + cols.totalNilai.x, rowY, {
            width: cols.totalNilai.w,
            align: "right",
        });
        // =========================
        // RANK TRANSAKSI
        // =========================
        drawRankBadge(doc, p.rankTransaksi ?? 0, baseX + cols.rankTransaksi.x, y + 6, cols.rankTransaksi.w);
        // =========================
        // RANK NILAI TRANSAKSI
        // =========================
        drawRankBadge(doc, p.rankNilaiTransaksi ?? 0, baseX + cols.rankNilai.x, y + 6, cols.rankNilai.w);
        // =========================
        // STATUS
        // =========================
        drawStatusBadge(doc, p.isActive, baseX + cols.status.x, y + 6, cols.status.w);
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
// ==================== TABLE HEADER ====================
function drawTableHeader(doc, cols, headerHeight) {
    const y = doc.y;
    doc
        .rect(PAGE_MARGIN_LEFT, y, CONTENT_WIDTH, headerHeight)
        .fill(COLORS.primary);
    const headers = [
        ["No", "no"],
        ["Nama", "nama"],
        ["No. WhatsApp", "noWa"],
        ["Total Transaksi", "totalTransaksi"],
        ["Total Nilai", "totalNilai"],
        ["Rank Transaksi", "rankTransaksi"],
        ["Rank Nilai", "rankNilai"],
        ["Status", "status"],
    ];
    // alignment header disamakan PERSIS dengan alignment value di baris data
    const alignMap = {
        no: "center",
        nama: "left",
        noWa: "left",
        totalTransaksi: "center",
        totalNilai: "right",
        rankTransaksi: "center",
        rankNilai: "center",
        status: "center",
    };
    doc.fillColor(COLORS.white).fontSize(6.8).font("Helvetica-Bold");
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
// rank ditulis sebagai badge kecil "#1", "#2", dst — rank 1 diberi warna hijau (menonjol)
function drawRankBadge(doc, rank, x, y, colW) {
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
// ==================== STATUS BADGE ====================
function drawStatusBadge(doc, isActive, x, y, colW) {
    const style = isActive
        ? { label: "Aktif", bg: COLORS.successBg, color: COLORS.success }
        : { label: "Tidak Aktif", bg: COLORS.dangerBg, color: COLORS.danger };
    const badgeW = Math.min(colW - 4, 60);
    const badgeH = 16;
    doc.roundedRect(x + (colW - badgeW) / 2, y, badgeW, badgeH, 8).fill(style.bg);
    doc
        .fontSize(7)
        .font("Helvetica-Bold")
        .fillColor(style.color)
        .text(style.label, x + (colW - badgeW) / 2, y + 4.5, {
        width: badgeW,
        align: "center",
    });
}
// ==================== FOOTER ====================
function drawFooterAllPages(doc) {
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
            .text("Laporan Top Pelanggan", PAGE_MARGIN_LEFT, bottomY + 6, {
            width: 250,
            lineBreak: false,
        });
        doc.text(`Halaman ${i - range.start + 1} dari ${range.count}`, doc.page.width - PAGE_MARGIN_RIGHT - 150, bottomY + 6, {
            width: 150,
            align: "right",
            lineBreak: false,
        });
        doc.page.margins.bottom = originalBottomMargin;
    }
}
