import z from "zod";
import {
  CreateTransactionForRequestType,
  DetailsForCreate,
} from "../models/transaction.model";
import {
  BOOKING_MODE,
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
      quantityDelivered: z.number().int().max(2147483647).optional(),
    })
    .strict() satisfies z.ZodType<DetailsForCreate>;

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
      periode: z.number().int().max(2147483647),
      jumlahCicilan: z.number().int().max(2147483647),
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
      kembalian: z.number().int().max(2147483647),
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

      // check status booking and booking mode
      const status = data.status;
      // if (status === TRANSACTION_STATUS_TYPE.BOOKING) {
      //   if (metodePembayaran === PAYMENT_METHOD_TYPE.TEMPO) {
      //     ctx.addIssue({
      //       code: "custom",
      //       message: "metode pembayaran tidak boleh tempo",
      //       path: ["metodePembayaran"],
      //     });
      //   }

      //   if (data.tempo) {
      //     ctx.addIssue({
      //       code: "custom",
      //       message: "tempo tidak boleh diisi",
      //       path: ["tempo"],
      //     });
      //   }
      // }

      if (status !== TRANSACTION_STATUS_TYPE.BOOKING) {
        const findQuantityDelivered = data.details.some(
          (detail) => detail.quantityDelivered && detail.quantityDelivered > 0,
        );

        if (findQuantityDelivered) {
          ctx.addIssue({
            code: "custom",
            message: "quantity delivered tidak boleh diisi",
            path: ["details"],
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

      statusTransaction: z
        .enum(["booking", "completed"])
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
      statusTransaction?: Lowercase<Exclude<TRANSACTION_STATUS_TYPE, "CART">>;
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
