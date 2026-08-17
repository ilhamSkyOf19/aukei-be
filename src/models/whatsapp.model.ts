// Struktur payload webhook masuk dari Meta (disederhanakan, hanya field yang dipakai)

export interface WhatsAppWebhookPayload {
  object: string;
  entry: WhatsAppEntry[];
}

interface WhatsAppEntry {
  id: string;
  changes: WhatsAppChange[];
}

interface WhatsAppChange {
  field: string;
  value: {
    messaging_product: string;
    metadata: {
      display_phone_number: string;
      phone_number_id: string;
    };
    contacts?: { profile: { name: string }; wa_id: string }[];
    messages?: WhatsAppIncomingMessage[];
  };
}

interface WhatsAppIncomingMessage {
  from: string; // nomor pengirim
  id: string;
  timestamp: string;
  type: "text" | "interactive" | "button" | "image" | "document" | string;
  text?: { body: string };
  interactive?: {
    type: "button_reply" | "list_reply";
    button_reply?: { id: string; title: string };
    list_reply?: { id: string; title: string; description?: string };
  };
}
