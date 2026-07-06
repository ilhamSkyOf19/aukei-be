import { SendMessageDto } from "../models/whatsapp.model";

export abstract class WhatsappService {
  abstract sendMessage(data: SendMessageDto): Promise<void>;
}
