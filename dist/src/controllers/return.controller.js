"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ReturnControllers = void 0;
const response_type_1 = require("../types/response.type");
const transactionDetail_service_1 = require("../services/transactionDetail.service");
const return_service_1 = require("../services/return.service");
const constant_types_1 = require("../types/constant.types");
const barangMasuk_service_1 = require("../services/barangMasuk.service");
const barangKeluar_service_1 = require("../services/barangKeluar.service");
const riwayatPengajuanReturn_service_1 = require("../services/riwayatPengajuanReturn.service");
class ReturnControllers {
    static async create(req, res, next) {
        try {
            const request = req.body;
            // get pengguna id
            const id = req.data?.id;
            // check existing return
            const checkExistingTransactionDetails = await transactionDetail_service_1.TransactionDetailServices.checkForReturn({
                transactionDetailIds: request.details.map((item) => item.transactionDetailId),
                transactionId: request.transactionId,
            });
            if (!checkExistingTransactionDetails) {
                return response_type_1.ResponseResult.error(res, 400, "Transaksi detail tidak ditemukan.");
            }
            // check qty
            const findQty = await transactionDetail_service_1.TransactionDetailServices.getQuantityByIds({
                ids: request.details.map((item) => item.transactionDetailId),
            });
            // check total yang sudah di return
            const getQtyOldRefund = await return_service_1.ReturnServices.getQuantityReturnByTransactionDetailIds(findQty.map((item) => item.transactionDetailId));
            const refunds = [
                ...getQtyOldRefund,
                ...request.details.map((item) => ({
                    transactionDetailId: item.transactionDetailId,
                    quantityReturn: item.quantityGood + item.quantityDamaged,
                })),
            ];
            const refundMap = new Map();
            for (const item of refunds) {
                refundMap.set(item.transactionDetailId, (refundMap.get(item.transactionDetailId) ?? 0) + item.quantityReturn);
            }
            // check
            for (const item of findQty) {
                const totalRefund = refundMap.get(item.transactionDetailId) ?? 0;
                if (totalRefund > item.quantity) {
                    return response_type_1.ResponseResult.error(res, 400, `ID ${item.transactionDetailId}: refund ${totalRefund} melebihi qty ${item.quantity}`, ["overload_qty"]);
                }
            }
            // request grouped
            const detailsGrouped = new Map();
            for (const item of request.details) {
                const transactionDetailId = detailsGrouped.get(item.transactionDetailId);
                if (transactionDetailId)
                    continue;
                for (const dataHargaJual of checkExistingTransactionDetails) {
                    if (dataHargaJual.transactionDetailId === item.transactionDetailId) {
                        detailsGrouped.set(item.transactionDetailId, {
                            transactionDetailId: item.transactionDetailId,
                            hargaJual: dataHargaJual.hargaJual,
                            quantityGood: item.quantityGood,
                            quantityDamaged: item.quantityDamaged,
                        });
                    }
                }
            }
            // final details
            const finalDetails = Array.from(detailsGrouped.values());
            // service
            const service = await return_service_1.ReturnServices.create({
                customTotalRefund: request.customTotalRefund,
                transactionId: request.transactionId,
                keterangan: request.keterangan,
                details: finalDetails,
            }, id);
            // push notifikasi riwayat pengajuan return
            await riwayatPengajuanReturn_service_1.RiwayatPengajuanReturnServices.create({
                authorId: service.createdById,
                keterangan: "Mengajukan return, harap lakukan verifikasi",
                returnTransactionId: service.id,
                status: service.status,
            });
            return response_type_1.ResponseResult.success(service, res, 201, "success create return");
        }
        catch (error) {
            next(error);
        }
    }
    // pengajuan
    static async pengajuan(req, res, next) {
        try {
            // get body
            const { id, keterangan } = req.body;
            //   get kasir id
            const authorId = req?.data?.id;
            //  find data
            const findData = await return_service_1.ReturnServices.findByKodeReferensiOrIdAndStatus({
                id,
                status: constant_types_1.RETURN_STATUS.DRAFT,
            });
            // check
            if (!findData)
                return response_type_1.ResponseResult.error(res, 400, "Data tidak ditemukan", [
                    "not_found",
                ]);
            // service
            const service = await return_service_1.ReturnServices.updateStatus({
                id,
                status: constant_types_1.RETURN_STATUS.PENDING,
            });
            // check service
            if (!service) {
                return response_type_1.ResponseResult.error(res, 400, "Gagal mengajukan barang");
            }
            //   generate keterangan
            const finalKeterangan = keterangan ?? `mengajukan return, harap lakukan verifikasi`;
            // push notifikasi riwayat pengajuan return
            await riwayatPengajuanReturn_service_1.RiwayatPengajuanReturnServices.create({
                authorId: authorId,
                keterangan: finalKeterangan,
                returnTransactionId: service.id,
                status: service.status,
            });
            return response_type_1.ResponseResult.success(service, res, 200, "Success mengajukan return ");
        }
        catch (error) {
            next(error);
        }
    }
    // verifikasi
    static async verifikasi(req, res, next) {
        try {
            // get body
            const { status, kodeReferensi, keterangan } = req.body;
            //   get author
            const authorId = req?.data?.id;
            // find data return transaction
            const findReturnTransaction = await return_service_1.ReturnServices.findByKodeReferensiOrIdAndStatus({
                kodeReferensi,
            });
            if (!findReturnTransaction) {
                return response_type_1.ResponseResult.error(res, 400, "Data return tidak ditemukan.", [
                    "not_found",
                ]);
            }
            // find barang masuk by kode referensi
            const barangMasukId = await barangMasuk_service_1.BarangMasukServices.findByKodeReferensiForVerifikasiReturn(kodeReferensi);
            // find barang keluar by kode referensi
            const barangKeluarId = await barangKeluar_service_1.BarangKeluarServices.findByKodeReferensiForVerifikasiReturn(kodeReferensi);
            if (!barangMasukId && !barangKeluarId) {
                return response_type_1.ResponseResult.error(res, 400, "Barang masuk dan barang keluar tidak ditemukan.");
            }
            // verifikasi
            const service = await return_service_1.ReturnServices.verifikasi({
                verifiedById: authorId,
                returnTransactionId: findReturnTransaction.id,
                barangMasukId,
                barangKeluarId,
                status,
            });
            //   generate keterangan
            const finalKeterangan = keterangan ??
                (service.status === constant_types_1.RETURN_STATUS.APPROVED
                    ? "menyetujui return"
                    : "menolak return");
            // push riwayat pengajuan
            await riwayatPengajuanReturn_service_1.RiwayatPengajuanReturnServices.create({
                authorId: authorId,
                returnTransactionId: service.id,
                status: service.status,
                keterangan: finalKeterangan,
            });
            //   create riwayat
            // const service = await PengajuanBarangServices.createRiwayat({
            //   barangKeluarId,
            //   barangMasukId,
            //   authorId: authorId!,
            //   keterangan: finalKeterangan,
            //   status,
            // });
            // // push notifkasi
            // if (barangMasukId) {
            //   await NotifikasiPengajuanBarangServices.upsertBarangMasuk({
            //     authorId,
            //     keterangan: finalKeterangan,
            //     status,
            //     barangMasukId,
            //   });
            // }
            // if (barangKeluarId) {
            //   await NotifikasiPengajuanBarangServices.upsertBarangKeluar({
            //     authorId,
            //     keterangan: finalKeterangan,
            //     status,
            //     barangKeluarId,
            //   });
            // }
            //   return
            return response_type_1.ResponseResult.success(service, res, 200, "success verifikasi");
        }
        catch (error) {
            next(error);
        }
    }
    // cancel verifikasi
    static async cancelVerifikasi(req, res, next) {
        try {
            // get body
            const { kodeReferensi } = req.body;
            // find data return transaction
            const findReturnTransaction = await return_service_1.ReturnServices.findByKodeReferensiOrIdAndStatus({
                kodeReferensi,
                status: constant_types_1.RETURN_STATUS.APPROVED,
            });
            if (!findReturnTransaction) {
                return response_type_1.ResponseResult.error(res, 400, "Kode referensi tidak ditemukan.");
            }
            // check expired
            const isExpired = Date.now() - new Date(findReturnTransaction.verifiedAt).getTime() >
                30 * 60 * 1000; // 1 menit
            if (isExpired) {
                return response_type_1.ResponseResult.error(res, 400, "Waktu verifikasi telah habis.");
            }
            // find barang masuk by kode referensi
            const barangMasukId = await barangMasuk_service_1.BarangMasukServices.findByKodeReferensiForVerifikasiReturn(kodeReferensi);
            // find barang keluar by kode referensi
            const barangKeluarId = await barangKeluar_service_1.BarangKeluarServices.findByKodeReferensiForVerifikasiReturn(kodeReferensi);
            if (!barangMasukId && !barangKeluarId) {
                return response_type_1.ResponseResult.error(res, 400, "Kode referensi tidak ditemukan.");
            }
            // verifikasi
            const service = await return_service_1.ReturnServices.cancelVerifikasi({
                returnTransactionId: findReturnTransaction.id,
                barangMasukId,
                barangKeluarId,
            });
            // delete last riwayat
            await riwayatPengajuanReturn_service_1.RiwayatPengajuanReturnServices.deleteLastRiwayat({
                returnTransactionId: service.id,
            });
            //   create riwayat
            // const service = await PengajuanBarangServices.createRiwayat({
            //   barangKeluarId,
            //   barangMasukId,
            //   authorId: authorId!,
            //   keterangan: finalKeterangan,
            //   status,
            // });
            // // push notifkasi
            // if (barangMasukId) {
            //   await NotifikasiPengajuanBarangServices.upsertBarangMasuk({
            //     authorId,
            //     keterangan: finalKeterangan,
            //     status,
            //     barangMasukId,
            //   });
            // }
            // if (barangKeluarId) {
            //   await NotifikasiPengajuanBarangServices.upsertBarangKeluar({
            //     authorId,
            //     keterangan: finalKeterangan,
            //     status,
            //     barangKeluarId,
            //   });
            // }
            //   return
            return response_type_1.ResponseResult.success(service, res, 200, "success cancel verifikasi");
        }
        catch (error) {
            next(error);
        }
    }
    // find all
    static async findAll(req, res, next) {
        try {
            // get params
            const { id: transactionId } = res.locals.validatedParams;
            // get role
            const role = req?.data?.role;
            // get query
            const { limit, page, search, sort, status } = res.locals.validatedQuery;
            // find all
            const service = await return_service_1.ReturnServices.findAll({
                role: role,
                transactionId,
                query: {
                    limit,
                    page,
                    search,
                    sort,
                    status: status?.toUpperCase(),
                },
            });
            // return
            return response_type_1.ResponseResult.success(service, res, 200, "success find all");
        }
        catch (error) {
            next(error);
        }
    }
    // find by id
    static async findById(_req, res, next) {
        try {
            // get id
            const { id } = res.locals.validatedParams;
            // call service
            const service = await return_service_1.ReturnServices.findById({
                returnTransactionid: id,
            });
            // check service
            if (!service) {
                return response_type_1.ResponseResult.error(res, 400, "Data tidak valid");
            }
            // response
            return response_type_1.ResponseResult.success(service, res);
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
            // get service
            await return_service_1.ReturnServices.delete({ id });
            return response_type_1.ResponseResult.successNoContent(res);
        }
        catch (error) {
            next(error);
        }
    }
    // findAllByReturnTransactionId
    static async findAllByReturnTransactionId(_req, res, next) {
        try {
            // get id
            const { id } = res.locals.validatedParams;
            // get service
            const service = await return_service_1.ReturnServices.findAllByReturnTransactionId({
                returnTransactionId: id,
            });
            return response_type_1.ResponseResult.success(service, res);
        }
        catch (error) {
            next(error);
        }
    }
    // update
    static async update(req, res, next) {
        try {
            const request = req.body;
            // get pengguna id
            const id = req.data?.id;
            // get return transaction id
            const { id: returnTransactionId } = res.locals.validatedParams;
            // check existing return
            const checkExistingTransactionDetails = await transactionDetail_service_1.TransactionDetailServices.checkForReturn({
                transactionDetailIds: request.details.map((item) => item.transactionDetailId),
                transactionId: request.transactionId,
            });
            if (!checkExistingTransactionDetails) {
                return response_type_1.ResponseResult.error(res, 400, "Transaksi detail tidak ditemukan.");
            }
            // check qty
            const findQty = await transactionDetail_service_1.TransactionDetailServices.getQuantityByIds({
                ids: request.details.map((item) => item.transactionDetailId),
            });
            // check total yang sudah di return
            const getQtyOldRefund = await return_service_1.ReturnServices.getQuantityReturnByTransactionDetailIds(findQty.map((item) => item.transactionDetailId));
            const refunds = [
                ...getQtyOldRefund,
                ...request.details.map((item) => ({
                    transactionDetailId: item.transactionDetailId,
                    quantityReturn: item.quantityGood + item.quantityDamaged,
                })),
            ];
            const refundMap = new Map();
            for (const item of refunds) {
                refundMap.set(item.transactionDetailId, (refundMap.get(item.transactionDetailId) ?? 0) + item.quantityReturn);
            }
            // check
            for (const item of findQty) {
                const totalRefund = refundMap.get(item.transactionDetailId) ?? 0;
                if (totalRefund > item.quantity) {
                    return response_type_1.ResponseResult.error(res, 400, `ID ${item.transactionDetailId}: refund ${totalRefund} melebihi qty ${item.quantity}`, ["overload_qty"]);
                }
            }
            // request grouped
            const detailsGrouped = new Map();
            for (const item of request.details) {
                const transactionDetailId = detailsGrouped.get(item.transactionDetailId);
                if (transactionDetailId)
                    continue;
                for (const dataHargaJual of checkExistingTransactionDetails) {
                    if (dataHargaJual.transactionDetailId === item.transactionDetailId) {
                        detailsGrouped.set(item.transactionDetailId, {
                            transactionDetailId: item.transactionDetailId,
                            hargaJual: dataHargaJual.hargaJual,
                            quantityGood: item.quantityGood,
                            quantityDamaged: item.quantityDamaged,
                        });
                    }
                }
            }
            // final details
            const finalDetails = Array.from(detailsGrouped.values());
            // service
            const service = await return_service_1.ReturnServices.update({
                request: {
                    customTotalRefund: request.customTotalRefund,
                    transactionId: request.transactionId,
                    keterangan: request.keterangan,
                    details: finalDetails,
                },
                returnTransactionId,
            });
            // push notifikasi riwayat pengajuan return
            await riwayatPengajuanReturn_service_1.RiwayatPengajuanReturnServices.create({
                authorId: id,
                keterangan: "Mengajukan kembali return, harap lakukan verifikasi",
                returnTransactionId: service.id,
                status: service.status,
            });
            return response_type_1.ResponseResult.success(service, res, 201, "success update return");
        }
        catch (error) {
            next(error);
        }
    }
}
exports.ReturnControllers = ReturnControllers;
