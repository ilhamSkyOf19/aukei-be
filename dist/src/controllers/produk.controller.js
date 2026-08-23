"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProdukControllers = void 0;
const response_type_1 = require("../types/response.type");
const produk_service_1 = require("../services/produk.service");
const file_service_1 = require("../services/file.service");
const validationFormData_validation_1 = require("../validations/validationFormData.validation");
const produk_validation_1 = require("../validations/produk.validation");
class ProdukControllers {
    static async create(req, res, next) {
        try {
            // check req file
            if (!req.file)
                return response_type_1.ResponseResult.error(res, 400, "gambar produk wajib diupload");
            const file = req.file;
            const { hargaBeli, hargaJual, isiPerBox, kategoriId, stokMinimum } = req.body;
            // validation form data
            const validatedBody = (0, validationFormData_validation_1.validationFormData)(produk_validation_1.ProdukValidation.CREATE, {
                ...req.body,
                hargaBeli: Number(hargaBeli),
                hargaJual: Number(hargaJual),
                isiPerBox: Number(isiPerBox),
                kategoriId: Number(kategoriId),
                stokMinimum: Number(stokMinimum),
            });
            // check validation
            // check body
            if (validatedBody.meta.statusCode !== 200 || !validatedBody.data) {
                // return
                return response_type_1.ResponseResult.error(res, validatedBody.meta.statusCode, validatedBody.meta.message, validatedBody.meta.customField);
            }
            const service = await produk_service_1.ProdukServices.create({
                kategoriId: validatedBody.data.kategoriId,
                nama: validatedBody.data.nama,
                kode: validatedBody.data.kode,
                hargaBeli: validatedBody.data.hargaBeli,
                hargaJual: validatedBody.data.hargaJual,
                isiPerBox: validatedBody.data.isiPerBox,
                stokMinimum: validatedBody.data.stokMinimum,
                img: file.filename,
            });
            return response_type_1.ResponseResult.success(service, res, 201, "success create produk");
        }
        catch (error) {
            // delete form form request
            if (req.file)
                await file_service_1.FileService.deleteFileFromRequest(req.file.path);
            next(error);
        }
    }
    // tambahkan img pada update
    static async update(req, res, next) {
        try {
            const { hargaBeli, hargaJual, isiPerBox, kategoriId, stokMinimum } = req.body;
            // validation form data
            const validatedBody = (0, validationFormData_validation_1.validationFormData)(produk_validation_1.ProdukValidation.UPDATE, {
                ...req.body,
                ...(hargaBeli && { hargaBeli: Number(hargaBeli) }),
                ...(hargaJual && { hargaJual: Number(hargaJual) }),
                ...(isiPerBox && { isiPerBox: Number(isiPerBox) }),
                ...(kategoriId && { kategoriId: Number(kategoriId) }),
                ...(stokMinimum && { stokMinimum: Number(stokMinimum) }),
            });
            // check validation
            if (validatedBody.meta.statusCode !== 200 || !validatedBody.data) {
                // return
                return response_type_1.ResponseResult.error(res, validatedBody.meta.statusCode, validatedBody.meta.message, validatedBody.meta.customField);
            }
            const { id } = res.locals.validatedParams;
            // find produk by id
            const findProduk = await produk_service_1.ProdukServices.findById({ id });
            // check
            if (!findProduk) {
                return response_type_1.ResponseResult.error(res, 404, "produk tidak ditemukan");
            }
            // filename
            let filename = null;
            // check file req
            if (req.file) {
                filename = req.file.filename;
                const fileOld = findProduk.img.split("/").pop();
                // delete file old
                await file_service_1.FileService.deleteFileFromPath("produk", fileOld);
            }
            // service
            const service = await produk_service_1.ProdukServices.update(id, {
                ...validatedBody.data,
                ...(filename !== null && { img: filename }),
            });
            return response_type_1.ResponseResult.success(service, res, 200, "success update produk");
        }
        catch (error) {
            // delete form form request
            if (req.file)
                await file_service_1.FileService.deleteFileFromRequest(req.file.path);
            next(error);
        }
    }
    static async findAll(_req, res, next) {
        try {
            const { page, limit, search, sort, kategori } = res.locals.validatedQuery;
            const service = await produk_service_1.ProdukServices.findAll({
                page,
                limit,
                search,
                sort,
                kategori,
            });
            return response_type_1.ResponseResult.success(service, res);
        }
        catch (error) {
            next(error);
        }
    }
    // find all for choose
    static async findAllForChoose(_req, res, next) {
        try {
            const { search } = res.locals.validatedQuery;
            const service = await produk_service_1.ProdukServices.findAllForChoose({
                search,
            });
            return response_type_1.ResponseResult.success(service, res);
        }
        catch (error) {
            next(error);
        }
    }
    static async findById(_req, res, next) {
        try {
            // get id from validated params
            const { id } = res.locals.validatedParams;
            const service = await produk_service_1.ProdukServices.findById({ id });
            if (!service)
                return response_type_1.ResponseResult.error(res, 404, "produk tidak ditemukan");
            return response_type_1.ResponseResult.success(service, res, 200, "success get produk");
        }
        catch (error) {
            next(error);
        }
    }
    // update is active
    static async updateIsActive(req, res, next) {
        try {
            // get body
            const { status } = req.body;
            // get id from validated params
            const { id } = res.locals.validatedParams;
            const service = await produk_service_1.ProdukServices.updateIsActive({
                id,
                isActive: status,
            });
            if (!service)
                return response_type_1.ResponseResult.error(res, 404, "produk tidak ditemukan");
            return response_type_1.ResponseResult.success(service, res, 200, "success update produk");
        }
        catch (error) {
            next(error);
        }
    }
    // delete
    static async delete(_req, res, next) {
        try {
            // get id from validated params
            const { id } = res.locals.validatedParams;
            // check
            const checkRelation = await produk_service_1.ProdukServices.checkRelation({ id });
            console.log("check", checkRelation);
            if (checkRelation)
                return response_type_1.ResponseResult.error(res, 400, "Produk tidak dapat dihapus karena memiliki relation", ["existing_relation"]);
            const service = await produk_service_1.ProdukServices.delete({
                id,
            });
            if (!service)
                return response_type_1.ResponseResult.error(res, 404, "produk tidak ditemukan");
            return response_type_1.ResponseResult.success(null, res, 200, "success delete produk");
        }
        catch (error) {
            next(error);
        }
    }
    // find all for kasir with pelanggan id
    static async findAllForKasirWithPelanggan(_req, res, next) {
        try {
            const { page, search, kategori, pelangganId } = res.locals.validatedQuery;
            const service = await produk_service_1.ProdukServices.findAllForKasirWithPelanggan({
                pelangganId,
                page,
                search,
                kategori,
            });
            return response_type_1.ResponseResult.success(service, res);
        }
        catch (error) {
            next(error);
        }
    }
    // pantauan stok
    static async pantauanStok(_req, res, next) {
        try {
            const { page, limit, search, sort, kategori } = res.locals.validatedQuery;
            const service = await produk_service_1.ProdukServices.pantauanStok({
                page,
                limit,
                search,
                sort,
                kategori,
            });
            return response_type_1.ResponseResult.success(service, res);
        }
        catch (error) {
            next(error);
        }
    }
    // get modal
    static async getModalHarga(_req, res, next) {
        try {
            // get id
            const { id } = res.locals.validatedParams;
            // call service
            const service = await produk_service_1.ProdukServices.getModalHarga({ produkId: id });
            // return
            return response_type_1.ResponseResult.success(service, res);
        }
        catch (error) {
            next(error);
        }
    }
    // update harga jual
    static async updateHargaJual(req, res, next) {
        try {
            // get id
            const { id } = res.locals.validatedParams;
            // get harga jual
            const hargaJual = req.body.hargaJual;
            // call service
            const service = await produk_service_1.ProdukServices.updateHargaJual(id, hargaJual);
            // return
            return response_type_1.ResponseResult.success(service, res);
        }
        catch (error) {
            next(error);
        }
    }
}
exports.ProdukControllers = ProdukControllers;
