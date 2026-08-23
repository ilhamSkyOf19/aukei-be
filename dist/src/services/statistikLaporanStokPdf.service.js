"use strict";
// services/pdf/pantauanStok.service.ts
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.generatePantauanStokPDF = generatePantauanStokPDF;
const pdfkit_1 = __importDefault(require("pdfkit"));
const helpers_1 = require("../helpers/helpers");
const currency_1 = require("../helpers/currency");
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
// ==================== HELPER FORMAT & UTIL ====================
function getStatusPergerakanStyle(status) {
    switch (status) {
        case "CEPAT":
            return { label: "Cepat", bg: COLORS.successBg, color: COLORS.success };
        case "LAMBAT":
            return { label: "Lambat", bg: COLORS.dangerBg, color: COLORS.danger };
        case "NORMAL":
        default:
            return { label: "Normal", bg: COLORS.bgLight, color: COLORS.textMuted };
    }
}
// status stok: dibandingkan terhadap stokMinimum
function getStokStatus(stok, stokMinimum) {
    if (stok <= 0)
        return { label: "Habis", bg: COLORS.dangerBg, color: COLORS.danger };
    if (stok < stokMinimum)
        return {
            label: "Perlu Restock",
            bg: COLORS.warningBg,
            color: COLORS.warning,
        };
    return { label: "Aman", bg: COLORS.successBg, color: COLORS.success };
}
function ensureSpace(doc, neededHeight) {
    const FOOTER_RESERVED_HEIGHT = 55;
    const bottomLimit = A4_HEIGHT - PAGE_MARGIN_BOTTOM - FOOTER_RESERVED_HEIGHT;
    if (doc.y + neededHeight > bottomLimit) {
        doc.addPage();
        doc.y = PAGE_MARGIN_TOP;
    }
}
function drawSectionTitle(doc, title, followingContentHeight = 0, forceNewPage = false) {
    const SPACING_AFTER_TITLE = 16;
    const titleHeight = 14 + SPACING_AFTER_TITLE;
    if (forceNewPage) {
        doc.addPage();
        doc.y = PAGE_MARGIN_TOP;
    }
    else {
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
 * Generate PDF pantauan stok produk.
 * Contoh pemakaian di controller:
 *   const doc = generatePantauanStokPDF(payload);
 *   res.setHeader("Content-Type", "application/pdf");
 *   doc.pipe(res);
 *   doc.end();
 */
function generatePantauanStokPDF(payload) {
    const doc = new pdfkit_1.default({
        size: "A4",
        margins: {
            top: PAGE_MARGIN_TOP,
            bottom: PAGE_MARGIN_BOTTOM,
            left: PAGE_MARGIN_LEFT,
            right: PAGE_MARGIN_RIGHT,
        },
        bufferPages: true,
        info: { Title: "Laporan Pantauan Stok", Author: "Sistem Kasir" },
    });
    drawHeader(doc);
    drawSummaryCards(doc, payload.summary);
    if (payload.produk && payload.produk.length > 0) {
        drawSectionTitle(doc, "Detail Produk", 24 + payload.produk.length * 32);
        drawProdukTable(doc, payload.produk);
    }
    drawFooterAllPages(doc);
    return doc;
}
// ==================== SECTION: HEADER ====================
function drawHeader(doc) {
    doc.rect(0, 0, doc.page.width, 80).fill(COLORS.primary);
    // Judul
    doc
        .fillColor(COLORS.white)
        .fontSize(18)
        .font("Helvetica-Bold")
        .text("Laporan Pantauan Stok", PAGE_MARGIN_LEFT, 24);
    // Branding AUKEI
    doc
        .fillColor(COLORS.white)
        .fontSize(16)
        .font("Helvetica-Bold")
        .text("AUKEI", doc.page.width - PAGE_MARGIN_RIGHT - 100, 25, {
        width: 100,
        align: "right",
        lineBreak: false,
    });
    // Waktu cetak
    doc
        .fontSize(9)
        .font("Helvetica")
        .fillColor("#CBD5E1")
        .text(`Dicetak pada ${new Date().toLocaleString("id-ID", {
        day: "2-digit",
        month: "long",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    })}`, PAGE_MARGIN_LEFT, 48);
    doc.y = 100;
    doc.fillColor(COLORS.textDark);
}
// ==================== SECTION: SUMMARY CARDS ====================
function drawSummaryCards(doc, summary) {
    const items = [
        {
            label: "Produk Perlu Restock",
            value: (0, currency_1.formatAngka)(summary.produkRestock),
            unit: "produk",
        },
        {
            label: "Total Item Perlu Direstock",
            value: (0, currency_1.formatAngka)(summary.totalItemRestock),
            unit: "item",
        },
    ];
    const gap = 10;
    const cardW = (CONTENT_WIDTH - gap) / 2;
    const cardH = 56;
    ensureSpace(doc, cardH + 20);
    const startY = doc.y;
    items.forEach((item, i) => {
        const x = PAGE_MARGIN_LEFT + i * (cardW + gap);
        doc.roundedRect(x, startY, cardW, cardH, 6).fill(COLORS.bgLight);
        doc.rect(x, startY, 3, cardH).fill(COLORS.warning);
        doc
            .fillColor(COLORS.textMuted)
            .fontSize(8)
            .font("Helvetica")
            .text(item.label.toUpperCase(), x + 14, startY + 14, {
            width: cardW - 28,
        });
        doc
            .fillColor(COLORS.primary)
            .fontSize(16)
            .font("Helvetica-Bold")
            .text(`${item.value} `, x + 14, startY + 28, {
            continued: true,
            lineBreak: false,
        })
            .fontSize(9)
            .font("Helvetica")
            .fillColor(COLORS.textMuted)
            .text(item.unit, { continued: false, lineBreak: false });
    });
    doc.y = startY + cardH + 16;
}
// ==================== SECTION: TABEL PRODUK ====================
function buildProdukCols() {
    return {
        no: {
            x: 5,
            w: 30,
        },
        produk: {
            x: 30,
            w: 150,
        },
        kategori: {
            x: 180,
            w: 70,
        },
        stok: {
            x: 250,
            w: 80,
        },
        statusStok: {
            x: 330,
            w: 90,
        },
        pergerakan: {
            x: 420,
            w: 70,
        },
        restock: {
            x: 490,
            w: CONTENT_WIDTH - 490,
        },
    };
}
function drawProdukTable(doc, produk) {
    const cols = buildProdukCols();
    const rowHeight = 32;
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
        const stokStatus = getStokStatus(p.stok, p.stokMinimum);
        const pergerakanStyle = getStatusPergerakanStyle(p.statusPergerakan);
        if (isEven)
            doc
                .rect(PAGE_MARGIN_LEFT, y, CONTENT_WIDTH, rowHeight)
                .fill(COLORS.bgCard);
        const baseX = PAGE_MARGIN_LEFT;
        doc
            .fontSize(8)
            .font("Helvetica")
            .fillColor(COLORS.textDark)
            .text(String(index + 1), baseX + cols.no.x, y + 11, { width: cols.no.w });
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
            .fontSize(7.5)
            .font("Helvetica")
            .fillColor(COLORS.textDark)
            .text(p.kategori?.nama ?? "-", baseX + cols.kategori.x, y + 11, {
            width: cols.kategori.w,
            lineBreak: false,
            ellipsis: true,
        });
        // stok saat ini + minimum, disusun 2 baris kecil
        doc
            .fontSize(9)
            .font("Helvetica-Bold")
            .fillColor(p.stok < p.stokMinimum ? COLORS.danger : COLORS.textDark)
            .text((0, currency_1.formatAngka)(p.stok), baseX + cols.stok.x, y + 5, {
            width: cols.stok.w,
        });
        doc
            .fontSize(6.5)
            .font("Helvetica")
            .fillColor(COLORS.textMuted)
            .text(`min. ${(0, currency_1.formatAngka)(p.stokMinimum)}`, baseX + cols.stok.x, y + 18, {
            width: cols.stok.w,
        });
        drawBadge(doc, stokStatus, baseX + cols.statusStok.x, y + 8, cols.statusStok.w);
        drawBadge(doc, pergerakanStyle, baseX + cols.pergerakan.x, y + 8, cols.pergerakan.w);
        doc
            .fontSize(7.5)
            .font("Helvetica")
            .fillColor(COLORS.textMuted)
            .text(p.restockTerakhir ? (0, helpers_1.formatTanggalPanjang)(p.restockTerakhir) : "-", baseX + cols.restock.x, y + 11, {
            width: cols.restock.w,
        });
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
function drawTableHeader(doc, cols, headerHeight) {
    const y = doc.y;
    doc
        .rect(PAGE_MARGIN_LEFT, y, CONTENT_WIDTH, headerHeight)
        .fill(COLORS.primary);
    const headers = [
        ["No", "no"],
        ["Produk", "produk"],
        ["Kategori", "kategori"],
        ["Stok", "stok"],
        ["Status Stok", "statusStok"],
        ["Pergerakan", "pergerakan"],
        ["Restock Terakhir", "restock"],
    ];
    doc.fillColor(COLORS.white).fontSize(7).font("Helvetica-Bold");
    headers.forEach(([label, key]) => {
        doc.text(label, PAGE_MARGIN_LEFT + cols[key].x, y + 7, {
            width: cols[key].w,
        });
    });
    doc.y = y + headerHeight;
}
function drawBadge(doc, style, x, y, colW) {
    const badgeW = Math.min(colW - 4, 64);
    const badgeH = 15;
    doc.roundedRect(x, y, badgeW, badgeH, 7).fill(style.bg);
    doc
        .fontSize(6.5)
        .font("Helvetica-Bold")
        .fillColor(style.color)
        .text(style.label, x, y + 4.5, { width: badgeW, align: "center" });
}
// ==================== SECTION: FOOTER (SEMUA HALAMAN) ====================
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
            .text("Laporan Pantauan Stok", PAGE_MARGIN_LEFT, bottomY + 6, {
            width: 250,
            lineBreak: false,
        });
        doc.text(`Halaman ${i - range.start + 1} dari ${range.count}`, doc.page.width - PAGE_MARGIN_RIGHT - 150, bottomY + 6, { width: 150, align: "right", lineBreak: false });
        doc.page.margins.bottom = originalBottomMargin;
    }
}
