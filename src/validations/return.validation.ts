import z from "zod";
import { CreateReturnRequestType } from "../models/return.model";
import { RETURN_STATUS, STATUS_INVENTORI_TYPE } from "../types/constant.types";
import { PaginationType, SORT_ORDER } from "../models/pagination.model";

export class ReturnValidations {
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
            code: "custom",
            path: ["details", index, "transactionDetailId"],
            message: "transactionDetailId tidak boleh duplikat.",
          });
        }

        ids.add(detail.transactionDetailId);
      });
    }) satisfies z.ZodType<CreateReturnRequestType>;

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
      status: z.enum([
        STATUS_INVENTORI_TYPE.POSTED,
        STATUS_INVENTORI_TYPE.REJECTED,
      ]),
      keterangan: z.string().trim().max(300).optional(),
    })
    .superRefine((data, ctx) => {
      const hasKeterangan =
        data.keterangan !== null && data.keterangan !== undefined;

      // check status and keterangan
      if (data.status === STATUS_INVENTORI_TYPE.REJECTED && !hasKeterangan) {
        return ctx.addIssue({
          code: "custom",
          message: "Keterangan harap diisi jika status rejected",
        });
      }
    })
    .strict() satisfies z.ZodType<{
    kodeReferensi: string;
    status: Exclude<STATUS_INVENTORI_TYPE, "DRAFT" | "PENDING">;
    keterangan?: string;
  }>;

  static readonly PENGAJUAN = z
    .object({
      id: z.number().int().max(2147483647),
      keterangan: z.string().min(1).max(300).optional(),
    })
    .strict() satisfies z.ZodType<{
    id: number;
    keterangan?: string;
  }>;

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
    .strict() satisfies z.ZodType<{
    kodeReferensi: string;
  }>;

  static readonly QUERY_WITH_STATUS = z
    .object({
      page: z.coerce.number().optional(),

      limit: z.coerce.number().optional(),

      search: z.string().trim().optional(),

      sort: z.enum(SORT_ORDER).optional(),

      status: z.enum(["approved", "pending", "rejected", "draft"]).optional(),
    })
    .strict() satisfies z.ZodType<
    PaginationType & {
      status?: Lowercase<RETURN_STATUS>;
    }
  >;
}
