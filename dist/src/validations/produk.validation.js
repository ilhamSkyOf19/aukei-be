"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
var _a;
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProdukValidation = void 0;
const zod_1 = __importDefault(require("zod"));
const pagination_model_1 = require("../models/pagination.model");
class ProdukValidation {
    static stringSchema(min = 1, max = 100) {
        return zod_1.default.string().trim().min(min).max(max);
    }
    static numberSchema() {
        return zod_1.default.coerce.number().int().min(0).max(2147483647);
    }
}
exports.ProdukValidation = ProdukValidation;
_a = ProdukValidation;
ProdukValidation.CREATE = zod_1.default
    .object({
    kategoriId: zod_1.default.coerce.number().int().positive().max(2147483647),
    nama: _a.stringSchema(3, 150),
    kode: _a.stringSchema(3, 50),
    hargaBeli: _a.numberSchema(),
    hargaJual: _a.numberSchema(),
    isiPerBox: zod_1.default.coerce.number().int().positive(),
    stokMinimum: _a.numberSchema(),
})
    .strict();
ProdukValidation.UPDATE = zod_1.default
    .object({
    kategoriId: zod_1.default.coerce.number().int().positive().optional(),
    nama: _a.stringSchema(3, 150).optional(),
    kode: _a.stringSchema(3, 50).optional(),
    hargaBeli: _a.numberSchema().optional(),
    hargaJual: _a.numberSchema().optional(),
    isiPerBox: zod_1.default.coerce.number().int().positive().optional(),
    stokMinimum: _a.numberSchema().optional(),
})
    .strict();
ProdukValidation.QUERY_WITH_KATEGORI = zod_1.default
    .object({
    page: zod_1.default.coerce.number().optional(),
    limit: zod_1.default.coerce.number().optional(),
    search: zod_1.default.string().trim().optional(),
    sort: zod_1.default.enum(pagination_model_1.SORT_ORDER).optional(),
    kategori: zod_1.default.coerce.number().max(2147483647).optional(),
})
    .strict();
// query kategori id
ProdukValidation.QUERY_KATEGORI_ID = zod_1.default
    .object({
    kategori: zod_1.default.coerce.number().max(2147483647).optional(),
})
    .strict();
// update sttaus
ProdukValidation.UPDATE_STATUS = zod_1.default
    .object({
    status: zod_1.default.boolean(),
})
    .strict();
// query search
ProdukValidation.QUERY_SEARCH = zod_1.default
    .object({
    search: zod_1.default.string(),
})
    .strict();
// query for kasir
ProdukValidation.QUERY_FOR_KASIR = zod_1.default
    .object({
    pelangganId: zod_1.default.coerce.number().int().optional(),
    page: zod_1.default.coerce.number().optional(),
    search: zod_1.default.string().trim().optional(),
    kategori: zod_1.default.coerce.number().max(2147483647).optional(),
})
    .strict();
// update harga jual
ProdukValidation.UPDATE_HARGA_JUAL = zod_1.default
    .object({
    hargaJual: _a.numberSchema(),
})
    .strict();
