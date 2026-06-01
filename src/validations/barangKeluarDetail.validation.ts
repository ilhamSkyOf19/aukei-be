import { z } from "zod";
import { CreateBarangKeluarDetailType } from "../models/barangKeluarDetail.model";

export class BarangKeluarDetailValidation {
  // schema produk
  private static readonly produkSchema = z
    .object({
      id: z.coerce.number().int().positive().max(2147483647),
      jumlahStok: z.coerce.number().int().positive().max(2147483647),
    })
    .strict() satisfies z.ZodType<{ id: number; jumlahStok: number }>;

  static readonly PARAMS_ID = z
    .object({
      id: z.coerce.number().int().positive(),
    })
    .strict() as z.ZodType<{ id: number }>;

  // create barang Keluar detail
  static readonly CREATE = z
    .object({
      barangKeluarId: z.coerce.number().int().positive().max(2147483647),
      produks: z.array(this.produkSchema),
    })
    .superRefine((data, ctx) => {
      // check same id produk
      const produkIds = data.produks.map((produk) => produk.id);
      if (produkIds.length !== new Set(produkIds).size) {
        ctx.addIssue({
          code: "custom",
          message: "produk tidak boleh sama",
          path: ["produks"],
        });
      }
    })
    .strict() satisfies z.ZodType<CreateBarangKeluarDetailType>;
}
