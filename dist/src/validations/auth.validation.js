"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
var _a;
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthValidations = void 0;
const zod_1 = __importDefault(require("zod"));
const constant_types_1 = require("../types/constant.types");
class AuthValidations {
    // only char schema
    static onlyCharSchema(min = 1, max = 100) {
        return zod_1.default
            .string()
            .trim()
            .min(min)
            .max(max)
            .regex(/^[A-Za-z\s.,]+$/);
    }
    // string schema
    static stringSchema(min = 1, max = 100) {
        return zod_1.default.string().trim().min(min).max(max);
    }
    // password schema
    static passwordSchema(min = 6, max = 50) {
        return zod_1.default.string().trim().min(min).max(max);
    }
}
exports.AuthValidations = AuthValidations;
_a = AuthValidations;
// create user schema
AuthValidations.CREATE = zod_1.default
    .object({
    nama: _a.onlyCharSchema(),
    username: _a.stringSchema(),
    password: _a.passwordSchema(),
    confirmPassword: _a.passwordSchema(),
    role: zod_1.default.enum([constant_types_1.ROLE_INTERNAL_TYPE.KASIR]),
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
    .strict();
// login
AuthValidations.LOGIN = zod_1.default
    .object({
    identifier: _a.stringSchema(),
    password: _a.passwordSchema(),
})
    .strict();
// params id
AuthValidations.PARAMS_ID = zod_1.default
    .object({
    id: zod_1.default.coerce.number().int().positive().max(2147483647),
})
    .strict();
