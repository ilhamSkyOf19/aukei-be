import z from "zod";

import { CreateShadowTransactionType } from "../models/shadowTransaction.model";
import {
  CreateShadowFeatureType,
  UpdateIsActiveShadowFeatureType,
} from "../models/shadowFeature.model";

export class ShadowFeatureValidation {
  // =========================================================
  // CREATE SHADOW TRANSACTION BY PERIOD
  // =========================================================

  static readonly CREATE = z
    .object({
      nama: z.string().min(1).max(100).optional(),
      nilai: z.number().int().positive().max(2147483647),
    })
    .strict() satisfies z.ZodType<CreateShadowFeatureType>;

  // update is active
  static readonly UPDATE_IS_ACTIVE = z
    .object({
      activedAt: z
        .string()
        .transform((val) => new Date(val))
        .refine((date) => !isNaN(date.getTime()), {
          message: "activedAt harus berupa tanggal valid",
        })
        .optional(),
      deactivedAt: z
        .string()
        .transform((val) => new Date(val))
        .refine((date) => !isNaN(date.getTime()), {
          message: "deactivedAt harus berupa tanggal valid",
        })
        .optional(),
    })
    .superRefine((data, ctx) => {
      const hasActivedAt = data.activedAt !== undefined;
      const hasDeactivedAt = data.deactivedAt !== undefined;

      if (hasActivedAt && hasDeactivedAt) {
        ctx.addIssue({
          code: "custom",
          message: "activedAt dan deactivedAt tidak boleh diisi bersamaan",
          path: ["activedAt"],
        });
        ctx.addIssue({
          code: "custom",
          message: "activedAt dan deactivedAt tidak boleh diisi bersamaan",
          path: ["deactivedAt"],
        });
      }

      if (!hasActivedAt && !hasDeactivedAt) {
        ctx.addIssue({
          code: "custom",
          message: "activedAt atau deactivedAt harus diisi",
          path: ["activedAt"],
        });
        ctx.addIssue({
          code: "custom",
          message: "activedAt atau deactivedAt harus diisi",
          path: ["deactivedAt"],
        });
      }
    })
    .strict() satisfies z.ZodType<UpdateIsActiveShadowFeatureType>;
}
