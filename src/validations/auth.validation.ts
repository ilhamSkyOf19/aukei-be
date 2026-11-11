import z from "zod";
import { ROLE_INTERNAL_TYPE } from "../types/constant.types";
import {
  RequestLoginPenggunaInternalType,
  RequestRegisterPenggunaInternalType,
  RequestUpdateDataPenggunaType,
} from "../models/penggunaInternal.model";

export class AuthValidations {
  static readonly CREATE = z
    .object({
      nama: z.string().trim().min(1).max(100),
      username: z.string().trim().min(1).max(100),
      password: z.string().trim().min(1).max(100),
      confirmPassword: z.string().trim().min(1).max(100),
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
    .strict() satisfies z.ZodType<RequestRegisterPenggunaInternalType>;

  static readonly LOGIN = z
    .object({
      identifier: z.string().trim().min(1).max(100),
      password: z.string().trim().min(1).max(100),
    })
    .strict() satisfies z.ZodType<RequestLoginPenggunaInternalType>;

  static readonly UPDATE_PASSWORD = z
    .object({
      password: z.string().trim().min(1).max(100),
      confirmPassword: z.string().trim().min(1).max(100),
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
    .strict() as z.ZodType<{ password: string; confirmPassword: string }>;

  static readonly UPDATE_DATA_PENGGUNA = z
    .object({
      email: z.email().or(z.literal("")).optional(),

      nama: z.string().trim().min(1).max(100).or(z.literal("")).optional(),

      username: z.string().trim().min(1).max(100).or(z.literal("")).optional(),
    })
    .strict() as z.ZodType<
    Partial<Pick<RequestUpdateDataPenggunaType, "email" | "nama" | "username">>
  >;
}
