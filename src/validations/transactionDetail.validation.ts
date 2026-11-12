import z from "zod";
import { RequestUpdateTransactionDetailType } from "../models/transactionDetail.model";

export class TransactionDetailValidations {
  // update
  static readonly UPDATE = z
    .object({
      hargaJual: z.number().int().max(2147483647).optional(),
      diskon: z.number().int().max(2147483647).optional(),
      quantity: z.number().int().max(2147483647).optional(),
      produkId: z.number().int().max(2147483647).optional(),
    })
    .superRefine((data, ctx) => {
      if (
        data.hargaJual === undefined &&
        data.diskon === undefined &&
        data.quantity === undefined &&
        data.produkId === undefined
      ) {
        ctx.addIssue({
          code: "custom",
          message: "harga jual atau diskon atau quantity harus diisi",
          path: ["hargaJual"],
        });
        ctx.addIssue({
          code: "custom",
          message: "harga jual atau diskon atau quantity harus diisi",
          path: ["diskon"],
        });
        ctx.addIssue({
          code: "custom",
          message: "harga jual atau diskon atau quantity harus diisi",
          path: ["quantity"],
        });
        ctx.addIssue({
          code: "custom",
          message: "harga jual atau diskon atau quantity harus diisi",
          path: ["produkId"],
        });
      }
    })
    .strict() satisfies z.ZodType<RequestUpdateTransactionDetailType>;
}
