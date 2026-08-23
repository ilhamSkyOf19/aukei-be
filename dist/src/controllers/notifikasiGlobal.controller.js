"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.NotifikasiGlobalControllers = void 0;
const response_type_1 = require("../types/response.type");
const notifikasiProduk_service_1 = require("../services/notifikasiProduk.service");
const notifikasiTempo_service_1 = require("../services/notifikasiTempo.service");
const notifikasiPengajuanBarang_service_1 = require("../services/notifikasiPengajuanBarang.service");
const riwayatPengajuanReturn_service_1 = require("../services/riwayatPengajuanReturn.service");
class NotifikasiGlobalControllers {
    // find all
    static async findAll(req, res, next) {
        try {
            // get role
            const role = req.data?.role;
            let data = null;
            // call notifikasi produk
            const notifikasi = await notifikasiProduk_service_1.NotifikasiProdukServices.findAll({ limit: 4 });
            // call notifikasi overdue
            const notifikasiOverdue = await notifikasiTempo_service_1.NotifikasiTempoServices.findAll({
                limit: 4,
            });
            //  call notifikasi pengajuan barang
            const notifikasiPengajuanBarang = await notifikasiPengajuanBarang_service_1.NotifikasiPengajuanBarangServices.findAll({
                role: role,
                query: { limit: 4 },
            });
            // call notifikasi pengajuan retur barang
            const notifikasiPengajuanReturBarang = await riwayatPengajuanReturn_service_1.RiwayatPengajuanReturnServices.findAllForHighlight({
                role: role,
            });
            // check length
            if ((notifikasi && notifikasi.data.length > 0) ||
                (notifikasiOverdue && notifikasiOverdue.data.length > 0) ||
                (notifikasiPengajuanBarang &&
                    notifikasiPengajuanBarang.data.length > 0) ||
                (notifikasiPengajuanReturBarang &&
                    notifikasiPengajuanReturBarang.length > 0)) {
                // push notifikasi produk
                data = {
                    notifikasiProduk: notifikasi?.data ?? [],
                    notifikasiTempoOverdue: notifikasiOverdue?.data ?? [],
                    notifikasiPengajuanBarang: notifikasiPengajuanBarang?.data ?? [],
                    notifikasiPengajuanReturBarang: notifikasiPengajuanReturBarang ?? [],
                };
            }
            return response_type_1.ResponseResult.success(data, res, 200, "success find all notifikasi global");
        }
        catch (error) {
            next(error);
        }
    }
    // find all notifikasi produk
    static async findAllNotifikasiProduk(_req, res, next) {
        try {
            // get query
            const query = res.locals.validatedQuery;
            // call service
            const service = await notifikasiProduk_service_1.NotifikasiProdukServices.findAll(query);
            // return
            return response_type_1.ResponseResult.success(service, res, 200, "success find all notifikasi produk");
        }
        catch (error) {
            next(error);
        }
    }
    // find all notifikasi tempo
    static async findAllNotifikasiTempo(_req, res, next) {
        try {
            // get query
            const query = res.locals.validatedQuery;
            // call service
            const service = await notifikasiTempo_service_1.NotifikasiTempoServices.findAll(query);
            // return
            return response_type_1.ResponseResult.success(service, res, 200, "success find all notifikasi tempo");
        }
        catch (error) {
            next(error);
        }
    }
    static async findAllNotifikasiPengajuanBarang(req, res, next) {
        try {
            // query
            const { limit, page, search, sort } = res.locals.validatedQuery;
            // get role
            const role = req.data?.role;
            // call service
            const service = await notifikasiPengajuanBarang_service_1.NotifikasiPengajuanBarangServices.findAll({
                query: { limit, page, search, sort },
                role: role,
            });
            // return
            return response_type_1.ResponseResult.success(service, res);
        }
        catch (error) {
            next(error);
        }
    }
    //  find all riwayat pengajuan return
    static async findAllNotifikasiReturn(req, res, next) {
        try {
            // query
            const { limit, page, search, sort } = res.locals.validatedQuery;
            // get role
            const role = req.data?.role;
            // call service
            const service = await riwayatPengajuanReturn_service_1.RiwayatPengajuanReturnServices.findAllForNotifikasi({
                query: { limit, page, search, sort },
                role: role,
            });
            // return
            return response_type_1.ResponseResult.success(service, res);
        }
        catch (error) {
            next(error);
        }
    }
}
exports.NotifikasiGlobalControllers = NotifikasiGlobalControllers;
