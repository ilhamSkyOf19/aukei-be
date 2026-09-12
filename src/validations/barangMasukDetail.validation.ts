import { z } from "zod";
import {
  CreateBarangMasukDetailType,
  UpdateBarangMasukDetailType,
} from "../models/barangMasukDetail.model";
import { STATUS_INVENTORI_TYPE } from "../types/constant.types";

export class BarangMasukDetailValidation {
  static readonly PARAMS_ID_AND_STATUS = z
    .object({
      id: z.coerce.number().int().positive(),
      status: z.enum(["draft", "posted", "rejected"]),
    })
    .strict() as z.ZodType<{
    id: number;
    status: Lowercase<STATUS_INVENTORI_TYPE>;
  }>;

  // create barang masuk detail
  static readonly CREATE = z
    .object({
      barangMasukId: z.number().int().positive().max(2147483647),
      jumlahBox: z.number().int().positive().max(2147483647).optional(),
      jumlahStok: z.number().int().positive().max(2147483647).optional(),
      hargaBeli: z.number().int().positive().max(2147483647).optional(),
      produkId: z.array(z.number().int().positive().max(2147483647)).min(1),
    })
    .superRefine((data, ctx) => {
      const hasJumlahBox = data.jumlahBox !== undefined;
      const hasJumlahStok = data.jumlahStok !== undefined;

      // Tidak boleh diisi bersamaan
      if (hasJumlahBox && hasJumlahStok) {
        ctx.addIssue({
          code: "custom",
          path: ["jumlahBox"],
          message: "Jumlah box dan jumlah stok tidak boleh diisi bersamaan",
        });

        ctx.addIssue({
          code: "custom",
          path: ["totalItem"],
          message: "Jumlah box dan jumlah stok tidak boleh diisi bersamaan",
        });
      }

      // Salah satu wajib diisi
      if (!hasJumlahBox && !hasJumlahStok) {
        ctx.addIssue({
          code: "custom",
          path: ["jumlahBox"],
          message: "Jumlah box atau jumlah stok wajib diisi",
        });

        ctx.addIssue({
          code: "custom",
          path: ["totalItem"],
          message: "Jumlah box atau jumlah stok wajib diisi",
        });
      }
    })
    .strict() satisfies z.ZodType<CreateBarangMasukDetailType>;

  // update barang masuk detail
  static readonly UPDATE = z
    .object({
      produkId: z
        .number("Produk tidak valid")
        .int()
        .positive("Produk tidak valid")
        .max(2147483647)
        .optional(),

      jumlahBox: z
        .number("Jumlah box tidak valid")
        .int()
        .positive("Jumlah box harus lebih dari 0")
        .max(2147483647)
        .optional(),

      jumlahStok: z
        .number("Jumlah stok tidak valid")
        .int()
        .positive("Jumlah stok harus lebih dari 0")
        .max(2147483647)
        .optional(),

      hargaBeli: z
        .number("Harga Beli tidak valid")
        .int()
        .max(2147483647, "Harga Beli terlalu besar")
        .optional(),
    })
    .superRefine((data, ctx) => {
      const hasJumlahBox = data.jumlahBox !== undefined;
      const hasJumlahStok = data.jumlahStok !== undefined;

      if (hasJumlahBox && hasJumlahStok) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["jumlahBox"],
          message: "Jumlah box dan jumlah stok tidak boleh diisi bersamaan",
        });

        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["jumlahStok"],
          message: "Jumlah box dan jumlah stok tidak boleh diisi bersamaan",
        });
      }
    })
    .strict();
}
