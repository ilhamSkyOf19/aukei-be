import z from "zod";

import { RETURN_STATUS, STATUS_INVENTORI_TYPE } from "../types/constant.types";

import { PaginationType, SORT_ORDER } from "../models/pagination.model";
import {
  AddReturnDetailByIdRequestType,
  AddReturnDetailRequestType,
  CreateReturnRequestType,
  DeleteReturnDetailParamsType,
  UpdateReturnDetailParamsType,
  UpdateReturnDetailRequestType,
} from "../models/return.model";

export class ReturnValidations {
  /**
   * ============================================================
   * ADD RETURN DETAIL
   * ============================================================
   */
  static readonly ADD_RETURN_DETAIL = z
    .object({
      transactionId: z.number("transactionId wajib diisi").int().positive(),

      transactionDetailId: z
        .number("transactionDetailId wajib diisi")
        .int()
        .positive(),
    })
    .strict() satisfies z.ZodType<AddReturnDetailRequestType>;

  /**
   * ============================================================
   * ADD RETURN DETAIL BY ID
   * ============================================================
   */
  static readonly ADD_RETURN_DETAIL_BY_ID = z
    .object({
      returnId: z.number("reeturn id wajib diisi").int().positive(),

      transactionId: z.number("transactionId wajib diisi").int().positive(),

      transactionDetailId: z
        .number("transactionDetailId wajib diisi")
        .int()
        .positive(),
    })
    .strict() satisfies z.ZodType<AddReturnDetailByIdRequestType>;

  /**
   * ============================================================
   * DELETE RETURN DETAIL
   * ============================================================
   */
  static readonly DELETE_RETURN_DETAIL = z
    .object({
      returnTransactionId: z.coerce
        .number("returnTransactionId wajib diisi")
        .int()
        .positive(),

      returnDetailId: z.coerce
        .number("returnDetailId wajib diisi")
        .int()
        .positive(),
    })
    .strict() satisfies z.ZodType<DeleteReturnDetailParamsType>;

  /**
   * ============================================================
   * OLD CREATE
   * ============================================================
   *
   * Tetap dipertahankan sementara selama endpoint lama belum
   * dihapus dari project.
   */
  static readonly CREATE = z
    .object({
      transactionId: z.number("transactionId wajib diisi").int().positive(),

      keterangan: z.string().trim().max(300).optional(),

      customTotalRefund: z
        .number("customTotalRefund wajib diisi")
        .min(0)
        .optional(),

      details: z
        .array(
          z
            .object({
              transactionDetailId: z
                .number("transactionDetailId wajib diisi")
                .int()
                .positive(),

              quantityGood: z.number("quantityGood wajib diisi").int().min(0),

              quantityDamaged: z
                .number("quantityDamaged wajib diisi")
                .int()
                .min(0),
            })
            .strict()
            .superRefine((value, ctx) => {
              if (value.quantityGood + value.quantityDamaged <= 0) {
                ctx.addIssue({
                  code: z.ZodIssueCode.custom,
                  path: ["quantityGood"],
                  message:
                    "Jumlah return harus lebih dari 0 (quantityGood + quantityDamaged).",
                });
              }
            }),
        )
        .min(1, "Minimal harus terdapat 1 detail return."),
    })
    .strict()
    .superRefine((data, ctx) => {
      const ids = new Set<number>();

      data.details.forEach((detail, index) => {
        if (ids.has(detail.transactionDetailId)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["details", index, "transactionDetailId"],
            message: "transactionDetailId tidak boleh duplikat.",
          });
        }

        ids.add(detail.transactionDetailId);
      });
    })
    .strict() satisfies z.ZodType<CreateReturnRequestType>;

  /**
   * ============================================================
   * VERIFIKASI
   * ============================================================
   */
  static readonly VERIFIKASI = z
    .object({
      kodeReferensi: z
        .string()
        .trim()
        .min(1, "Kode referensi wajib diisi.")
        .max(50, "Kode referensi maksimal 50 karakter.")
        .startsWith("AU-RT", {
          message: "Kode referensi harus diawali dengan 'AU-RT'.",
        })
        .regex(
          /^AU-RT-\d{8}-\d{4}$/,
          "Format kode referensi tidak valid. Contoh: AU-RT-20260805-0001.",
        ),

      status: z.enum([RETURN_STATUS.APPROVED, RETURN_STATUS.REJECTED]),

      keterangan: z.string().trim().max(300).optional(),
    })
    .strict()
    .superRefine((data, ctx) => {
      const hasKeterangan =
        data.keterangan !== null &&
        data.keterangan !== undefined &&
        data.keterangan.length > 0;

      if (data.status === RETURN_STATUS.REJECTED && !hasKeterangan) {
        ctx.addIssue({
          code: "custom",
          path: ["keterangan"],
          message: "Keterangan harap diisi jika status rejected.",
        });
      }
    }) satisfies z.ZodType<{
    kodeReferensi: string;
    status: Extract<RETURN_STATUS, "APPROVED" | "REJECTED">;
    keterangan?: string;
  }>;

  /**
   * ============================================================
   * POSTED
   * ============================================================
   */
  static readonly POSTED = z
    .object({
      kodeReferensi: z
        .string()
        .trim()
        .min(1, "Kode referensi wajib diisi.")
        .max(50, "Kode referensi maksimal 50 karakter.")
        .startsWith("AU-RT", {
          message: "Kode referensi harus diawali dengan 'AU-RT'.",
        })
        .regex(
          /^AU-RT-\d{8}-\d{4}$/,
          "Format kode referensi tidak valid. Contoh: AU-RT-20260805-0001.",
        ),
    })
    .strict() satisfies z.ZodType<{
    kodeReferensi: string;
  }>;

  /**
   * ============================================================
   * PENGAJUAN
   * ============================================================
   */
  static readonly PENGAJUAN = z
    .object({
      id: z.number().int().positive().max(2147483647),

      keterangan: z.string().trim().min(1).max(300).optional(),
    })
    .strict() satisfies z.ZodType<{ id: number; keterangan?: string }>;

  /**
   * ============================================================
   * KODE REFERENSI
   * ============================================================
   */
  static readonly KODE_REFERENSI = z
    .object({
      kodeReferensi: z
        .string()
        .trim()
        .min(1, "Kode referensi wajib diisi.")
        .max(50, "Kode referensi maksimal 50 karakter.")
        .startsWith("AU-RT", {
          message: "Kode referensi harus diawali dengan 'AU-RT'.",
        })
        .regex(
          /^AU-RT-\d{8}-\d{4}$/,
          "Format kode referensi tidak valid. Contoh: AU-RT-20260805-0001.",
        ),
    })
    .strict();

  /**
   * ============================================================
   * QUERY WITH STATUS
   * ============================================================
   */
  static readonly QUERY_WITH_STATUS = z
    .object({
      page: z.coerce.number().optional(),

      limit: z.coerce.number().optional(),

      search: z.string().trim().optional(),

      sort: z.enum(SORT_ORDER).optional(),

      status: z.enum(["approved", "pending", "rejected", "draft"]).optional(),
    })
    .strict();

  /**
   * ============================================================
   * UPDATE RETURN DETAIL
   * ============================================================
   *
   * Semua field wajib dikirim.
   *
   * Nilai 0 VALID.
   */
  static readonly UPDATE_RETURN_DETAIL = z
    .object({
      hargaBeliRetur: z
        .number("hargaBeliRetur wajib diisi")
        .finite()
        .min(0, "hargaBeliRetur tidak boleh kurang dari 0."),

      quantityReturn: z
        .number("quantityReturn wajib diisi")
        .int()
        .min(0, "quantityReturn tidak boleh kurang dari 0."),

      totalRefund: z
        .number("totalRefund wajib diisi")
        .finite()
        .min(0, "totalRefund tidak boleh kurang dari 0."),
    })
    .strict() satisfies z.ZodType<UpdateReturnDetailRequestType>;

  /**
   * ============================================================
   * UPDATE RETURN DETAIL PARAMS
   * ============================================================
   */
  static readonly UPDATE_RETURN_DETAIL_PARAMS = z
    .object({
      returnTransactionId: z.coerce
        .number("returnTransactionId wajib diisi")
        .int()
        .positive(),

      returnDetailId: z.coerce
        .number("returnDetailId wajib diisi")
        .int()
        .positive(),
    })
    .strict() satisfies z.ZodType<UpdateReturnDetailParamsType>;

  /**
   * =========================================================
   * PENGAJUAN RETURN
   * =========================================================
   */

  pengajuanReturnValidation = z
    .object({
      id: z
        .number({
          message: "Return transaction ID wajib berupa angka.",
        })
        .int("Return transaction ID harus berupa bilangan bulat.")
        .positive("Return transaction ID tidak valid."),

      keterangan: z
        .string({
          message: "Keterangan harus berupa teks.",
        })
        .trim()
        .max(100, "Keterangan maksimal 100 karakter.")
        .optional(),
    })
    .strict() satisfies z.ZodType<{ id: number; keterangan?: string }>;

  static readonly QUERY = z
    .object({
      page: z.coerce.number().optional(),

      limit: z.coerce.number().optional(),

      search: z.string().trim().optional(),

      sort: z.enum(SORT_ORDER).optional(),

      status: z.enum(["approved", "pending", "rejected", "draft"]).optional(),
    })
    .strict() satisfies z.ZodType<
    PaginationType & { status?: Lowercase<RETURN_STATUS> }
  >;
}
