import z from "zod";

import { STATUS_STOCK_OPNAME_TYPE } from "../types/constant.types";

import { PaginationType, SORT_ORDER } from "../models/pagination.model";

// ============================================================
// PENGAJUAN STOCK OPNAME VALIDATIONS
// ============================================================

export class PengajuanStockOpnameValidations {
  // ============================================================
  // PENGAJUAN
  // ============================================================
  //
  // Digunakan ketika admin mengajukan
  // stock opname untuk diverifikasi.
  //
  // ============================================================

  static readonly PENGAJUAN = z
    .object({
      stockOpnameId: z.number().int().max(2147483647),

      keterangan: z.string().trim().min(1).max(300).optional(),
    })
    .strict();

  // ============================================================
  // VERIFIKASI
  // ============================================================
  //
  // Owner dapat:
  //
  // APPROVED
  // REJECTED
  //
  // Jika REJECTED,
  // keterangan wajib diisi.
  //
  // ============================================================

  static readonly VERIFIKASI = z
    .object({
      stockOpnameId: z.number().int().max(2147483647),

      status: z.enum([
        STATUS_STOCK_OPNAME_TYPE.APPROVED,
        STATUS_STOCK_OPNAME_TYPE.REJECTED,
      ]),

      keterangan: z.string().trim().max(300).optional(),
    })
    .superRefine((data, ctx) => {
      const hasKeterangan =
        data.keterangan !== null &&
        data.keterangan !== undefined &&
        data.keterangan.trim().length > 0;

      /**
       * --------------------------------------------------------
       * REJECTED WAJIB MEMILIKI KETERANGAN
       * --------------------------------------------------------
       */
      if (data.status === STATUS_STOCK_OPNAME_TYPE.REJECTED && !hasKeterangan) {
        ctx.addIssue({
          code: "custom",
          path: ["keterangan"],
          message: "Keterangan harap diisi jika stock opname ditolak",
        });
      }
    })
    .strict();

  // ============================================================
  // CANCEL
  // ============================================================
  //
  // Digunakan untuk membatalkan
  // pengajuan stock opname.
  //
  // ============================================================

  static readonly CANCEL = z
    .object({
      stockOpnameId: z.number().int().max(2147483647),
    })
    .strict();

  // ============================================================
  // QUERY RIWAYAT
  // ============================================================
  //
  // Mengambil riwayat berdasarkan
  // stock opname tertentu.
  //
  // ============================================================

  static readonly QUERY_RIWAYAT = z
    .object({
      page: z.coerce.number().optional(),

      limit: z.coerce.number().optional(),

      search: z.string().trim().optional(),

      sort: z.enum(SORT_ORDER).optional(),

      stockOpnameId: z.coerce.number().int().max(2147483647),
    })
    .strict() satisfies z.ZodType<
    PaginationType & {
      stockOpnameId: number;
    }
  >;
}
