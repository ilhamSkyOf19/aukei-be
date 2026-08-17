import axios from "axios";

const PHONE_NUMBER_ID = process.env.WHATSAPP_PHONE_NUMBER_ID as string;
const ACCESS_TOKEN = process.env.WHATSAPP_ACCESS_TOKEN as string;
const API_VERSION = process.env.WHATSAPP_API_VERSION || "v20.0";

const BASE_URL = `https://graph.facebook.com/${API_VERSION}/${PHONE_NUMBER_ID}/messages`;

const client = axios.create({
  baseURL: BASE_URL,
  headers: {
    Authorization: `Bearer ${ACCESS_TOKEN}`,
    "Content-Type": "application/json",
  },
});

/**
 * Kirim pesan teks biasa
 */
export async function sendTextMessage(to: string, text: string): Promise<void> {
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
export async function sendButtonMenu(
  to: string,
  bodyText: string,
  buttons: { id: string; title: string }[],
): Promise<void> {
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
export async function markAsRead(messageId: string): Promise<void> {
  await client.post("", {
    messaging_product: "whatsapp",
    status: "read",
    message_id: messageId,
  });
}
