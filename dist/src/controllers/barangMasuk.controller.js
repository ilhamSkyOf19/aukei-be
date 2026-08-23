"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BarangMasukControllers = void 0;
const response_type_1 = require("../types/response.type");
const barangMasuk_service_1 = require("../services/barangMasuk.service");
const barangMasukDetail_service_1 = require("../services/barangMasukDetail.service");
const constant_types_1 = require("../types/constant.types");
const notifikasiProduk_service_1 = require("../services/notifikasiProduk.service");
const pengajuanBarang_service_1 = require("../services/pengajuanBarang.service");
const helpers_1 = require("../helpers/helpers");
class BarangMasukControllers {
    // utils posted
    static async utilsPosted(id, tx) {
        // find barang masuk detail
        const findBarangMasuk = await barangMasuk_service_1.BarangMasukServices.findDetail(id, tx);
        // check
        if (!findBarangMasuk) {
            return { data: null, message: "Barang masuk tidak ditemukan" };
        }
        // check barang masuk detail
        if (!findBarangMasuk.detailBarangMasuks.length)
            return {
                data: null,
                message: "Mohon lengkapi daftar masuk sebelum memposting",
                customField: ["empty_barang_masuk"],
            };
        // find barang masuk detail
        const findBarangMasukDetails = await barangMasukDetail_service_1.BarangMasukDetailServices.findManyByIds(findBarangMasuk.detailBarangMasuks.map((item) => item.id), tx);
        // check
        if (!findBarangMasukDetails) {
            return {
                data: null,
                message: "Barang masuk detail tidak ditemukan",
            };
        }
        //  get stok
        const getFinalStok = findBarangMasukDetails.map((item) => {
            // return
            return {
                id: item.produk.id,
                stok: item.produk.stok + item.jumlahStok,
            };
        });
        if (getFinalStok.some((item) => item === null)) {
            return {
                data: null,
                message: "Produk tidak ditemukan",
            };
        }
        let service = null;
        if (tx) {
            // service
            service = await barangMasuk_service_1.BarangMasukServices.postedTx({
                barangMasukId: id,
                barangMasukDetails: findBarangMasukDetails.map((item) => ({
                    id: item.id,
                    jumlahStok: item.jumlahStok,
                })),
                produks: getFinalStok,
                status: constant_types_1.STATUS_INVENTORI_TYPE.POSTED,
            }, tx);
        }
        else {
            service = await barangMasuk_service_1.BarangMasukServices.posted({
                barangMasukId: id,
                barangMasukDetails: findBarangMasukDetails.map((item) => ({
                    id: item.id,
                    jumlahStok: item.jumlahStok,
                })),
                produks: getFinalStok,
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
        await notifikasiProduk_service_1.NotifikasiProdukServices.pushNotifikasiRaw(service.detailBarangMasuks.map((item) => ({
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
        // find barang masuk detail
        const findBarangMasuk = await barangMasuk_service_1.BarangMasukServices.findDetail(id);
        // check
        if (!findBarangMasuk) {
            return {
                data: null,
                message: "Barang masuk tidak ditemukan",
            };
        }
        // check date posted
        const isExpired = Date.now() -
            new Date(findBarangMasuk.postedAt ?? findBarangMasuk.updatedAt).getTime() >
            1 * 60 * 1000;
        if (isExpired) {
            return {
                data: null,
                message: "Barang masuk sudah tidak dapat dibatalkan",
            };
        }
        // check barang masuk detail
        if (!findBarangMasuk.detailBarangMasuks.length)
            return {
                data: null,
                message: "Mohon lengkapi daftar barang masuk sebelum memposting",
            };
        // find barang masuk detail
        const findBarangMasukDetails = await barangMasukDetail_service_1.BarangMasukDetailServices.findManyByIds(findBarangMasuk.detailBarangMasuks.map((item) => item.id));
        // check
        if (!findBarangMasukDetails) {
            return {
                data: null,
                message: "Barang masuk detail tidak ditemukan",
            };
        }
        // service
        const service = await barangMasuk_service_1.BarangMasukServices.cancelPosted(id, status);
        // check service
        if (!service) {
            return {
                data: null,
                message: "Gagal posted barang masuk",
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
            const { tanggalMasuk, keterangan } = req.body;
            // get role
            const { id, role } = req.data;
            // find
            const getLastNumber = await barangMasuk_service_1.BarangMasukServices.findLastTodayBarangMasuk();
            // generate kode referensi
            const kodeReferensi = getLastNumber
                ? String(getLastNumber.lastNumber + 1).padStart(4, "0")
                : "0001";
            // create barang masuk
            const service = await barangMasuk_service_1.BarangMasukServices.create({
                ownerAuthorId: role === constant_types_1.ROLE_INTERNAL_TYPE.OWNER ? id : undefined,
                keterangan,
                tanggalMasuk,
                kodeReferensi,
            });
            //   check service
            if (!service)
                return response_type_1.ResponseResult.error(res, 400, "Gagal membuat barang masuk");
            // push riwayat
            if (role === constant_types_1.ROLE_INTERNAL_TYPE.KASIR) {
                // push notifikasi
                await pengajuanBarang_service_1.PengajuanBarangServices.createRiwayat({
                    barangMasukId: service.id,
                    authorId: id,
                    keterangan: "Membuat barang masuk",
                    status: service.status,
                });
            }
            return response_type_1.ResponseResult.success(service, res, 201, "Success create barang masuk");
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
            const { tanggalMasuk, keterangan } = req.body;
            // create barang masuk
            const service = await barangMasuk_service_1.BarangMasukServices.update({
                id,
                req: {
                    tanggalMasuk,
                    keterangan,
                },
            });
            return response_type_1.ResponseResult.success(service, res, 200, "Success update data barang masuk");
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
            // format date
            const { endDate: endDateValidated, startDate: startDateValidated } = (0, helpers_1.formatRangeDate)({ endDate, startDate });
            // call service
            const service = await barangMasuk_service_1.BarangMasukServices.findAll({
                limit,
                page,
                search,
                sort,
                endDate: endDateValidated,
                startDate: startDateValidated,
            });
            return response_type_1.ResponseResult.success(service, res, 200, "Success get all barang masuk");
        }
        catch (error) {
            next(error);
        }
    }
    // find all with author
    static async findAllWithAuthor(_req, res, next) {
        try {
            // get query from validated query
            const { limit, page, search, sort, endDate, startDate } = res.locals.validatedQuery;
            // format date
            const { endDate: endDateValidated, startDate: startDateValidated } = (0, helpers_1.formatRangeDate)({ endDate, startDate });
            // call service
            const service = await barangMasuk_service_1.BarangMasukServices.findAllWithAuthor({
                limit,
                page,
                search,
                sort,
                endDate: endDateValidated,
                startDate: startDateValidated,
            });
            return response_type_1.ResponseResult.success(service, res, 200, "Success get all barang masuk");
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
            const service = await barangMasuk_service_1.BarangMasukServices.findDetail(id);
            // check service
            if (!service)
                return response_type_1.ResponseResult.error(res, 404, "Barang masuk tidak ditemukan");
            return response_type_1.ResponseResult.success(service, res, 200, "Success get detail barang masuk");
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
            // call utils posted
            const posted = await BarangMasukControllers.utilsPosted(id);
            // check
            if (posted.data === null) {
                return response_type_1.ResponseResult.error(res, 400, posted.message, posted.customField);
            }
            // return
            return response_type_1.ResponseResult.success(posted.data, res, 200, "Success posted barang masuk");
        }
        catch (error) {
            next(error);
        }
    }
    // posted
    // Sesuaikan lagi, untuk cancel posted ini terintegrasi dengan data riwayat pengajuan barang, jika di cancel dan data tersebut memiliki riwayat pengajuan, maka update riwayat terakhir nya sesuai dengan status yang di berikan dan berikan request data keterangan juga
    static async cancelPosted(_req, res, next) {
        try {
            // get id
            const { id } = res.locals.validatedParams;
            // utils cancel posted
            const service = await BarangMasukControllers.utilsCancelPosted(id);
            if (service.data === null)
                return response_type_1.ResponseResult.error(res, 400, service.message);
            // push notifikasi
            await notifikasiProduk_service_1.NotifikasiProdukServices.pushNotifikasiRaw(service.data.detailBarangMasuks.map((item) => ({
                produkId: item.produk.id,
                stokCurrent: item.produk.stok,
                stokMinimum: item.stokMinimum,
            })));
            return response_type_1.ResponseResult.success(service.data, res, 200, "Success posted barang masuk");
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
            // find barang masuk with detail
            const findBarangMasuk = await barangMasuk_service_1.BarangMasukServices.findDetail(id);
            // check
            if (!findBarangMasuk) {
                return response_type_1.ResponseResult.error(res, 404, "Barang masuk tidak ditemukan");
            }
            // check status
            if (findBarangMasuk.status === constant_types_1.STATUS_INVENTORI_TYPE.POSTED) {
                return response_type_1.ResponseResult.error(res, 400, "Tidak dapat menghapus barang masuk yang sudah diposting");
            }
            // delete barang masuk
            const service = await barangMasuk_service_1.BarangMasukServices.delete(id);
            // check
            if (!service) {
                return response_type_1.ResponseResult.error(res, 400, "Gagal menghapus barang masuk");
            }
            return response_type_1.ResponseResult.successNoContent(res, "Success delete barang masuk");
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
            // find barang masuk with detail
            const findBarangMasuk = await barangMasuk_service_1.BarangMasukServices.findManyByIds(ids);
            // check
            if (!findBarangMasuk) {
                return response_type_1.ResponseResult.error(res, 404, "Barang masuk tidak ditemukan");
            }
            // check status
            if (findBarangMasuk.some((item) => item.status === constant_types_1.STATUS_INVENTORI_TYPE.POSTED)) {
                return response_type_1.ResponseResult.error(res, 400, "Tidak dapat menghapus barang masuk yang sudah diposting");
            }
            // delete barang masuk
            const service = await barangMasuk_service_1.BarangMasukServices.deleteMany(ids);
            // check
            if (!service) {
                return response_type_1.ResponseResult.error(res, 400, "Gagal menghapus barang masuk");
            }
            return response_type_1.ResponseResult.successNoContent(res, "Success delete barang masuk");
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
            // format date
            const { startDate: startDateValidated, endDate: endDateValidated } = (0, helpers_1.formatRangeDate)({ startDate, endDate });
            // call service
            const service = await barangMasuk_service_1.BarangMasukServices.findAllByAuthor({
                authorId: id,
                query: {
                    limit,
                    page,
                    search,
                    sort,
                    endDate: endDateValidated,
                    startDate: startDateValidated,
                },
            });
            return response_type_1.ResponseResult.success(service, res, 200, "Success get all barang masuk");
        }
        catch (error) {
            next(error);
        }
    }
}
exports.BarangMasukControllers = BarangMasukControllers;
