"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BarangMasukValidation = void 0;
const zod_1 = require("zod");
class BarangMasukValidation {
}
exports.BarangMasukValidation = BarangMasukValidation;
BarangMasukValidation.CREATE = zod_1.z
    .object({
    tanggalMasuk: zod_1.z
        .string()
        .transform((val) => new Date(val))
        .refine((date) => !isNaN(date.getTime()), {
        message: "start_date harus berupa tanggal valid",
    }),
    keterangan: zod_1.z.string().trim().max(300).optional(),
})
    .strict();
// update
BarangMasukValidation.UPDATE = zod_1.z
    .object({
    tanggalMasuk: zod_1.z
        .string()
        .transform((val) => new Date(val))
        .refine((date) => !isNaN(date.getTime()), {
        message: "start_date harus berupa tanggal valid",
    })
        .optional(),
    keterangan: zod_1.z.string().trim().max(300).optional(),
})
    .strict();
