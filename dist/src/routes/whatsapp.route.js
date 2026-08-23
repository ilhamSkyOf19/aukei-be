"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const whatsapp_controller_1 = require("../controllers/whatsapp.controller");
const webhookRoute = (0, express_1.Router)();
// verifikasi webhook (dipanggil sekali oleh Meta saat setup)
webhookRoute.get("/", whatsapp_controller_1.verifyWebhook);
// menerima pesan masuk dari pelanggan
webhookRoute.post("/", whatsapp_controller_1.handleIncomingMessage);
exports.default = webhookRoute;
