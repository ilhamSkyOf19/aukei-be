import z from "zod";
import { ALLOWED_COMMANDS } from "../types/constant.types";
import { WebhookWhatsappType } from "../models/whatsapp.model";

export class WhatappValidations {
  static readonly ALLOWED_COMMANDS = z.enum(ALLOWED_COMMANDS);

  //   check number and message
  static readonly CHECK_NUMBER = z
    .object({
      phone: z
        .string()
        .min(10)
        .max(15)
        .regex(/^62\d+$/, {
          message: "Format nomor tidak valid",
        }),

      message: z
        .string()
        .trim()
        .transform((value) => value.toLowerCase()),
    })
    .strict() satisfies z.ZodType<WebhookWhatsappType>;
}
