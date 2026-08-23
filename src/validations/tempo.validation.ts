import z from "zod";
import { PaginationType, SORT_ORDER } from "../models/pagination.model";
import {
  PAYMENT_METHOD_TYPE,
  TEMPO_STATUS_TYPE,
} from "../types/constant.types";
import { TransactionValidation } from "./transaction.validation";
import {
  CreateTempoForRequestType,
  CreateTempoForServiceType,
} from "../models/tempo.model";

export class TempoValidations {
  static readonly CREATE_TEMPO = z
    .object({
      transactionId: z.number().int().positive().max(2147483647),

      periode: z.number().int().positive().max(2147483647),

      jumlahCicilan: z.number().int().positive().max(2147483647),

      uangMuka: z.number().int().min(0).max(2147483647).optional(),

      paymentUangMuka: z
        .object({
          metodePaymentUangMuka: z.nativeEnum(PAYMENT_METHOD_TYPE),
          dibayar: z.number().int().min(0).max(2147483647),
          kembalian: z.number().int().min(0).max(2147483647),
        })
        .strict()
        .optional(),

      installments: z.array(TransactionValidation.installmentsSchema).min(1),
    })
    .strict()
    .superRefine((data, ctx) => {
      const { installments, jumlahCicilan } = data;

      // ==========================
      // Jumlah Installment
      // ==========================

      if (installments.length !== jumlahCicilan) {
        ctx.addIssue({
          code: "custom",
          message: "Jumlah installments harus sesuai dengan jumlah cicilan",
          path: ["installments"],
        });
      }

      // ==========================
      // Cicilan Ke
      // ==========================

      const cicilanKe = installments.map((item) => item.cicilanKe);

      // Tidak boleh duplikat
      if (cicilanKe.length !== new Set(cicilanKe).size) {
        ctx.addIssue({
          code: "custom",
          message: "Nomor cicilan tidak boleh duplikat",
          path: ["installments"],
        });
      }

      // Harus 1, 2, 3, ..., jumlahCicilan
      const expectedCicilan = Array.from(
        { length: jumlahCicilan },
        (_, index) => index + 1,
      );

      const isValidSequence = expectedCicilan.every((value) =>
        cicilanKe.includes(value),
      );

      if (!isValidSequence) {
        ctx.addIssue({
          code: "custom",
          message: "Nomor cicilan harus berurutan mulai dari 1",
          path: ["installments"],
        });
      }

      // ==========================
      // Jatuh Tempo
      // ==========================

      const tanggalJatuhTempo = installments.map((item) =>
        item.jatuhTempo.getTime(),
      );

      if (tanggalJatuhTempo.length !== new Set(tanggalJatuhTempo).size) {
        ctx.addIssue({
          code: "custom",
          message: "Tanggal jatuh tempo tidak boleh duplikat",
          path: ["installments"],
        });
      }

      // ==========================
      // Payment Uang Muka vs Uang Muka
      // ==========================

      if (
        data.paymentUangMuka &&
        (data.uangMuka === undefined || data.uangMuka === 0)
      ) {
        ctx.addIssue({
          code: "custom",
          message: "paymentUangMuka hanya boleh diisi jika uangMuka tersedia",
          path: ["paymentUangMuka"],
        });
      }
    }) satisfies z.ZodType<CreateTempoForRequestType>;

  static readonly QUERY_HISTORY_PAYMENT = z
    .object({
      page: z.coerce.number().optional(),

      limit: z.coerce.number().optional(),

      sort: z.enum(SORT_ORDER).optional(),

      cicilanKe: z.coerce.number().int().positive().max(2147483647),
    })
    .strict() satisfies z.ZodType<
    Pick<PaginationType, "limit" | "page" | "sort"> & { cicilanKe: number }
  >;

  static readonly QUERY = z
    .object({
      page: z.coerce.number().optional(),

      limit: z.coerce.number().optional(),

      sort: z.enum(SORT_ORDER).optional(),

      search: z.coerce.string().trim().optional(),

      status: z.enum(["unpaid", "partial", "paid", "overdue"]).optional(),
    })
    .strict() satisfies z.ZodType<
    PaginationType & { status?: Lowercase<TEMPO_STATUS_TYPE> }
  >;

  // ...QUERY, QUERY_HISTORY_PAYMENT, QUERY_SHORT tetap sama
}
