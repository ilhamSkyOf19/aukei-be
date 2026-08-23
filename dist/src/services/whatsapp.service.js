"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendTextMessage = sendTextMessage;
exports.sendButtonMenu = sendButtonMenu;
exports.markAsRead = markAsRead;
const axios_1 = __importDefault(require("axios"));
const PHONE_NUMBER_ID = process.env.WHATSAPP_PHONE_NUMBER_ID;
const ACCESS_TOKEN = process.env.WHATSAPP_ACCESS_TOKEN;
const API_VERSION = process.env.WHATSAPP_API_VERSION || "v20.0";
const BASE_URL = `https://graph.facebook.com/${API_VERSION}/${PHONE_NUMBER_ID}/messages`;
const client = axios_1.default.create({
    baseURL: BASE_URL,
    headers: {
        Authorization: `Bearer ${ACCESS_TOKEN}`,
        "Content-Type": "application/json",
    },
});
/**
 * Kirim pesan teks biasa
 */
async function sendTextMessage(to, text) {
    await client.post("", {
        messaging_product: "whatsapp",
        to,
        type: "text",
        text: { body: text },
    });
}
/**
 * Kirim pesan interactive dengan tombol (maks 3 tombol)
 */
async function sendButtonMenu(to, bodyText, buttons) {
    await client.post("", {
        messaging_product: "whatsapp",
        to,
        type: "interactive",
        interactive: {
            type: "button",
            body: { text: bodyText },
            action: {
                buttons: buttons.map((btn) => ({
                    type: "reply",
                    reply: { id: btn.id, title: btn.title },
                })),
            },
        },
    });
}
/**
 * Tandai pesan sebagai sudah dibaca (opsional, tapi bagus untuk UX)
 */
async function markAsRead(messageId) {
    await client.post("", {
        messaging_product: "whatsapp",
        status: "read",
        message_id: messageId,
    });
}
