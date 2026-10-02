import z from "zod";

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
    })
    .strict() satisfies z.ZodType<CreateShadowFeatureType>;

  // update is active
  static readonly UPDATE_IS_ACTIVE = z
    .object({
      activedAt: z.boolean().optional(),
      deactivedAt: z.boolean().optional(),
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

  // update show navigation
  static readonly UPDATE_SHOW_NAVIGATION = z
    .object({
      showNavigation: z.boolean(),
    })
    .strict() satisfies z.ZodType<{ showNavigation: boolean }>;
}
