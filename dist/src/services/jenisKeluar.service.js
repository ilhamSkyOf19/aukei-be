"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.JenisKeluarServices = void 0;
const prisma_1 = __importDefault(require("../libs/prisma"));
const jenisKeluar_model_1 = require("../models/jenisKeluar.model");
class JenisKeluarServices {
    // find all
    static async findAll() {
        // call db
        const result = await prisma_1.default.jenisKeluar.findMany({
            select: {
                id: true,
                nama: true,
                createdAt: true,
                updatedAt: true,
            },
        });
        return result.map((item) => (0, jenisKeluar_model_1.toResponseJenisKeluar)(item));
    }
    // find by id
    static async findById(id) {
        // call db
        const result = await prisma_1.default.jenisKeluar.findUnique({
            where: {
                id,
            },
            select: {
                id: true,
                nama: true,
                createdAt: true,
                updatedAt: true,
            },
        });
        // not found
        if (!result) {
            return null;
        }
        // return
        return (0, jenisKeluar_model_1.toResponseJenisKeluar)(result);
    }
    // create
    static async create(req) {
        // call db
        const result = await prisma_1.default.jenisKeluar.create({
            data: req,
            select: {
                id: true,
                nama: true,
                createdAt: true,
                updatedAt: true,
            },
        });
        // return
        return (0, jenisKeluar_model_1.toResponseJenisKeluar)(result);
    }
    // update
    static async update(req) {
        // call db
        const result = await prisma_1.default.jenisKeluar.update({
            where: {
                id: req.id,
            },
            data: {
                nama: req.nama,
            },
            select: {
                id: true,
                nama: true,
                createdAt: true,
                updatedAt: true,
            },
        });
        // return
        return (0, jenisKeluar_model_1.toResponseJenisKeluar)(result);
    }
    // detele
    static async delete(id) {
        // call db
        const result = await prisma_1.default.jenisKeluar.delete({
            where: {
                id,
            },
            select: {
                id: true,
                nama: true,
                createdAt: true,
                updatedAt: true,
            },
        });
        // return
        return (0, jenisKeluar_model_1.toResponseJenisKeluar)(result);
    }
    // check jenis keluar in barang keluar
    static async checkJenisKeluarInBarang(id) {
        // call db
        const result = await prisma_1.default.barangKeluar.count({
            where: {
                jenisKeluarId: id,
            },
        });
        return result > 0;
    }
}
exports.JenisKeluarServices = JenisKeluarServices;
