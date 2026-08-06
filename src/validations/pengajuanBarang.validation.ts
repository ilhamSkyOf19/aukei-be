import z from "zod";
import { STATUS_INVENTORI_TYPE } from "../types/constant.types";
import { unwatchFile } from "node:fs";
import { PaginationType, SORT_ORDER } from "../models/pagination.model";

export class PengajuanBarangValidations {
  // pengajuan
  static readonly PENGAJUAN = z
    .object({
      barangMasukId: z.number().int().max(2147483647).optional(),
      barangKeluarId: z.number().int().max(2147483647).optional(),
      keterangan: z.string().min(1).max(300).optional(),
    })
    .superRefine((data, ctx) => {
      const hasBarangMasukId =
        data.barangMasukId !== null && data.barangMasukId !== undefined;
      const hasBarangKeluarId =
        data.barangKeluarId !== null && data.barangKeluarId !== undefined;

      // check
      if (!hasBarangMasukId && !hasBarangKeluarId) {
        ctx.addIssue({
          code: "custom",
          message: "Salah satu data harus diisi",
        });
      }

      // check
      if (hasBarangMasukId && hasBarangKeluarId) {
        ctx.addIssue({
          code: "custom",
          message: "Hanya boleh mengisi salah satu data barang",
        });
      }
    })
    .strict() satisfies z.ZodType<{
    barangMasukId?: number;
    // TYPO
    barnagKeluarId?: number;
    keterangan?: string;
  }>;

  // verifikasi
  static readonly VERIFIKASI = z
    .object({
      barangMasukId: z.number().int().max(2147483647).optional(),
      barangKeluarId: z.number().int().max(2147483647).optional(),
      status: z.enum([
        STATUS_INVENTORI_TYPE.POSTED,
        STATUS_INVENTORI_TYPE.REJECTED,
      ]),
      keterangan: z.string().trim().max(300).optional(),
    })
    .superRefine((data, ctx) => {
      const hasBarangMasukId =
        data.barangMasukId !== null && data.barangMasukId !== undefined;
      const hasBarangKeluarId =
        data.barangKeluarId !== null && data.barangKeluarId !== undefined;
      const hasKeterangan =
        data.keterangan !== null && data.keterangan !== undefined;

      // check status and keterangan
      if (data.status === STATUS_INVENTORI_TYPE.REJECTED && !hasKeterangan) {
        return ctx.addIssue({
          code: "custom",
          message: "Keterangan harap diisi jika status rejected",
        });
      }

      // check
      if (!hasBarangMasukId && !hasBarangKeluarId) {
        return ctx.addIssue({
          code: "custom",
          message: "Salah satu data harus diisi",
        });
      }

      // check
      if (hasBarangMasukId && hasBarangKeluarId) {
        return ctx.addIssue({
          code: "custom",
          message: "Hanya boleh mengisi salah satu data barang",
        });
      }
    })
    .strict() satisfies z.ZodType<{
    barangMasukId?: number;
    barnagKeluarId?: number;
    status: Exclude<STATUS_INVENTORI_TYPE, "DRAF" | "PENDING">;
    keterangan?: string;
  }>;

  // cancel
  static readonly CANCEL = z
    .object({
      barangMasukId: z.number().int().max(2147483647).optional(),
      barangKeluarId: z.number().int().max(2147483647).optional(),
    })
    .superRefine((data, ctx) => {
      const hasBarangMasukId =
        data.barangMasukId !== null && data.barangMasukId !== undefined;
      const hasBarangKeluarId =
        data.barangKeluarId !== null && data.barangKeluarId !== undefined;

      // check
      if (!hasBarangMasukId && !hasBarangKeluarId) {
        return ctx.addIssue({
          code: "custom",
          message: "Salah satu data harus diisi",
        });
      }

      // check
      if (hasBarangMasukId && hasBarangKeluarId) {
        return ctx.addIssue({
          code: "custom",
          message: "Hanya boleh mengisi salah satu data barang",
        });
      }
    })
    .strict() satisfies z.ZodType<{
    barangMasukId?: number;
    barnagKeluarId?: number;
  }>;

  // query riwayat
  static readonly QUERY_RIWAYAT = z
    .object({
      page: z.coerce.number().optional(),

      limit: z.coerce.number().optional(),

      search: z.string().trim().optional(),

      sort: z.enum(SORT_ORDER).optional(),

      barangMasukId: z.coerce.number().int().max(2147483647).optional(),

      barangKeluarId: z.coerce.number().int().max(2147483647).optional(),
    })
    .superRefine((data, ctx) => {
      const hasBarangMasukId =
        data.barangMasukId !== null && data.barangMasukId !== undefined;
      const hasBarangKeluarId =
        data.barangKeluarId !== null && data.barangKeluarId !== undefined;

      // check
      if (!hasBarangMasukId && !hasBarangKeluarId) {
        return ctx.addIssue({
          code: "custom",
          message: "Salah satu data harus diisi",
        });
      }

      // check
      if (hasBarangMasukId && hasBarangKeluarId) {
        return ctx.addIssue({
          code: "custom",
          message: "Hanya boleh mengisi salah satu data barang",
        });
      }
    })
    .strict() satisfies z.ZodType<
    PaginationType & {
      barangMasukId?: number;
      barnagKeluarId?: number;
    }
  >;
}
