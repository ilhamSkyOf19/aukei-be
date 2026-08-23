"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.JenisKeluarControllers = void 0;
const response_type_1 = require("../types/response.type");
const jenisKeluar_service_1 = require("../services/jenisKeluar.service");
class JenisKeluarControllers {
    // find by id
    static async findById(_req, res, next) {
        try {
            // get id from params
            const { id } = res.locals.validatedParams;
            // call service
            const service = await jenisKeluar_service_1.JenisKeluarServices.findById(id);
            // return
            return response_type_1.ResponseResult.success(service, res, 200, "Success get jenis keluar");
        }
        catch (error) {
            next(error);
        }
    }
    // find all
    static async findAll(_req, res, next) {
        try {
            // call service
            const service = await jenisKeluar_service_1.JenisKeluarServices.findAll();
            // return
            return response_type_1.ResponseResult.success(service, res, 200, "Success get all jenis keluar");
        }
        catch (error) {
            next(error);
        }
    }
    // create
    static async create(req, res, next) {
        try {
            // get body
            const body = req.body;
            // call service
            const service = await jenisKeluar_service_1.JenisKeluarServices.create({
                nama: body.nama.trim().toLowerCase(),
            });
            // return
            return response_type_1.ResponseResult.success(service, res, 201, "Success create jenis keluar");
        }
        catch (error) {
            next(error);
        }
    }
    // update
    static async update(req, res, next) {
        try {
            // get body
            const body = req.body;
            // get params
            const { id } = res.locals.validatedParams;
            // find by id
            const findById = await jenisKeluar_service_1.JenisKeluarServices.findById(id);
            // not found
            if (!findById) {
                return response_type_1.ResponseResult.error(res, 404, "jenis keluar not found");
            }
            // call service
            const service = await jenisKeluar_service_1.JenisKeluarServices.update({
                id: id,
                nama: body?.nama?.trim().toLowerCase(),
            });
            return response_type_1.ResponseResult.success(service, res, 200, "Success update jenis keluar");
        }
        catch (error) {
            next(error);
        }
    }
    // delete
    static async delete(_req, res, next) {
        try {
            // get id from params
            const { id } = res.locals.validatedParams;
            // check
            const checkRelation = await jenisKeluar_service_1.JenisKeluarServices.checkJenisKeluarInBarang(id);
            if (checkRelation)
                return response_type_1.ResponseResult.error(res, 400, "Jenis keluar tidak dapat dihapus karena memiliki relasi data barang keluar");
            // get service
            await jenisKeluar_service_1.JenisKeluarServices.delete(id);
            return response_type_1.ResponseResult.successNoContent(res);
        }
        catch (error) {
            next(error);
        }
    }
}
exports.JenisKeluarControllers = JenisKeluarControllers;
