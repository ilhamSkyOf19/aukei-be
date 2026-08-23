"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BarangKeluarControllers = void 0;
const response_type_1 = require("../types/response.type");
const barangKeluar_service_1 = require("../services/barangKeluar.service");
const barangKeluarDetail_service_1 = require("../services/barangKeluarDetail.service");
const constant_types_1 = require("../types/constant.types");
const produk_service_1 = require("../services/produk.service");
const notifikasiProduk_service_1 = require("../services/notifikasiProduk.service");
const pengajuanBarang_service_1 = require("../services/pengajuanBarang.service");
const helpers_1 = require("../helpers/helpers");
class BarangKeluarControllers {
    // utils posted
    static async utilsPosted(id, tx) {
        // find barang Keluar detail
        const findBarangKeluar = await barangKeluar_service_1.BarangKeluarServices.findDetail(id, tx);
        // check
        if (!findBarangKeluar) {
            return { data: null, message: "Barang keluar tidak ditemukan" };
        }
        // check barang Keluar detail
        if (!findBarangKeluar.detailBarangKeluars.length)
            return {
                data: null,
                message: "Mohon lengkapi daftar keluar sebelum memposting",
                customField: ["empty_barang_keluar"],
            };
        // find barang Keluar detail
        const findBarangKeluarDetails = await barangKeluarDetail_service_1.BarangKeluarDetailServices.findManyByIds(findBarangKeluar.detailBarangKeluars.map((item) => item.id), tx);
        // check
        if (!findBarangKeluarDetails) {
            return {
                data: null,
                message: "Barang keluar detail tidak ditemukan",
            };
        }
        let service = null;
        // service
        if (tx) {
            service = await barangKeluar_service_1.BarangKeluarServices.postedTx({
                barangKeluarId: id,
                produks: findBarangKeluarDetails.map((item) => ({
                    id: item.produk.id,
                    stok: item.jumlahStok,
                    barangKeluarDetailId: item.id,
                })),
                status: constant_types_1.STATUS_INVENTORI_TYPE.POSTED,
            }, tx, false);
        }
        else {
            service = await barangKeluar_service_1.BarangKeluarServices.posted({
                barangKeluarId: id,
                produks: findBarangKeluarDetails.map((item) => ({
                    id: item.produk.id,
                    stok: item.jumlahStok,
                    barangKeluarDetailId: item.id,
                })),
                status: constant_types_1.STATUS_INVENTORI_TYPE.POSTED,
            });
        }
        // check service
        if (!service) {
            return {
                data: null,
                message: "Gagal posted barang masuk",
            };
        }
        // push notifikasi
        await notifikasiProduk_service_1.NotifikasiProdukServices.pushNotifikasiRaw(service.detailBarangKeluars.map((item) => ({
            produkId: item.produk.id,
            stokCurrent: item.produk.stok,
            stokMinimum: item.stokMinimum,
        }), tx));
        return {
            data: service,
            message: "success posted",
        };
    }
    // utils cancel posted
    static async utilsCancelPosted(id, status) {
        // find barang keluar detail
        const findBarangKeluar = await barangKeluar_service_1.BarangKeluarServices.findDetail(id);
        // check
        if (!findBarangKeluar) {
            return {
                data: null,
                message: "Barang keluar tidak ditemukan",
            };
        }
        // check date posted
        const isExpired = Date.now() -
            new Date(findBarangKeluar.postedAt ?? findBarangKeluar.updatedAt).getTime() >
            1 * 60 * 1000;
        if (isExpired) {
            return {
                data: null,
                message: "Barang keluar sudah tidak dapat dibatalkan",
            };
        }
        let service = null;
        // service
        service = await barangKeluar_service_1.BarangKeluarServices.cancelPosted(id, status);
        // check service
        if (!service) {
            return {
                data: null,
                message: "Gagal posted barang keluar",
            };
        }
        return {
            data: service,
            message: "success",
        };
    }
    // create
    static async create(req, res, next) {
        try {
            // get body
            const { tanggalKeluar, keterangan, jenisKeluarId } = req.body;
            // get role
            const { id, role } = req.data;
            // find
            const getLastNumber = await barangKeluar_service_1.BarangKeluarServices.findLastTodayBarangKeluar();
            // generate kode referensi
            const kodeReferensi = getLastNumber
                ? String(getLastNumber.lastNumber + 1).padStart(4, "0")
                : "0001";
            // create barang Keluar
            const service = await barangKeluar_service_1.BarangKeluarServices.create({
                ownerAuthorId: role === constant_types_1.ROLE_INTERNAL_TYPE.OWNER ? id : undefined,
                jenisKeluarId,
                keterangan,
                tanggalKeluar,
                kodeReferensi,
            });
            //   check service
            if (!service)
                return response_type_1.ResponseResult.error(res, 400, "Gagal membuat barang keluar");
            // push riwayat
            if (role === constant_types_1.ROLE_INTERNAL_TYPE.KASIR) {
                // push notifikasi
                await pengajuanBarang_service_1.PengajuanBarangServices.createRiwayat({
                    barangKeluarId: service.id,
                    authorId: id,
                    keterangan: "Membuat data barang keluar",
                    status: service.status,
                });
            }
            return response_type_1.ResponseResult.success(service, res, 201, "Success create barang keluar");
        }
        catch (error) {
            next(error);
        }
    }
    // update
    static async update(req, res, next) {
        try {
            // get id from validated params
            const { id } = res.locals.validatedParams;
            // get body
            const { tanggalKeluar, keterangan, jenisKeluarId } = req.body;
            // create barang Keluar
            const service = await barangKeluar_service_1.BarangKeluarServices.update({
                id,
                req: {
                    tanggalKeluar,
                    keterangan,
                    jenisKeluarId,
                },
            });
            return response_type_1.ResponseResult.success(service, res, 200, "Success update data barang keluar");
        }
        catch (error) {
            next(error);
        }
    }
    // find all
    static async findAll(_req, res, next) {
        try {
            // get query from validated query
            const { limit, page, search, sort, endDate, startDate } = res.locals.validatedQuery;
            const { startDate: startDateValidated, endDate: endDateValidated } = (0, helpers_1.formatRangeDate)({ startDate, endDate });
            // call service
            const service = await barangKeluar_service_1.BarangKeluarServices.findAll({
                limit,
                page,
                search,
                sort,
                endDate: endDateValidated,
                startDate: startDateValidated,
            });
            return response_type_1.ResponseResult.success(service, res, 200, "Success get all barang keluar");
        }
        catch (error) {
            next(error);
        }
    }
    // find all
    static async findAllWithAuthor(_req, res, next) {
        try {
            // get query from validated query
            const { limit, page, search, sort, endDate, startDate } = res.locals.validatedQuery;
            // call service
            const service = await barangKeluar_service_1.BarangKeluarServices.findAllWithAuthor({
                limit,
                page,
                search,
                sort,
                endDate,
                startDate,
            });
            return response_type_1.ResponseResult.success(service, res, 200, "Success get all barang keluar");
        }
        catch (error) {
            next(error);
        }
    }
    // find detail
    static async findDetail(_req, res, next) {
        try {
            // get id from validated params
            const { id } = res.locals.validatedParams;
            // call service
            const service = await barangKeluar_service_1.BarangKeluarServices.findDetail(id);
            // check service
            if (!service)
                return response_type_1.ResponseResult.error(res, 404, "Barang keluar tidak ditemukan");
            return response_type_1.ResponseResult.success(service, res, 200, "Success get detail barang keluar");
        }
        catch (error) {
            next(error);
        }
    }
    // posted
    static async posted(_req, res, next) {
        try {
            // get id
            const { id } = res.locals.validatedParams;
            // call posted
            const posted = await BarangKeluarControllers.utilsPosted(id);
            // check
            if (posted.data === null) {
                return response_type_1.ResponseResult.error(res, 400, posted.message, posted.customField);
            }
            return response_type_1.ResponseResult.success(posted.data, res, 200, "Success posted barang Keluar");
        }
        catch (error) {
            next(error);
        }
    }
    static async cancelPosted(_req, res, next) {
        try {
            // get id
            const { id } = res.locals.validatedParams;
            // call utils
            const service = await BarangKeluarControllers.utilsCancelPosted(id);
            if (service.data === null) {
                return response_type_1.ResponseResult.error(res, 400, service.message);
            }
            // push notifikasi
            await notifikasiProduk_service_1.NotifikasiProdukServices.pushNotifikasiRaw(service.data.detailBarangKeluars.map((item) => ({
                produkId: item.produk.id,
                stokCurrent: item.produk.stok,
                stokMinimum: item.stokMinimum,
            })));
            return response_type_1.ResponseResult.success(service.data, res, 200, "Success posted barang keluar");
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
            // find barang Keluar with detail
            const findBarangKeluar = await barangKeluar_service_1.BarangKeluarServices.findDetail(id);
            // check
            if (!findBarangKeluar) {
                return response_type_1.ResponseResult.error(res, 404, "Barang Keluar tidak ditemukan");
            }
            // check status
            if (findBarangKeluar.status === constant_types_1.STATUS_INVENTORI_TYPE.POSTED) {
                // update stock
                await Promise.all(findBarangKeluar.detailBarangKeluars.map(async (item) => {
                    const result = await produk_service_1.ProdukServices.incrementStok({
                        id: item.produk.id,
                        stok: item.jumlahStok,
                    });
                    if (!result)
                        return;
                }));
            }
            // delete barang Keluar
            const service = await barangKeluar_service_1.BarangKeluarServices.delete(id);
            // check
            if (!service) {
                return response_type_1.ResponseResult.error(res, 400, "Gagal menghapus barang Keluar");
            }
            return response_type_1.ResponseResult.successNoContent(res, "Success delete barang Keluar");
        }
        catch (error) {
            next(error);
        }
    }
    // delete many
    static async deleteMany(req, res, next) {
        try {
            // get id from params
            const { ids } = req.body;
            // find barang Keluar with detail
            const findBarangKeluar = await barangKeluar_service_1.BarangKeluarServices.findManyByIds(ids);
            // check
            if (!findBarangKeluar) {
                return response_type_1.ResponseResult.error(res, 404, "Barang Keluar tidak ditemukan");
            }
            // check status
            if (findBarangKeluar.some((item) => item.status === constant_types_1.STATUS_INVENTORI_TYPE.POSTED)) {
                return response_type_1.ResponseResult.error(res, 400, "Tidak dapat menghapus barang Keluar yang sudah diposting");
            }
            // delete barang Keluar
            const service = await barangKeluar_service_1.BarangKeluarServices.deleteMany(ids);
            // check
            if (!service) {
                return response_type_1.ResponseResult.error(res, 400, "Gagal menghapus barang Keluar");
            }
            return response_type_1.ResponseResult.successNoContent(res, "Success delete barang Keluar");
        }
        catch (error) {
            next(error);
        }
    }
    // find all by author
    static async findAllByAuthor(req, res, next) {
        try {
            // get author id
            const id = req.data?.id;
            // get query from validated query
            const { limit, page, search, sort, endDate, startDate } = res.locals.validatedQuery;
            // call service
            const service = await barangKeluar_service_1.BarangKeluarServices.findAllByAuthor({
                authorId: id,
                query: {
                    limit,
                    page,
                    search,
                    sort,
                    endDate,
                    startDate,
                },
            });
            return response_type_1.ResponseResult.success(service, res, 200, "keluar");
        }
        catch (error) {
            next(error);
        }
    }
}
exports.BarangKeluarControllers = BarangKeluarControllers;
