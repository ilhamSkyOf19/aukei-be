import z from "zod";
import { ROLE_INTERNAL_TYPE } from "../types/constant.types";
import {
  CreatePegawaiForRequestType,
  UpdatePegawaiForRequestType,
} from "../models/pegawai.model";

export class PegawaiValidations {
  // only char schema
  private static onlyCharSchema(min: number = 1, max: number = 100) {
    return z
      .string()
      .trim()
      .min(min)
      .max(max)
      .regex(/^[A-Za-z\s.,]+$/);
  }

  // string schema
  private static stringSchema(min: number = 1, max: number = 100) {
    return z.string().trim().min(min).max(max);
  }

  // password schema
  private static passwordSchema(min: number = 6, max: number = 50) {
    return z.string().trim().min(min).max(max);
  }

  static readonly CREATE = z
    .object({
      nama: this.onlyCharSchema(),
      username: this.stringSchema(),
      password: this.passwordSchema(),
      confirmPassword: this.passwordSchema(),
      role: z.enum([ROLE_INTERNAL_TYPE.KASIR]),
    })
    .superRefine((data, ctx) => {
      if (data.password !== data.confirmPassword) {
        ctx.addIssue({
          code: "custom",
          message: "password tidak sama",
          path: ["confirmPassword"],
        });
      }
    })
    .strict() satisfies z.ZodType<CreatePegawaiForRequestType>;

  // update
  static readonly UPDATE = z
    .object({
      nama: this.onlyCharSchema().optional(),
      username: this.stringSchema().optional(),
      password: this.passwordSchema().optional(),
      confirmPassword: this.passwordSchema().optional(),
      role: z.enum([ROLE_INTERNAL_TYPE.KASIR]).optional(),
    })
    .superRefine((data, ctx) => {
      // check if password is provided
      if (data.password || data.confirmPassword) {
        if (!data.password || !data.confirmPassword) {
          ctx.addIssue({
            code: "custom",
            message: "password harus diisi",
            path: ["password", "confirmPassword"],
          });
        }
      }
    })
    .strict() satisfies z.ZodType<UpdatePegawaiForRequestType>;

  // update is active
  static readonly UPDATE_IS_ACTIVE = z
    .object({
      status: z.boolean(),
    })
    .strict() satisfies z.ZodType<{
    status: boolean;
  }>;
}
