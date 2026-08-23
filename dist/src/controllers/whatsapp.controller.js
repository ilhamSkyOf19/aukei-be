"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.verifyWebhook = verifyWebhook;
exports.handleIncomingMessage = handleIncomingMessage;
const whatsapp_service_1 = require("../services/whatsapp.service");
const env_1 = require("../utils/env/env");
// ID tombol menu utama — dipakai untuk kirim & untuk mencocokkan balasan
const MENU_ALAMAT = "menu_alamat_toko";
const MENU_SEJARAH = "menu_sejarah_toko";
/**
 * GET /webhook
 * Dipanggil sekali oleh Meta saat kamu klik "Verifikasi dan simpan" di dashboard.
 */
function verifyWebhook(req, res) {
    const mode = req.query["hub.mode"];
    const token = req.query["hub.verify_token"];
    const challenge = req.query["hub.challenge"];
    if (mode === "subscribe" && token === env_1.ENV.WHATSAPP_VERIFY_TOKEN) {
        console.log("[Webhook] Verifikasi berhasil");
        res.status(200).send(challenge);
    }
    else {
        console.warn("[Webhook] Verifikasi gagal - token tidak cocok");
        res.sendStatus(403);
    }
}
/**
 * POST /webhook
 * Dipanggil setiap kali ada pesan masuk / update status dari pelanggan.
 */
async function handleIncomingMessage(req, res) {
    // Wajib balas 200 duluan secepatnya, biar Meta tidak retry berkali-kali.
    res.sendStatus(200);
    const body = req.body;
    try {
        const value = body?.entry?.[0]?.changes?.[0]?.value;
        const message = value?.messages?.[0];
        if (!message)
            return; // bukan pesan masuk (misal cuma update status), abaikan
        const from = message.from; // nomor pelanggan
        await (0, whatsapp_service_1.markAsRead)(message.id).catch(() => { });
        // Kasus 1: pelanggan kirim teks bebas -> anggap sebagai "mulai chat", kirim welcome + menu
        if (message.type === "text") {
            await sendWelcomeMenu(from);
            return;
        }
        // Kasus 2: pelanggan menekan tombol interactive
        if (message.type === "interactive" &&
            message.interactive?.type === "button_reply") {
            const buttonId = message.interactive.button_reply?.id;
            await handleMenuSelection(from, buttonId);
            return;
        }
        // Kasus lain (gambar, dokumen, dll) -> balasan default
        await (0, whatsapp_service_1.sendTextMessage)(from, "Maaf, saya hanya bisa membalas pesan teks atau pilihan menu 🙏");
    }
    catch (error) {
        console.error("[Webhook] Gagal memproses pesan:", error);
    }
}
/**
 * Kirim pesan selamat datang + menu pilihan (Alamat Toko / Sejarah Toko)
 */
async function sendWelcomeMenu(to) {
    await (0, whatsapp_service_1.sendButtonMenu)(to, "Selamat datang di Toko Kami! 👋\nSilakan pilih menu di bawah ini untuk informasi lebih lanjut:", [
        { id: MENU_ALAMAT, title: "📍 Alamat Toko" },
        { id: MENU_SEJARAH, title: "📖 Sejarah Toko" },
    ]);
}
/**
 * Logic balasan berdasarkan tombol yang dipilih pelanggan
 */
async function handleMenuSelection(to, buttonId) {
    switch (buttonId) {
        case MENU_ALAMAT:
            await (0, whatsapp_service_1.sendTextMessage)(to, "📍 *Alamat Toko Kami*\n\nJl. Contoh Raya No. 123, Palembang, Sumatera Selatan\n\nJam operasional: Senin - Sabtu, 09.00 - 20.00 WIB");
            break;
        case MENU_SEJARAH:
            await (0, whatsapp_service_1.sendTextMessage)(to, "📖 *Sejarah Toko Kami*\n\nToko kami berdiri sejak tahun 2015, bermula dari usaha kecil rumahan yang terus berkembang berkat kepercayaan pelanggan setia. Kini kami hadir untuk melayani kebutuhan kamu dengan lebih baik.");
            break;
        default:
            await (0, whatsapp_service_1.sendTextMessage)(to, "Maaf, pilihan tidak dikenali. Silakan coba lagi ya 🙏");
    }
    // Setelah menjawab, tawarkan menu lagi supaya pelanggan bisa lanjut eksplorasi
    await sendWelcomeMenu(to);
}
