"use strict";
// services/pdf/riwayatTransaksiPelanggan.service.ts
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateRiwayatTransaksiPelangganPDF = generateRiwayatTransaksiPelangganPDF;
const pdfkit_1 = __importDefault(require("pdfkit"));
const helpers_1 = require("../helpers/helpers");
const currency_1 = require("../helpers/currency");
// ==================== KONFIGURASI DESAIN ====================
const COLORS = {
    primary: "#1E3A5F", // navy - header & judul
    accent: "#2563EB", // biru terang - highlight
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
// ==================== KONFIGURASI DESAIN ====================
const PAGE_MARGIN_TOP = 20;
const PAGE_MARGIN_BOTTOM = 20;
const PAGE_MARGIN_LEFT = 25;
const PAGE_MARGIN_RIGHT = 25;
// PAGE_MARGIN dipakai sebagai alias margin kiri di banyak fungsi (header, card, tabel)
// supaya tidak perlu ubah semua pemanggilan satu-satu
const PAGE_MARGIN = PAGE_MARGIN_LEFT;
const A4_WIDTH = 595.28; // pt, lebar halaman A4
// TABLE_WIDTH dihitung otomatis dari margin kiri+kanan, BUKAN hardcode lagi
const TABLE_WIDTH = A4_WIDTH - PAGE_MARGIN_LEFT - PAGE_MARGIN_RIGHT;
// ==================== HELPER FORMAT ====================
function formatMetodePembayaran(metode) {
    const map = {
        TRANSFER: "Transfer",
        CASH: "Tunai",
        QRIS: "QRIS",
        TEMPO: "Tempo",
    };
    return map[metode] ?? metode;
}
function getStatusStyle(status, statusTempo) {
    if (statusTempo) {
        switch (statusTempo) {
            case "PAID":
                return { label: "Lunas", bg: COLORS.successBg, color: COLORS.success };
            case "UNPAID":
                return {
                    label: "Belum Lunas",
                    bg: COLORS.warningBg,
                    color: COLORS.warning,
                };
            case "PARTIAL":
                return {
                    label: "Berjalan",
                    bg: COLORS.warningBg,
                    color: COLORS.warning,
                };
            default:
                return {
                    label: statusTempo,
                    bg: COLORS.bgLight,
                    color: COLORS.textMuted,
                };
        }
    }
    else {
        switch (status) {
            case "COMPLETED":
                return {
                    label: "Selesai",
                    bg: COLORS.successBg,
                    color: COLORS.success,
                };
            case "CANCELLED":
                return { label: "Batal", bg: COLORS.dangerBg, color: COLORS.danger };
            default:
                return { label: status, bg: COLORS.bgLight, color: COLORS.textMuted };
        }
    }
}
function maskNoWa(noWa) {
    // opsional: tampilkan apa adanya, di sini ditampilkan penuh
    return (0, helpers_1.formatPhoneNumber)(noWa);
}
// ==================== MAIN SERVICE ====================
/**
 * Generate PDF riwayat transaksi pelanggan.
 * Return-nya adalah instance PDFDocument (readable stream) yang bisa
 * di-pipe langsung ke response, atau ke file write stream.
 *
 * Contoh pemakaian di controller:
 *   const doc = generateRiwayatTransaksiPelangganPDF(payload);
 *   res.setHeader("Content-Type", "application/pdf");
 *   doc.pipe(res);
 *   doc.end();
 */
function generateRiwayatTransaksiPelangganPDF(payload) {
    const { pelanggan, statistik, transaksi } = payload.data;
    const doc = new pdfkit_1.default({
        size: "A4",
        margins: {
            top: PAGE_MARGIN_TOP,
            bottom: PAGE_MARGIN_BOTTOM,
            left: PAGE_MARGIN_LEFT,
            right: PAGE_MARGIN_RIGHT,
        },
        bufferPages: true, // penting agar bisa tulis footer setelah semua halaman selesai
        info: {
            Title: `Riwayat Transaksi - ${pelanggan.nama}`,
            Author: "Sistem Kasir",
        },
    });
    drawHeader(doc);
    drawCustomerCard(doc, pelanggan);
    if (statistik) {
        drawStatistikCards(doc, statistik);
    }
    if (transaksi && transaksi.length > 0) {
        drawTransaksiTable(doc, transaksi);
    }
    else {
        doc
            .fontSize(10)
            .fillColor(COLORS.textMuted)
            .text("Belum ada data transaksi untuk pelanggan ini.", PAGE_MARGIN, doc.y + 20, {
            width: TABLE_WIDTH,
            align: "center",
        });
    }
    drawFooterAllPages(doc, pelanggan.nama);
    return doc;
}
// ==================== SECTION: HEADER ====================
function drawHeader(doc) {
    // Bar warna di atas
    doc.rect(0, 0, doc.page.width, 90).fill(COLORS.primary);
    doc
        .fillColor(COLORS.white)
        .fontSize(20)
        .font("Helvetica-Bold")
        .text("Riwayat Transaksi Pelanggan", PAGE_MARGIN, 28);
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
    })}`, PAGE_MARGIN, 55);
    doc.y = 110;
    doc.fillColor(COLORS.textDark);
}
// ==================== SECTION: CUSTOMER CARD ====================
function drawCustomerCard(doc, pelanggan) {
    const startY = doc.y;
    const cardHeight = 60;
    doc
        .roundedRect(PAGE_MARGIN, startY, TABLE_WIDTH, cardHeight, 6)
        .fill(COLORS.bgCard)
        .strokeColor(COLORS.border)
        .lineWidth(1)
        .roundedRect(PAGE_MARGIN, startY, TABLE_WIDTH, cardHeight, 6)
        .stroke();
    const textX = PAGE_MARGIN + 16;
    doc
        .fillColor(COLORS.textMuted)
        .fontSize(8)
        .font("Helvetica")
        .text("NAMA PELANGGAN", textX, startY + 12);
    doc
        .fillColor(COLORS.textDark)
        .fontSize(13)
        .font("Helvetica-Bold")
        .text(pelanggan.nama, textX, startY + 24);
    const midX = PAGE_MARGIN + TABLE_WIDTH / 2;
    doc
        .fillColor(COLORS.textMuted)
        .fontSize(8)
        .font("Helvetica")
        .text("NO. WHATSAPP", midX, startY + 12);
    doc
        .fillColor(COLORS.textDark)
        .fontSize(13)
        .font("Helvetica-Bold")
        .text(maskNoWa(pelanggan.noWa), midX, startY + 24);
    // Badge status aktif
    const badge = pelanggan.isActive
        ? { label: "Aktif", bg: COLORS.successBg, color: COLORS.success }
        : { label: "Tidak Aktif", bg: COLORS.dangerBg, color: COLORS.danger };
    const badgeW = 60;
    const badgeX = PAGE_MARGIN + TABLE_WIDTH - badgeW - 16;
    doc.roundedRect(badgeX, startY + 20, badgeW, 20, 10).fill(badge.bg);
    doc
        .fillColor(badge.color)
        .fontSize(9)
        .font("Helvetica-Bold")
        .text(badge.label, badgeX, startY + 26, { width: badgeW, align: "center" });
    doc.y = startY + cardHeight + 20;
    doc.fillColor(COLORS.textDark);
}
// ==================== KONFIGURASI TABEL (PROPORSIONAL) ====================
// rasio lebar tiap kolom terhadap TABLE_WIDTH, total harus = 1
const TABLE_COLS = {
    no: { x: 10, w: 40 }, // end: 50
    nomor: { x: 50, w: 125 }, // end: 175
    tanggal: { x: 175, w: 100 }, // end: 275
    metode: { x: 275, w: 75 }, // end: 350
    item: { x: 350, w: 45 }, // end: 395
    bayar: { x: 395, w: 100 }, // end: 495
    status: { x: 465, w: 50 }, // end: 545 (= TABLE_WIDTH)
};
// ==================== SECTION: STATISTIK CARDS ====================
function drawStatistikCards(doc, statistik) {
    doc
        .fontSize(11)
        .font("Helvetica-Bold")
        .fillColor(COLORS.textDark)
        .text("Ringkasan Statistik", PAGE_MARGIN, doc.y);
    doc.moveDown(0.6);
    const items = [
        {
            label: "Total Transaksi",
            value: `${(0, currency_1.formatAngka)(statistik.totalTransaksi)}x`,
        },
        { label: "Total Omzet", value: (0, currency_1.formatRupiah)(statistik.totalOmzet) },
        {
            label: "Rata-rata / Transaksi",
            value: (0, currency_1.formatRupiah)(statistik.totalRataRataTransaksi),
        },
        {
            label: "Produk Terjual",
            value: `${(0, currency_1.formatAngka)(statistik.totalProdukTerjual)} produk`,
        },
        {
            label: "Item Terjual",
            value: `${(0, currency_1.formatAngka)(statistik.totalItemTerjual)} item`,
        },
    ];
    const gap = 8;
    const cardW = (TABLE_WIDTH - gap * (items.length - 1)) / items.length;
    const cardH = 55;
    const startY = doc.y;
    items.forEach((item, i) => {
        const x = PAGE_MARGIN + i * (cardW + gap);
        doc.roundedRect(x, startY, cardW, cardH, 5).fill(COLORS.bgLight);
        doc.rect(x, startY, 3, cardH).fill(COLORS.accent);
        doc
            .fillColor(COLORS.textMuted)
            .fontSize(7)
            .font("Helvetica")
            .text(item.label.toUpperCase(), x + 10, startY + 10, {
            width: cardW - 16,
        });
        doc
            .fillColor(COLORS.primary)
            .fontSize(10)
            .font("Helvetica-Bold")
            .text(item.value, x + 10, startY + 28, { width: cardW - 16 });
    });
    doc.y = startY + cardH + 24;
    doc.fillColor(COLORS.textDark);
}
// ==================== SECTION: TABEL TRANSAKSI ====================
function drawTransaksiTable(doc, transaksi) {
    doc
        .fontSize(11)
        .font("Helvetica-Bold")
        .fillColor(COLORS.textDark)
        .text("Detail Transaksi", PAGE_MARGIN, doc.y);
    doc.moveDown(0.6);
    drawTableHeader(doc);
    const rowHeight = 26;
    transaksi.forEach((trx, index) => {
        // cek apakah butuh halaman baru
        if (doc.y + rowHeight > doc.page.height - 70) {
            doc.addPage();
            doc.y = PAGE_MARGIN;
            drawTableHeader(doc);
        }
        const y = doc.y;
        const isEven = index % 2 === 0;
        if (isEven) {
            doc.rect(PAGE_MARGIN, y, TABLE_WIDTH, rowHeight).fill(COLORS.bgCard);
        }
        doc.fillColor(COLORS.textDark).fontSize(8.5).font("Helvetica");
        const rowY = y + 8;
        const baseX = PAGE_MARGIN;
        doc.text(String(index + 1), baseX + TABLE_COLS.no.x, rowY, {
            width: TABLE_COLS.no.w,
        });
        doc
            .font("Helvetica-Bold")
            .text(trx.nomorTransaksi ?? "", baseX + TABLE_COLS.nomor.x, rowY, {
            width: TABLE_COLS.nomor.w,
        });
        doc
            .font("Helvetica")
            .fillColor(COLORS.textMuted)
            .text(trx.completedAt ? (0, helpers_1.formatTanggalPanjang)(trx.completedAt) : "-", baseX + TABLE_COLS.tanggal.x, rowY, {
            width: TABLE_COLS.tanggal.w,
        });
        doc
            .fillColor(COLORS.textDark)
            .text(trx.metodePembayaran
            ? formatMetodePembayaran(trx.metodePembayaran)
            : "-", baseX + TABLE_COLS.metode.x, rowY, {
            width: TABLE_COLS.metode.w,
        });
        doc.text(String(trx.totalItem), baseX + TABLE_COLS.item.x, rowY, {
            width: TABLE_COLS.item.w,
        });
        doc
            .font("Helvetica-Bold")
            .fillColor(COLORS.primary)
            .text((0, currency_1.formatRupiah)(trx.totalBayar), baseX + TABLE_COLS.bayar.x, rowY, {
            width: TABLE_COLS.bayar.w,
        });
        drawStatusBadge({
            doc,
            status: trx.status,
            statusTempo: trx.statusTempo,
            x: baseX + TABLE_COLS.status.x,
            y: y + 5,
        });
        doc.y = y + rowHeight;
        // garis pemisah antar baris
        doc
            .moveTo(PAGE_MARGIN, doc.y)
            .lineTo(PAGE_MARGIN + TABLE_WIDTH, doc.y)
            .strokeColor(COLORS.border)
            .lineWidth(0.5)
            .stroke();
    });
}
function drawTableHeader(doc) {
    const y = doc.y;
    const headerH = 24;
    doc.rect(PAGE_MARGIN, y, TABLE_WIDTH, headerH).fill(COLORS.primary);
    const headers = [
        ["No", "no"],
        ["Nomor Transaksi", "nomor"],
        ["Tanggal", "tanggal"],
        ["Metode", "metode"],
        ["Item", "item"],
        ["Total Bayar", "bayar"],
        ["Status", "status"],
    ];
    doc.fillColor(COLORS.white).fontSize(8).font("Helvetica-Bold");
    headers.forEach(([label, key]) => {
        doc.text(label, PAGE_MARGIN + TABLE_COLS[key].x, y + 8, {
            width: TABLE_COLS[key].w,
        });
    });
    doc.y = y + headerH;
}
function drawStatusBadge(params) {
    const { doc, status, x, y, statusTempo } = params;
    const style = getStatusStyle(status, statusTempo);
    const badgeW = 65;
    const badgeH = 16;
    doc.roundedRect(x, y, badgeW, badgeH, 8).fill(style.bg);
    doc
        .fillColor(style.color)
        .fontSize(7.5)
        .font("Helvetica-Bold")
        .text(style.label, x, y + 4.5, { width: badgeW, align: "center" });
}
// ==================== SECTION: FOOTER (SEMUA HALAMAN) ====================
function drawFooterAllPages(doc, namaPelanggan) {
    const range = doc.bufferedPageRange();
    for (let i = range.start; i < range.start + range.count; i++) {
        doc.switchToPage(i);
        const originalBottomMargin = doc.page.margins.bottom;
        doc.page.margins.bottom = 0;
        const bottomY = doc.page.height - 45;
        doc
            .moveTo(PAGE_MARGIN_LEFT, bottomY)
            .lineTo(doc.page.width - PAGE_MARGIN_RIGHT, bottomY) // <-- diubah dari PAGE_MARGIN
            .strokeColor(COLORS.border)
            .lineWidth(0.5)
            .stroke();
        doc
            .fontSize(8)
            .font("Helvetica")
            .fillColor(COLORS.textMuted)
            .text(`Riwayat Transaksi - ${namaPelanggan}`, PAGE_MARGIN_LEFT, bottomY + 8, {
            width: 250,
            lineBreak: false,
        });
        doc.text(`Halaman ${i - range.start + 1} dari ${range.count}`, doc.page.width - PAGE_MARGIN_RIGHT - 150, // <-- diubah dari PAGE_MARGIN
        bottomY + 8, { width: 150, align: "right", lineBreak: false });
        doc.page.margins.bottom = originalBottomMargin;
    }
}
