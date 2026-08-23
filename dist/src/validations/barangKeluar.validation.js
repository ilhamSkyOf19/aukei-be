"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BarangKeluarValidation = void 0;
const zod_1 = require("zod");
class BarangKeluarValidation {
}
exports.BarangKeluarValidation = BarangKeluarValidation;
BarangKeluarValidation.CREATE = zod_1.z
    .object({
    tanggalKeluar: zod_1.z
        .string()
        .transform((val) => new Date(val))
        .refine((date) => !isNaN(date.getTime()), {
        message: "start_date harus berupa tanggal valid",
    }),
    keterangan: zod_1.z.string().trim().max(300).optional(),
    jenisKeluarId: zod_1.z.number().int().positive().max(2147483647),
})
    .strict();
// update
BarangKeluarValidation.UPDATE = zod_1.z
    .object({
    tanggalKeluar: zod_1.z
        .string()
        .transform((val) => new Date(val))
        .refine((date) => !isNaN(date.getTime()), {
        message: "start_date harus berupa tanggal valid",
    })
        .optional(),
    keterangan: zod_1.z.string().trim().max(300).optional(),
    jenisKeluarId: zod_1.z.number().int().positive().max(2147483647).optional(),
})
    .strict();
