"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PelangganControllers = void 0;
const response_type_1 = require("../types/response.type");
const pelanggan_service_1 = require("../services/pelanggan.service");
class PelangganControllers {
    static async create(req, res, next) {
        try {
            const { nama, noWa } = req.body;
            const service = await pelanggan_service_1.PelangganServices.create({
                nama: nama.trim(),
                noWa: noWa.trim(),
            });
            //   check
            if (!service)
                return response_type_1.ResponseResult.error(res, 400, "gagal membuat pelanggan");
            return response_type_1.ResponseResult.success(service, res, 201, "success create pelanggan");
        }
        catch (error) {
            next(error);
        }
    }
    static async update(req, res, next) {
        try {
            const { id } = res.locals.validatedParams;
            const service = await pelanggan_service_1.PelangganServices.update({
                id,
                req: req.body,
            });
            return response_type_1.ResponseResult.success(service, res, 200, "success update pelanggan");
        }
        catch (error) {
            next(error);
        }
    }
    // update is active
    static async updateIsActive(req, res, next) {
        try {
            const id = res?.locals.validatedParams.id;
            // get body
            const status = req.body.status;
            // call service
            const service = await pelanggan_service_1.PelangganServices.updateActive({ id, status });
            // check status
            if (!service)
                return response_type_1.ResponseResult.error(res, 400, "pelanggan tidak ditemukan");
            return response_type_1.ResponseResult.success(service, res, 200, "pelanggan berhasil diupdate");
        }
        catch (error) {
            next(error);
        }
    }
    static async findById(_req, res, next) {
        try {
            // get id from validated params
            const { id } = res.locals.validatedParams;
            const service = await pelanggan_service_1.PelangganServices.findById(id);
            if (!service) {
                return response_type_1.ResponseResult.error(res, 404, "pelanggan tidak ditemukan");
            }
            return response_type_1.ResponseResult.success(service, res, 200, "success get pelanggan");
        }
        catch (error) {
            next(error);
        }
    }
    static async findAll(_req, res, next) {
        try {
            // get query from validated query
            const { limit, page, search, sort } = res.locals.validatedQuery;
            const service = await pelanggan_service_1.PelangganServices.findAll({
                limit,
                page,
                search,
                sort,
            });
            return response_type_1.ResponseResult.success(service, res);
        }
        catch (error) {
            next(error);
        }
    }
    // find all with riwayat
    static async findAllWithRiwayat(_req, res, next) {
        try {
            // get query from validated query
            const { limit, page, search, sort } = res.locals.validatedQuery;
            const service = await pelanggan_service_1.PelangganServices.findAllWithRiwayat({
                limit,
                page,
                search,
                sort,
            });
            return response_type_1.ResponseResult.success(service, res);
        }
        catch (error) {
            next(error);
        }
    }
    static async findAllForKeranjang(_req, res, next) {
        try {
            // get query from validated query
            const { page, search } = res.locals.validatedQuery;
            const service = await pelanggan_service_1.PelangganServices.findAllForKerangan({
                page,
                search,
            });
            return response_type_1.ResponseResult.success(service, res);
        }
        catch (error) {
            next(error);
        }
    }
    static async delete(_req, res, next) {
        try {
            // get id from validated params
            const { id } = res.locals.validatedParams;
            const service = await pelanggan_service_1.PelangganServices.delete(id);
            if (!service) {
                return response_type_1.ResponseResult.error(res, 404, "pelanggan tidak ditemukan");
            }
            return response_type_1.ResponseResult.success(null, res, 200, "success delete pelanggan");
        }
        catch (error) {
            next(error);
        }
    }
    // delete many
    static async deleteMany(req, res, next) {
        try {
            // get body
            const ids = req.body.ids;
            // check data
            const checkExisting = await pelanggan_service_1.PelangganServices.checkManyByIds(ids);
            if (!checkExisting)
                return response_type_1.ResponseResult.error(res, 404, "pelanggan tidak ditemukan", [
                    "not_existing",
                ]);
            await pelanggan_service_1.PelangganServices.deleteMany(ids);
            return response_type_1.ResponseResult.success(null, res, 200, "success delete pelanggan");
        }
        catch (error) {
            next(error);
        }
    }
}
exports.PelangganControllers = PelangganControllers;
