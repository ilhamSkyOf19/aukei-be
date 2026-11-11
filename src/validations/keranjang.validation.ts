import z from "zod";
import { RequestCreateTransactionDetailType } from "../models/transaction.model";
import { RequestUpdateKeranjangType } from "../models/keranjang.model";

export class KeranjangValidations {
  private static readonly detailsSchema = z
    .object({
      produkId: z.number().int().positive().max(2147483647),
      diskon: z.number().int().max(2147483647),
      hargaJual: z.number().int().max(2147483647),
      quantity: z.number().int().max(2147483647),
    })
    .strict() satisfies z.ZodType<RequestCreateTransactionDetailType>;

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
    .strict() satisfies z.ZodType<RequestUpdateKeranjangType>;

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
