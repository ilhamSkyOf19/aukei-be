import { z } from "zod";

export class InvoiceValidations {
  static readonly INVOICE_PAYMENT_KREDIT = z
    .object({
      installmentId: z.coerce
        .number("Installment tidak valid.")
        .int("Installment tidak valid.")
        .positive("Installment tidak valid."),

      tempoPaymentIds: z
        .union([z.string(), z.array(z.string())])
        .optional()
        .transform((value) =>
          value ? (Array.isArray(value) ? value : [value]).map(Number) : [],
        )
        .pipe(z.array(z.number().int().positive())),
    })
    .strict() satisfies z.ZodType<{
    installmentId: number;
    tempoPaymentIds?: number[];
  }>;
}
