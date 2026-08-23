"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PengajuanBarangControllers = void 0;
const response_type_1 = require("../types/response.type");
const barangMasuk_service_1 = require("../services/barangMasuk.service");
const barangKeluar_service_1 = require("../services/barangKeluar.service");
const pengajuanBarang_service_1 = require("../services/pengajuanBarang.service");
const constant_types_1 = require("../types/constant.types");
const barangMasuk_controller_1 = require("./barangMasuk.controller");
const barangKeluar_controller_1 = require("./barangKeluar.controller");
const notifikasiProduk_service_1 = require("../services/notifikasiProduk.service");
const notifikasiPengajuanBarang_service_1 = require("../services/notifikasiPengajuanBarang.service");
class PengajuanBarangControllers {
    // pengajuan
    static async pengajuan(req, res, next) {
        try {
            // get body
            const { barangKeluarId, barangMasukId, keterangan: keterangan, } = req.body;
            //   get kasir id
            const authorId = req?.data?.id;
            let statusPengajuan = null;
            //   check barang masuk
            if (barangMasukId) {
                const findBarangMasuk = await barangMasuk_service_1.BarangMasukServices.findDetail(barangMasukId);
                // chekc
                if (!findBarangMasuk)
                    return response_type_1.ResponseResult.error(res, 400, "barang masuk tidak ditemukan");
                // check barang masuk details
                if (!findBarangMasuk.detailBarangMasuks.length)
                    return response_type_1.ResponseResult.error(res, 400, "Mohon untuk melengkapi data barang sebelum mengajukan", ["empty_barang_masuk"]);
                // update status
                const resultUpdate = await barangMasuk_service_1.BarangMasukServices.updateStatus({
                    id: findBarangMasuk.id,
                    status: constant_types_1.STATUS_INVENTORI_TYPE.PENDING,
                });
                statusPengajuan = resultUpdate?.status ?? null;
            }
            //   check barang keluar
            if (barangKeluarId) {
                const findBarangKeluar = await barangKeluar_service_1.BarangKeluarServices.findDetail(barangKeluarId);
                // chekc
                if (!findBarangKeluar)
                    return response_type_1.ResponseResult.error(res, 400, "barang keluar tidak ditemukan");
                if (!findBarangKeluar.detailBarangKeluars.length)
                    return response_type_1.ResponseResult.error(res, 400, "Mohon untuk melengkapi data barang sebelum mengajukan", ["empty_barang_keluar"]);
                // check stok barang
                if (findBarangKeluar.detailBarangKeluars.some((item) => item.jumlahStok > item.produk.stok)) {
                    return response_type_1.ResponseResult.error(res, 400, "Stok barang tidak mencukupi", [
                        "stok_not_enough",
                    ]);
                }
                // update status
                const resultUpdate = await barangKeluar_service_1.BarangKeluarServices.updateStatus({
                    id: findBarangKeluar.id,
                    status: constant_types_1.STATUS_INVENTORI_TYPE.PENDING,
                });
                statusPengajuan = resultUpdate?.status ?? null;
            }
            //   generate keterangan
            const finalKeterangan = barangMasukId
                ? `mengajukan barang masuk, harap lakukan verifikasi`
                : barangKeluarId
                    ? `mengajukan barang keluar, harap lakukan verifikasi`
                    : "";
            if (statusPengajuan === null)
                return response_type_1.ResponseResult.error(res, 400, "Status tidak ditemukan");
            // service
            const service = await pengajuanBarang_service_1.PengajuanBarangServices.createRiwayat({
                barangKeluarId,
                barangMasukId,
                authorId: authorId,
                keterangan: keterangan ?? finalKeterangan,
                status: statusPengajuan,
            });
            // check service
            if (!service) {
                return response_type_1.ResponseResult.error(res, 400, "Gagal mengajukan barang");
            }
            // push notifkasi
            if (service.status !== constant_types_1.STATUS_INVENTORI_TYPE.DRAFT) {
                if (barangKeluarId) {
                    await notifikasiPengajuanBarang_service_1.NotifikasiPengajuanBarangServices.upsertBarangKeluar({
                        authorId: service.author.id,
                        keterangan: service.keterangan,
                        status: service.status,
                        barangKeluarId: service.barangKeluarId ?? undefined,
                    });
                }
                else {
                    await notifikasiPengajuanBarang_service_1.NotifikasiPengajuanBarangServices.upsertBarangMasuk({
                        authorId: service.author.id,
                        keterangan: service.keterangan,
                        status: service.status,
                        barangMasukId: service.barangMasukId ?? undefined,
                    });
                }
            }
            return response_type_1.ResponseResult.success(service, res, 200, "Success mengajukan barang masuk");
        }
        catch (error) {
            next(error);
        }
    }
    //   verifikasi
    static async verifikasi(req, res, next) {
        try {
            // get body
            const { status, barangKeluarId, barangMasukId, keterangan } = req.body;
            //   get author
            const { id: authorId, nama } = req?.data;
            if (barangMasukId) {
                // check status
                if (status === constant_types_1.STATUS_INVENTORI_TYPE.REJECTED) {
                    const findBarangMasuk = await barangMasuk_service_1.BarangMasukServices.findDetail(barangMasukId);
                    // chekc
                    if (!findBarangMasuk)
                        return response_type_1.ResponseResult.error(res, 400, "barang masuk tidak ditemukan");
                    await barangMasuk_service_1.BarangMasukServices.updateStatus({
                        id: findBarangMasuk.id,
                        status,
                    });
                }
                else if (status === constant_types_1.STATUS_INVENTORI_TYPE.POSTED) {
                    const postedBarangMasuk = await barangMasuk_controller_1.BarangMasukControllers.utilsPosted(barangMasukId);
                    // check
                    if (postedBarangMasuk.data === null) {
                        return response_type_1.ResponseResult.error(res, 400, postedBarangMasuk.message, postedBarangMasuk.customField);
                    }
                }
            }
            if (barangKeluarId) {
                // check status
                if (status === constant_types_1.STATUS_INVENTORI_TYPE.REJECTED) {
                    const findBarangKeluar = await barangKeluar_service_1.BarangKeluarServices.findDetail(barangKeluarId);
                    // chekc
                    if (!findBarangKeluar)
                        return response_type_1.ResponseResult.error(res, 400, "barang Keluar tidak ditemukan");
                    await barangKeluar_service_1.BarangKeluarServices.updateStatus({
                        id: findBarangKeluar.id,
                        status,
                    });
                }
                else if (status === constant_types_1.STATUS_INVENTORI_TYPE.POSTED) {
                    const postedBarangKeluar = await barangKeluar_controller_1.BarangKeluarControllers.utilsPosted(barangKeluarId);
                    // check
                    if (postedBarangKeluar.data === null) {
                        return response_type_1.ResponseResult.error(res, 400, postedBarangKeluar.message, postedBarangKeluar.customField);
                    }
                }
            }
            //   generate keterangan
            const finalKeterangan = barangMasukId
                ? status === constant_types_1.STATUS_INVENTORI_TYPE.REJECTED
                    ? (keterangan ?? "")
                    : `${nama} menyetujui pengajuan barang masuk`
                : barangKeluarId
                    ? status === constant_types_1.STATUS_INVENTORI_TYPE.REJECTED
                        ? (keterangan ?? "")
                        : `${nama} menyetujui pengajuan barang keluar`
                    : "";
            //   create riwayat
            const service = await pengajuanBarang_service_1.PengajuanBarangServices.createRiwayat({
                barangKeluarId,
                barangMasukId,
                authorId: authorId,
                keterangan: finalKeterangan,
                status,
            });
            // push notifkasi
            if (barangMasukId) {
                await notifikasiPengajuanBarang_service_1.NotifikasiPengajuanBarangServices.upsertBarangMasuk({
                    authorId,
                    keterangan: finalKeterangan,
                    status,
                    barangMasukId,
                });
            }
            if (barangKeluarId) {
                await notifikasiPengajuanBarang_service_1.NotifikasiPengajuanBarangServices.upsertBarangKeluar({
                    authorId,
                    keterangan: finalKeterangan,
                    status,
                    barangKeluarId,
                });
            }
            //   return
            return response_type_1.ResponseResult.success(service, res);
        }
        catch (error) {
            next(error);
        }
    }
    // cancel posted
    static async cancelVerifikasi(req, res, next) {
        try {
            // get body
            const { barangKeluarId, barangMasukId } = req.body;
            let dataCancelPosted = null;
            if (barangMasukId) {
                const serviceBarangMasuk = await barangMasuk_controller_1.BarangMasukControllers.utilsCancelPosted(barangMasukId, constant_types_1.STATUS_INVENTORI_TYPE.PENDING);
                if (!serviceBarangMasuk.data) {
                    return response_type_1.ResponseResult.error(res, 400, serviceBarangMasuk.message, serviceBarangMasuk.customField);
                }
                // data cancel posted
                dataCancelPosted = serviceBarangMasuk.data.detailBarangMasuks.map((item) => ({
                    produkId: item.produk.id,
                    stokCurrent: item.produk.stok,
                    stokMinimum: item.stokMinimum,
                }));
            }
            if (barangKeluarId) {
                const serviceBarangKeluar = await barangKeluar_controller_1.BarangKeluarControllers.utilsCancelPosted(barangKeluarId, constant_types_1.STATUS_INVENTORI_TYPE.PENDING);
                if (!serviceBarangKeluar.data) {
                    return response_type_1.ResponseResult.error(res, 400, serviceBarangKeluar.message);
                }
                // data cancel posted
                dataCancelPosted = serviceBarangKeluar.data.detailBarangKeluars.map((item) => ({
                    produkId: item.produk.id,
                    stokCurrent: item.produk.stok,
                    stokMinimum: item.stokMinimum,
                }));
            }
            if (!dataCancelPosted) {
                return response_type_1.ResponseResult.error(res, 400, "data tidak ditemukan");
            }
            //   push notifikasi
            await notifikasiProduk_service_1.NotifikasiProdukServices.pushNotifikasiRaw(dataCancelPosted.map((item) => ({
                produkId: item.produkId,
                stokCurrent: item.stokCurrent,
                stokMinimum: item.stokMinimum,
            })));
            //   delete last riwayat
            const deleteLastDataPosted = await pengajuanBarang_service_1.PengajuanBarangServices.deleteLastDataPosted({
                barangKeluarId,
                barangMasukId,
            });
            if (!deleteLastDataPosted) {
                return response_type_1.ResponseResult.error(res, 400, "data tidak ditemukan");
            }
            // push notifkasi
            if (barangMasukId) {
                await notifikasiPengajuanBarang_service_1.NotifikasiPengajuanBarangServices.upsertBarangMasuk({
                    authorId: deleteLastDataPosted.author.id,
                    keterangan: deleteLastDataPosted.keterangan,
                    status: deleteLastDataPosted.status,
                    barangMasukId,
                });
            }
            if (barangKeluarId) {
                await notifikasiPengajuanBarang_service_1.NotifikasiPengajuanBarangServices.upsertBarangKeluar({
                    authorId: deleteLastDataPosted.author.id,
                    keterangan: deleteLastDataPosted.keterangan,
                    status: deleteLastDataPosted.status,
                    barangKeluarId,
                });
            }
            //   return
            return response_type_1.ResponseResult.successNoContent(res);
        }
        catch (error) {
            next(error);
        }
    }
    // find all riwayat by id
    static async findAll(_req, res, next) {
        try {
            // get query
            const { barangKeluarId, barangMasukId, limit, page, search, sort } = res.locals.validatedQuery;
            // call service
            const service = await pengajuanBarang_service_1.PengajuanBarangServices.findAll({
                query: { limit, page, search, sort },
                barangKeluarId,
                barangMasukId,
            });
            // return
            return response_type_1.ResponseResult.success(service, res, 200, "success");
        }
        catch (error) {
            next(error);
        }
    }
}
exports.PengajuanBarangControllers = PengajuanBarangControllers;
