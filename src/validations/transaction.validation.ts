import z from "zod";
import {
  CreateTransactionForRequestType,
  DetailsForCreate,
} from "../models/transaction.model";
import {
  BOOKING_MODE,
  INSTALLMENT_STATUS_TYPE,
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
      status: z.enum(INSTALLMENT_STATUS_TYPE),
    })
    .strict() satisfies z.ZodType<CreateInstallmentType>;

  // tempo schema
  private static readonly tempoSchema = z
    .object({
      uangMuka: z.number().int().max(2147483647).optional(),
      periode: z.number().int().max(2147483647),
      jumlahCicilan: z.number().int().max(2147483647),
      installments: z.array(this.installmentsSchema).min(1).optional(),
    })
    .strict() satisfies z.ZodType<DataTempoType>;

  // create
  static readonly CREATE = z
    .object({
      id: z.number().int().max(2147483647).optional(),
      pelangganId: z.number().int().positive().max(2147483647),
      kasirId: z.number().int().positive().max(2147483647),
      metodePembayaran: z.enum(PAYMENT_METHOD_TYPE),
      status: z
        .enum([
          TRANSACTION_STATUS_TYPE.BOOKING,
          TRANSACTION_STATUS_TYPE.COMPLETED,
        ])
        .optional(),
      diBayar: z.number().int().max(2147483647),
      kembalian: z.number().int().max(2147483647),
      details: z.array(this.detailsSchema).min(1),
      metodePembayaranUangDp: z
        .enum([
          PAYMENT_METHOD_TYPE.CASH,
          PAYMENT_METHOD_TYPE.TRANSFER,
          PAYMENT_METHOD_TYPE.QRIS,
        ])
        .optional(),
      tempo: this.tempoSchema.optional(),
    })
    .superRefine((data, ctx) => {
      const { details, metodePembayaran, status, tempo } = data;

      const isBooking = status === TRANSACTION_STATUS_TYPE.BOOKING;
      const isTempo = metodePembayaran === PAYMENT_METHOD_TYPE.TEMPO;

      // ==========================
      // Detail Produk
      // ==========================

      const produkIds = details.map((item) => item.produkId);

      if (produkIds.length !== new Set(produkIds).size) {
        ctx.addIssue({
          code: "custom",
          message: "Produk tidak boleh duplikat",
          path: ["details"],
        });
      }

      // ==========================
      // Tempo
      // ==========================

      if (isTempo) {
        if (!tempo) {
          ctx.addIssue({
            code: "custom",
            message: "Tempo harus diisi",
            path: ["tempo"],
          });

          return;
        }

        const hasDirectPayment = data.diBayar > 0;
        const hasDownPayment = (tempo.uangMuka ?? 0) > 0;
        const hasPaymentMethod = data.metodePembayaranUangDp !== undefined;

        if (
          (isBooking || hasDirectPayment || hasDownPayment) &&
          !hasPaymentMethod
        ) {
          ctx.addIssue({
            code: "custom",
            message: "Metode pembayaran uang DP harus diisi",
            path: ["metodePembayaranUangDp"],
          });
        }

        if (!isBooking && !tempo.installments) {
          ctx.addIssue({
            code: "custom",
            message: "Installments harus diisi",
            path: ["tempo", "installments"],
          });
        }
      }

      // ==========================
      // Booking
      // ==========================

      if (!isBooking) {
        const hasQuantityDelivered = details.some(
          (item) => (item.quantityDelivered ?? 0) > 0,
        );

        if (hasQuantityDelivered) {
          ctx.addIssue({
            code: "custom",
            message: "Quantity delivered tidak boleh diisi",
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

  static readonly QUERY_COMPLETED = z
    .object({
      page: z.coerce.number().optional(),

      limit: z.coerce.number().optional(),

      search: z.string().trim().optional(),

      sort: z.enum(SORT_ORDER).optional(),

      startDate: z.iso.date().optional(),

      endDate: z.iso.date().optional(),

      metodePembayaran: z
        .enum(["cash", "transfer", "qris"])
        .refine((val) => val === val.toLowerCase(), {
          message: "metodePembayaran harus lowercase",
        })
        .optional(),
    })
    .strict() satisfies z.ZodType<
    PaginationType & {
      startDate?: string;
      endDate?: string;
      metodePembayaran?: Lowercase<Exclude<PAYMENT_METHOD_TYPE, "TEMPO">>;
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

  // query transaction id
  static readonly QUERY_TRANSACTION_ID = z
    .object({
      transactionId: z.coerce
        .number()
        .int()
        .positive()
        .max(2147483647)
        .optional(),
    })
    .strict() satisfies z.ZodType<{
    transactionId?: number;
  }>;
}
