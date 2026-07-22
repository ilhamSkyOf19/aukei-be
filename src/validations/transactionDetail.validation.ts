import z from "zod";
import { UpdateHargaAndDiskonForRequestType } from "../models/transactionDetail.model";

export class TransactionDetailValidations {
  // update
  static readonly UPDATE = z
    .object({
      hargaJual: z.number().int().max(2147483647).optional(),
      diskon: z.number().int().max(2147483647).optional(),
    })
    .superRefine((data, ctx) => {
      if (data.hargaJual !== undefined && data.diskon !== undefined) {
        ctx.addIssue({
          code: "custom",
          message: "harga jual dan diskon tidak boleh diisi bersamaan",
          path: ["hargaJual"],
        });
        ctx.addIssue({
          code: "custom",
          message: "harga jual dan diskon tidak boleh diisi bersamaan",
          path: ["diskon"],
        });
      }

      if (data.hargaJual === undefined && data.diskon === undefined) {
        ctx.addIssue({
          code: "custom",
          message: "harga jual atau diskon harus diisi",
          path: ["hargaJual"],
        });
        ctx.addIssue({
          code: "custom",
          message: "harga jual atau diskon harus diisi",
          path: ["diskon"],
        });
      }
    })
    .strict() satisfies z.ZodType<UpdateHargaAndDiskonForRequestType>;
}
