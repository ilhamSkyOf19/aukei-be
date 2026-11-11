import z from "zod";
import { RequestSyncProdukType } from "../models/sync.model";

export class SyncValidations {
  static readonly SYNC_PRODUK = z
    .object({
      produk: z
        .array(
          z
            .object({
              idServer: z.number().int().positive(),
              imgHash: z
                .string()
                .length(64)
                .regex(/^[a-f0-9]{64}$/i)
                .nullable(),
            })
            .strict(),
        )
        .max(5000),
    })
    .strict() satisfies z.ZodType<RequestSyncProdukType>;
}
