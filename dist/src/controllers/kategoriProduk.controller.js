"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.KategoriProdukController = void 0;
const response_type_1 = require("../types/response.type");
const ketegoriProduk_service_1 = require("../services/ketegoriProduk.service");
class KategoriProdukController {
    static async create(req, res, next) {
        try {
            const body = req.body;
            const service = await ketegoriProduk_service_1.KategoriProdukServices.create({
                nama: body.nama.trim(),
                ...(body.keterangan !== undefined && {
                    keterangan: body.keterangan.trim(),
                }),
            });
            return response_type_1.ResponseResult.success(service, res, 201, "success create kategori produk");
        }
        catch (error) {
            next(error);
        }
    }
    static async update(req, res, next) {
        try {
            const { id } = res.locals.validatedParams;
            //   get body request
            const body = req.body;
            const service = await ketegoriProduk_service_1.KategoriProdukServices.update({
                id,
                req: body,
            });
            return response_type_1.ResponseResult.success(service, res, 200, "success update kategori produk");
        }
        catch (error) {
            next(error);
        }
    }
    static async findAll(_req, res, next) {
        try {
            // get query
            const { limit, page, search, sort } = res.locals.validatedQuery;
            const service = await ketegoriProduk_service_1.KategoriProdukServices.findAll({
                limit,
                page,
                search,
                sort,
            });
            return response_type_1.ResponseResult.success(service, res, 200, "success get kategori produk");
        }
        catch (error) {
            next(error);
        }
    }
    // find for choose
    static async forChoose(_req, res, next) {
        try {
            // call service
            const service = await ketegoriProduk_service_1.KategoriProdukServices.forChoose();
            return response_type_1.ResponseResult.success(service, res, 200, "success get kategori produk");
        }
        catch (error) {
            next(error);
        }
    }
    static async findById(req, res, next) {
        try {
            const { id } = res.locals.validatedParams;
            const service = await ketegoriProduk_service_1.KategoriProdukServices.findById(id);
            if (!service) {
                return response_type_1.ResponseResult.error(res, 404, "kategori produk tidak ditemukan");
            }
            return response_type_1.ResponseResult.success(service, res, 200, "success get kategori produk");
        }
        catch (error) {
            next(error);
        }
    }
    static async delete(req, res, next) {
        try {
            const { id } = res.locals.validatedParams;
            const service = await ketegoriProduk_service_1.KategoriProdukServices.delete(id);
            if (!service) {
                return response_type_1.ResponseResult.error(res, 404, "kategori produk tidak ditemukan");
            }
            return response_type_1.ResponseResult.success(null, res, 200, "success delete kategori produk");
        }
        catch (error) {
            next(error);
        }
    }
}
exports.KategoriProdukController = KategoriProdukController;
