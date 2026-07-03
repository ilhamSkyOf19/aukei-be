import z from "zod";
import { DetailsForCreate } from "../models/transaction.model";
import {
  CreateKeranjangType,
  UpdateKeranjangType,
} from "../models/keranjang.model";

export class KeranjangValidations {
  private static readonly detailsSchema = z
    .object({
      produkId: z.number().int().positive().max(2147483647),
      diskon: z.number().int().max(2147483647),
      hargaJual: z.number().int().max(2147483647),
      quantity: z.number().int().max(2147483647),
    })
    .strict() satisfies z.ZodType<DetailsForCreate>;

  // create transaction
  static readonly CREATE = z
    .object({
      pelangganId: z.number().int().positive().max(2147483647),
      details: z.array(this.detailsSchema).min(1),
    })
    .superRefine((data, ctx) => {
      // check details produk id
      const produkIds = data.details.map((detail) => detail.produkId);
      if (produkIds.length !== new Set(produkIds).size) {
        ctx.addIssue({
          code: "custom",
          message: "produk id tidak boleh sama",
          path: ["details"],
        });
      }
    })
    .strict() satisfies z.ZodType<CreateKeranjangType>;

  // update transaction
  static readonly UPDATE = z
    .object({
      details: z.array(this.detailsSchema).min(1),
    })
    .superRefine((data, ctx) => {
      // check details produk id
      const produkIds = data.details.map((detail) => detail.produkId);
      if (produkIds.length !== new Set(produkIds).size) {
        ctx.addIssue({
          code: "custom",
          message: "produk id tidak boleh sama",
          path: ["details"],
        });
      }
    })
    .strict() satisfies z.ZodType<UpdateKeranjangType>;

  // id and pelanggan id params
  static readonly PARAMS_ID_AND_PELANGGAN_ID = z
    .object({
      id: z.coerce.number().int().positive().max(2147483647),
      pelangganId: z.coerce.number().int().positive().max(2147483647),
    })
    .strict() satisfies z.ZodType<{ id: number; pelangganId: number }>;

  // id and produk id params
  static readonly PARAMS_ID_AND_PRODUK_ID = z
    .object({
      id: z.coerce.number().int().positive().max(2147483647),
      produkId: z.coerce.number().int().positive().max(2147483647),
    })
    .strict() satisfies z.ZodType<{ id: number; produkId: number }>;
}
