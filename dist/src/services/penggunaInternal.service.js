"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PenggunaInternalServices = void 0;
const prisma_1 = __importDefault(require("../libs/prisma"));
const penggunaInternal_model_1 = require("../models/penggunaInternal.model");
class PenggunaInternalServices {
    // create
    static async create(req) {
        const result = await prisma_1.default.penggunaInternal.create({
            data: {
                nama: req.nama,
                username: req.username,
                password: req.password,
                role: req.role,
            },
            select: {
                id: true,
                nama: true,
                username: true,
                role: true,
                createdAt: true,
                updatedAt: true,
                isActive: true,
            },
        });
        if (!result)
            return null;
        return (0, penggunaInternal_model_1.toResponsePenggunaInternal)({
            ...result,
            role: result.role,
        });
    }
    // find by identifier
    static async findByIdentifier(params) {
        const { identifier } = params;
        const pengguna = await prisma_1.default.penggunaInternal.findUnique({
            where: {
                username: identifier,
                isActive: true,
            },
            select: {
                id: true,
                nama: true,
                username: true,
                role: true,
                password: true,
                isActive: true,
            },
        });
        if (!pengguna)
            return null;
        return {
            ...pengguna,
            role: pengguna.role,
        };
    }
    //   find by id and role
    static async findByIdAndRole(data) {
        const pengguna = await prisma_1.default.penggunaInternal.findFirst({
            where: {
                id: data.id,
                role: data.role,
                isActive: true,
            },
            select: {
                id: true,
                nama: true,
                username: true,
                role: true,
                isActive: true,
            },
        });
        if (!pengguna)
            return null;
        return (0, penggunaInternal_model_1.toResponsePenggunaInternal)({
            ...pengguna,
            role: pengguna.role,
        });
    }
    // find by id
    static async findById(id) {
        const pengguna = await prisma_1.default.penggunaInternal.findUnique({
            where: {
                id,
            },
            select: {
                id: true,
                nama: true,
                username: true,
                role: true,
                isActive: true,
            },
        });
        if (!pengguna)
            return null;
        return (0, penggunaInternal_model_1.toResponsePenggunaInternal)({
            ...pengguna,
            role: pengguna.role,
        });
    }
    //   delete by id
    static async delete(id) {
        const result = await prisma_1.default.penggunaInternal.deleteMany({
            where: {
                id,
            },
        });
        return result.count > 0;
    }
}
exports.PenggunaInternalServices = PenggunaInternalServices;
