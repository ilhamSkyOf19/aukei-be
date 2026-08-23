"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.KategoriProdukServices = void 0;
const prisma_1 = __importDefault(require("../libs/prisma"));
const kategoriProduk_model_1 = require("../models/kategoriProduk.model");
class KategoriProdukServices {
    static async create(req) {
        const result = await prisma_1.default.kategoriProduk.create({
            data: {
                nama: req.nama,
                keterangan: req.keterangan,
            },
        });
        return (0, kategoriProduk_model_1.toKategoriProdukResponse)(result);
    }
    static async update(params) {
        const { id, req } = params;
        const result = await prisma_1.default.kategoriProduk.update({
            where: {
                id,
            },
            data: {
                ...(req.nama !== undefined && {
                    nama: req.nama,
                }),
                ...(req.keterangan !== undefined && {
                    keterangan: req.keterangan,
                }),
            },
        });
        return (0, kategoriProduk_model_1.toKategoriProdukResponse)(result);
    }
    static async findAll(query) {
        const { page = 1, limit = 8, search, sort } = query;
        const currentPage = page < 1 ? 1 : page;
        const conditional = {
            ...(search && {
                nama: {
                    contains: search,
                },
            }),
        };
        const totalData = await prisma_1.default.kategoriProduk.count({
            where: conditional,
        });
        const totalPage = Math.ceil(totalData / limit);
        const result = await prisma_1.default.kategoriProduk.findMany({
            where: conditional,
            skip: (currentPage - 1) * limit,
            take: limit,
            orderBy: {
                createdAt: sort ? sort : "asc",
            },
        });
        return {
            data: result.map(kategoriProduk_model_1.toKategoriProdukResponse),
            meta: {
                currentPage,
                limit,
                totalPage,
                totalData,
            },
        };
    }
    // find for choose
    static async forChoose() {
        const result = await prisma_1.default.kategoriProduk.findMany({
            select: {
                id: true,
                nama: true,
            },
        });
        return result;
    }
    static async findById(id) {
        const result = await prisma_1.default.kategoriProduk.findUnique({
            where: {
                id,
            },
        });
        if (!result)
            return null;
        return (0, kategoriProduk_model_1.toKategoriProdukResponse)(result);
    }
    static async delete(id) {
        const result = await prisma_1.default.kategoriProduk.deleteMany({
            where: {
                id,
            },
        });
        return result.count > 0;
    }
}
exports.KategoriProdukServices = KategoriProdukServices;
