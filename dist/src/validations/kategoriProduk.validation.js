"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
var _a;
Object.defineProperty(exports, "__esModule", { value: true });
exports.KategoriProdukValidations = void 0;
const zod_1 = __importDefault(require("zod"));
class KategoriProdukValidations {
    // only char schema
    static onlyCharSchema(min = 1, max = 100) {
        return zod_1.default
            .string()
            .trim()
            .min(min)
            .max(max)
            .regex(/^[A-Za-z0-9\s.,&()-]+$/);
    }
    // string schema
    static stringSchema(min = 1, max = 100) {
        return zod_1.default.string().trim().min(min).max(max);
    }
}
exports.KategoriProdukValidations = KategoriProdukValidations;
_a = KategoriProdukValidations;
// create
KategoriProdukValidations.CREATE = zod_1.default
    .object({
    nama: _a.onlyCharSchema(3, 100),
    keterangan: _a.stringSchema(1, 100).optional(),
})
    .strict();
// update
KategoriProdukValidations.UPDATE = zod_1.default
    .object({
    nama: _a.onlyCharSchema(3, 100).optional(),
    keterangan: _a.stringSchema(1, 100).optional(),
})
    .strict();
// params id
KategoriProdukValidations.PARAMS_ID = zod_1.default
    .object({
    id: zod_1.default.coerce.number().int().positive().max(2147483647),
})
    .strict();
