"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
var _a;
Object.defineProperty(exports, "__esModule", { value: true });
exports.TempoPaymentValidations = void 0;
const zod_1 = __importDefault(require("zod"));
const constant_types_1 = require("../types/constant.types");
class TempoPaymentValidations {
    // payment
    static numberSchema() {
        return zod_1.default.number().int().min(0).max(2147483647);
    }
}
exports.TempoPaymentValidations = TempoPaymentValidations;
_a = TempoPaymentValidations;
TempoPaymentValidations.PAYMENT = zod_1.default
    .object({
    nominal: _a.numberSchema(),
    installmentId: zod_1.default.number().int().positive().max(2147483647),
    metodePembayaran: zod_1.default.enum([
        constant_types_1.PAYMENT_METHOD_TYPE.CASH,
        constant_types_1.PAYMENT_METHOD_TYPE.QRIS,
        constant_types_1.PAYMENT_METHOD_TYPE.TRANSFER,
    ]),
    keterangan: zod_1.default.string().max(300).optional(),
})
    .strict();
