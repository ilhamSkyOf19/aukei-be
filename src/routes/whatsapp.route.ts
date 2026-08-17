import { Router } from "express";
import {
  handleIncomingMessage,
  verifyWebhook,
} from "../controllers/whatsapp.controller";

const webhookRoute: Router = Router();

// verifikasi webhook (dipanggil sekali oleh Meta saat setup)
webhookRoute.get("/", verifyWebhook);

// menerima pesan masuk dari pelanggan
webhookRoute.post("/", handleIncomingMessage);

export default webhookRoute;
