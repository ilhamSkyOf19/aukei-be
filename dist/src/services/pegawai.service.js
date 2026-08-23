"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PegawaiServices = void 0;
const prisma_1 = __importDefault(require("../libs/prisma"));
const pegawai_model_1 = require("../models/pegawai.model");
const constant_types_1 = require("../types/constant.types");
class PegawaiServices {
    // find all
    static async findAll(params) {
        // get query
        const { query: { limit = 8, page = 1, search, sort }, } = params;
        // get current page
        const currentPage = page < 1 ? 1 : page;
        // conditional
        const conditional = {
            role: constant_types_1.ROLE_INTERNAL_TYPE.KASIR,
            nama: {
                contains: search,
            },
        };
        // get total data
        const totalData = await prisma_1.default.penggunaInternal.count({
            where: conditional,
        });
        // get total page
        const totalPage = Math.ceil(totalData / limit);
        // get data
        const result = await prisma_1.default.penggunaInternal.findMany({
            where: conditional,
            select: this.select,
            skip: (currentPage - 1) * limit,
            take: limit,
            orderBy: {
                createdAt: sort ? sort : "asc",
            },
        });
        return {
            data: result.map((item) => (0, pegawai_model_1.toResponsePegawaiType)({
                ...item,
                role: item.role,
            })),
            meta: {
                totalData,
                totalPage,
                currentPage,
                limit,
            },
        };
    }
    //   create
    static async create(req) {
        // get req
        const { nama, password, role, username } = req;
        // call db
        const result = await prisma_1.default.penggunaInternal.create({
            data: {
                nama,
                password,
                role,
                username,
            },
            select: this.select,
        });
        return (0, pegawai_model_1.toResponsePegawaiType)({
            ...result,
            role: result.role,
        });
    }
    // update
    static async update(params) {
        // get params
        const { id, req } = params;
        // call db
        const result = await prisma_1.default.penggunaInternal.update({
            where: {
                id,
            },
            data: {
                ...req,
            },
            select: this.select,
        });
        // check result
        if (!result) {
            return null;
        }
        return (0, pegawai_model_1.toResponsePegawaiType)({
            ...result,
            role: result.role,
        });
    }
    // update is active
    static async updateIsActive(params) {
        // params
        const { id, status } = params;
        // call prisma
        const result = await prisma_1.default.penggunaInternal.update({
            where: {
                id,
                role: constant_types_1.ROLE_INTERNAL_TYPE.KASIR,
            },
            data: {
                isActive: status,
            },
            select: this.select,
        });
        if (!result)
            return null;
        return (0, pegawai_model_1.toResponsePegawaiType)({
            ...result,
            role: result.role,
        });
    }
    // delete
    static async delete(params) {
        // call db
        const result = await prisma_1.default.penggunaInternal.deleteMany({
            where: {
                id: params.id,
            },
        });
        return result.count > 0 ? true : false;
    }
    // delete many
    static async deleteMany(params) {
        // call db
        const result = await prisma_1.default.penggunaInternal.deleteMany({
            where: {
                id: {
                    in: params.ids,
                },
            },
        });
        return result.count > 0 ? true : false;
    }
}
exports.PegawaiServices = PegawaiServices;
PegawaiServices.select = {
    id: true,
    nama: true,
    username: true,
    role: true,
    isActive: true,
};
