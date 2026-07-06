export interface WebhookWhatsappType {
  phone: string;
  message: string;
}

export interface SendMessageDto {
  phone: string;
  message: string;
}

export interface SendDocumentDto {
  phone: string;
  url: string;
  filename: string;
}
