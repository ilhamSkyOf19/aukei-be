import z from "zod";
import {
  CreateTransactionForRequestType,
  DetailsForCreate,
} from "../models/transaction.model";
import {
  PAYMENT_METHOD_TYPE,
  TEMPO_STATUS_TYPE,
  TRANSACTION_STATUS_TYPE,
} from "../types/constant.types";
import { ITransactionDetailType } from "../models/transactionDetail.model";
import { PaginationType, SORT_ORDER } from "../models/pagination.model";
import { DataTempoType } from "../models/tempo.model";
import { CreateInstallmentType } from "../models/tempoInstallment.model";

export class TransactionValidation {
  private static readonly detailsSchema = z
    .object({
      produkId: z.number().int().positive().max(2147483647),
      diskon: z.number().int().max(2147483647),
      hargaJual: z.number().int().max(2147483647),
      quantity: z.number().int().max(2147483647),
    })
    .strict() satisfies z.ZodType<DetailsForCreate>;

  // private static readonly detailsSchemaWithId = z
  //   .object({
  //     id: z.number().int().max(2147483647).optional(),
  //     produkId: z.number().int().positive().max(2147483647),
  //     diskon: z.number().int().max(2147483647),
  //     hargaJual: z.number().int().max(2147483647),
  //     quantity: z.number().int().max(2147483647),
  //   })
  //   .strict() satisfies z.ZodType<
  //   Pick<ITransactionDetailType, "diskon" | "hargaJual" | "quantity"> & {
  //     id?: number;
  //     produkId: number;
  //   }
  // >;

  // schema installments
  private static readonly installmentsSchema = z
    .object({
      cicilanKe: z.number().int().max(2147483647),
      jatuhTempo: z
        .string()
        .transform((val) => new Date(val))
        .refine((date) => !isNaN(date.getTime()), {
          message: "jatuh tempo harus berupa tanggal valid",
        }),
      nominal: z.number().int().max(2147483647),
    })
    .strict() satisfies z.ZodType<CreateInstallmentType>;

  // tempo schema
  private static readonly tempoSchema = z
    .object({
      uangMuka: z.number().int().max(2147483647).optional(),
      jumlahCicilan: z.number().int().max(2147483647),
      tenor: z.number().int().max(2147483647),
      installments: z.array(this.installmentsSchema).min(1),
    })
    .strict() satisfies z.ZodType<DataTempoType>;

  // create
  static readonly CREATE = z
    .object({
      id: z.number().int().max(2147483647).optional(),
      pelangganId: z.number().int().positive().max(2147483647),
      kasirId: z.number().int().positive().max(2147483647),
      metodePembayaran: z.enum(PAYMENT_METHOD_TYPE),
      status: z.enum([TRANSACTION_STATUS_TYPE.BOOKING]).optional(),
      diBayar: z.number().int().max(2147483647),
      details: z.array(this.detailsSchema).min(1),
      tempo: this.tempoSchema.optional(),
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

      // check metode pembayaran tempo and tempo
      const metodePembayaran = data.metodePembayaran;
      if (metodePembayaran === PAYMENT_METHOD_TYPE.TEMPO) {
        if (!data.tempo) {
          ctx.addIssue({
            code: "custom",
            message: "tempo harus diisi",
            path: ["tempo"],
          });
        }
      }
    })
    .strict() satisfies z.ZodType<CreateTransactionForRequestType>;

  static readonly QUERY = z
    .object({
      page: z.coerce.number().optional(),

      limit: z.coerce.number().optional(),

      search: z.string().trim().optional(),

      sort: z.enum(SORT_ORDER).optional(),

      startDate: z.iso.date().optional(),

      endDate: z.iso.date().optional(),

      metodePembayaran: z
        .enum(["cash", "transfer", "tempo", "qris"])
        .refine((val) => val === val.toLowerCase(), {
          message: "metodePembayaran harus lowercase",
        })
        .optional(),

      statusTempo: z
        .enum(["unpaid", "paid", "overdue", "partial"])
        .refine((val) => val === val.toLowerCase(), {
          message: "statusTempo harus lowercase",
        })
        .optional(),
    })
    .strict() satisfies z.ZodType<
    PaginationType & {
      startDate?: string;
      endDate?: string;
      metodePembayaran?: Lowercase<PAYMENT_METHOD_TYPE>;
      statusTempo?: Lowercase<TEMPO_STATUS_TYPE>;
    }
  >;

  static readonly QUERY_WITH_STATUS_TRANSACTION = z
    .object({
      page: z.coerce.number().optional(),

      limit: z.coerce.number().optional(),

      search: z.string().trim().optional(),

      sort: z.enum(SORT_ORDER).optional(),

      startDate: z.iso.date().optional(),

      endDate: z.iso.date().optional(),

      metodePembayaran: z
        .enum(["cash", "transfer", "tempo", "qris"])
        .refine((val) => val === val.toLowerCase(), {
          message: "metodePembayaran harus lowercase",
        })
        .optional(),

      status: z
        .enum(["cart", "booking", "completed", "cancelled"])
        .refine((val) => val === val.toLowerCase(), {
          message: "status harus lowercase",
        })
        .optional(),
    })
    .strict() satisfies z.ZodType<
    PaginationType & {
      startDate?: string;
      endDate?: string;
      metodePembayaran?: Lowercase<PAYMENT_METHOD_TYPE>;
      status?: Lowercase<TRANSACTION_STATUS_TYPE>;
    }
  >;

  // query ringkasan
  static readonly QUERY_RINGKASAN = z
    .object({
      startDate: z.iso.date().optional(),

      endDate: z.iso.date().optional(),

      metodePembayaran: z
        .enum(["cash", "transfer", "tempo", "qris"])
        .optional(),

      statusTempo: z.enum(["unpaid", "paid", "overdue", "partial"]).optional(),
    })
    .strict() satisfies z.ZodType<{
    startDate?: string;
    endDate?: string;
    metodePembayaran?: Lowercase<PAYMENT_METHOD_TYPE>;
    statusTempo?: Lowercase<TEMPO_STATUS_TYPE>;
  }>;

  static readonly QUERY_STATISTIK = z
    .object({
      startDate: z.iso.date().optional(),

      endDate: z.iso.date().optional(),
    })
    .strict() satisfies z.ZodType<{
    startDate?: string;
    endDate?: string;
  }>;
}
