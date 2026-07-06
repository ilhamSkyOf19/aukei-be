import { Request, Response } from "express";
import { WebhookWhatsappType } from "../models/whatsapp.model";
import { validation } from "../middlewares/validation.middleware";
import { WhatappValidations } from "../validations/whatsapp.validation";
import { PelangganServices } from "../services/pelanggan.service";
import { ALLOWED_COMMANDS, HELP_MESSAGE } from "../types/constant.types";
import { TransactionServices } from "../services/transaction.service";

export class WhatsAppControllers {
  // web hook
  static async webhook(
    req: Request<{}, {}, WebhookWhatsappType>,
    res: Response,
  ) {
    try {
      const { message, phone } = req.body;

      //   check phone
      const pelanggan = await PelangganServices.findByNoWa(phone);

      if (!pelanggan)
        return res
          .status(200)
          .json({ message: "Nomor whatsapp anda tidak terdaftar" });

      // validasi command
      const command = WhatappValidations.ALLOWED_COMMANDS.safeParse(
        message.trim().toLowerCase(),
      );

      // check
      switch (command.data) {
        case ALLOWED_COMMANDS.INVOICE:
          return res.status(200).json({
            reply: "📄 Silakan kirim nomor invoice.\n\nContoh:\nINV-2026001",
          });

        case ALLOWED_COMMANDS.STRUK: {
          const transaksi = await TransactionServices.findTodayByPelanggan({
            pelangganId: pelanggan.id,
          });

          if (!transaksi) {
            return res.status(200).json({
              reply:
                "🧾 Informasi Transaksi\n\nMaaf, Anda tidak memiliki transaksi pada hari ini.",
            });
          }

          const pesan =
            "🧾 Transaksi Hari Ini\n\n" +
            transaksi
              .map(
                (item, index) =>
                  `${index + 1}. ${item.kode}\n` +
                  `   Total : Rp${item.total.toLocaleString("id-ID")}`,
              )
              .join("\n\n");

          return res.status(200).json({
            reply: pesan,
          });
        }

        default:
          return res.status(200).json({
            reply: HELP_MESSAGE,
          });
      }
    } catch (error) {
      return res.status(200).json({
        reply:
          "Maaf, terjadi kesalahan pada sistem. Silakan coba beberapa saat lagi.",
      });
    }
  }
}
