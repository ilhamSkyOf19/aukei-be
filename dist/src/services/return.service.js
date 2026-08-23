"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ReturnServices = void 0;
const dayjs_1 = __importDefault(require("dayjs"));
const prisma_1 = __importDefault(require("../libs/prisma"));
const response_type_1 = require("../types/response.type");
const transaction_service_1 = require("./transaction.service");
const constant_types_1 = require("../types/constant.types");
const barangMasuk_service_1 = require("./barangMasuk.service");
const barangMasukDetail_service_1 = require("./barangMasukDetail.service");
const barangKeluarDetail_service_1 = require("./barangKeluarDetail.service");
const barangKeluar_service_1 = require("./barangKeluar.service");
const barangMasuk_controller_1 = require("../controllers/barangMasuk.controller");
const barangKeluar_controller_1 = require("../controllers/barangKeluar.controller");
const notifikasiProduk_service_1 = require("./notifikasiProduk.service");
const utils_1 = require("../utils/utils");
class ReturnServices {
    static async findLastTodayReturn() {
        // call db
        const today = (0, dayjs_1.default)().format("YYYYMMDD");
        const result = await prisma_1.default.returnTransaction.findFirst({
            where: {
                kodeReferensi: {
                    startsWith: `${constant_types_1.KODE_REFERENSI_PREFIX.BRAND}-${constant_types_1.KODE_REFERENSI_PREFIX.RETURN}-${today}`,
                },
            },
            orderBy: {
                createdAt: "desc",
            },
            select: {
                kodeReferensi: true,
            },
        });
        if (!result)
            return {
                lastNumber: 0,
            };
        const lastKodeReferensi = result.kodeReferensi;
        const getLasNumber = lastKodeReferensi?.split("-").pop();
        return {
            lastNumber: Number(getLasNumber),
        };
    }
    static async createHeader(params) {
        const { tx, transactionId, createdById, kodeReferensi, keterangan, totalRefund, } = params;
        const result = await tx.returnTransaction.create({
            data: {
                kodeReferensi,
                transactionId,
                createdById,
                tanggalReturn: new Date(), // hapus jika sudah tidak digunakan
                keterangan,
                totalRefundAll: totalRefund,
                status: constant_types_1.RETURN_STATUS.PENDING,
            },
            select: {
                id: true,
                kodeReferensi: true,
                status: true,
                createdAt: true,
                verifiedById: true,
                createdById: true,
                transactionId: true,
                totalRefundAll: true,
            },
        });
        return {
            id: result.id,
            kodeReferensi: result.kodeReferensi,
            transactionId: result.transactionId,
            totalRefundAll: Number(result.totalRefundAll),
        };
    }
    // update details
    static async createDetails(params) {
        const { tx, returnTransactionId, details } = params;
        await tx.returnDetail.createMany({
            data: details.map((item) => ({
                returnTransactionId,
                transactionDetailId: item.transactionDetailId,
                quantityGood: item.quantityGood,
                quantityDamaged: item.quantityDamaged,
                quantityReturn: item.quantityGood + item.quantityDamaged,
                totalRefund: (item.quantityGood + item.quantityDamaged) * item.hargaJual,
            })),
        });
        const returnDetails = await tx.returnDetail.findMany({
            where: {
                returnTransactionId,
            },
            select: {
                id: true,
                transactionDetailId: true,
                quantityReturn: true,
                quantityGood: true,
                quantityDamaged: true,
                transactionDetail: {
                    select: {
                        id: true,
                        quantity: true,
                        hargaJual: true,
                        produkId: true,
                        transactionDetailFifos: {
                            select: {
                                id: true,
                                quantity: true,
                                hargaBeli: true,
                                subtotalHpp: true,
                                detailBarangMasukId: true,
                            },
                        },
                    },
                },
            },
        });
        return returnDetails.map((item) => ({
            id: item.id,
            quantityDamaged: item.quantityDamaged,
            quantityGood: item.quantityGood,
            quantityReturn: item.quantityReturn,
            transactionDetailId: item.transactionDetailId,
            transactionDetail: {
                id: item.transactionDetail.id,
                fifos: item.transactionDetail.transactionDetailFifos.map((fifo) => ({
                    id: fifo.id,
                    quantity: fifo.quantity,
                    hargaBeli: Number(fifo.hargaBeli),
                    subTotalHpp: Number(fifo.subtotalHpp),
                    detailBarangMasukId: fifo.detailBarangMasukId,
                })),
                hargaJual: Number(item.transactionDetail.hargaJual),
                quantity: Number(item.transactionDetail.quantity),
                produkId: item.transactionDetail.produkId,
            },
        }));
    }
    static async processReturnDetail(params) {
        const { tx, detail, barangMasukId, barangKeluarId } = params;
        const fifos = [...detail.transactionDetail.fifos]
            .map((fifo) => ({
            detailBarangMasukId: fifo.detailBarangMasukId,
            hargaBeli: fifo.hargaBeli,
            quantity: fifo.quantity,
        }))
            .sort((a, b) => b.hargaBeli - a.hargaBeli);
        let remainingGood = detail.quantityGood;
        let remainingDamaged = detail.quantityDamaged;
        for (const fifo of fifos) {
            if (remainingGood <= 0 && remainingDamaged <= 0) {
                break;
            }
            if (fifo.quantity <= 0) {
                continue;
            }
            /**
             * =====================
             * BARANG MASUK
             * =====================
             */
            if (barangMasukId && remainingGood > 0) {
                const qty = Math.min(remainingGood, fifo.quantity);
                await barangMasukDetail_service_1.BarangMasukDetailServices.addBarangMasuk({
                    req: [
                        {
                            barangMasukId,
                            produkId: detail.transactionDetail.produkId,
                            hargaBeli: fifo.hargaBeli,
                            isiPerBox: 0,
                            jumlahBox: 0,
                            jumlahStok: qty,
                        },
                    ],
                    tx,
                });
                const totalNilai = fifo.hargaBeli * qty;
                // update total nilai barang masuk
                await barangMasuk_service_1.BarangMasukServices.incrementTotalNilai({
                    tx,
                    id: barangMasukId,
                    totalNilai,
                });
                fifo.quantity -= qty;
                remainingGood -= qty;
            }
            /**
             * =====================
             * BARANG KELUAR
             * =====================
             */
            if (barangKeluarId && remainingDamaged > 0 && fifo.quantity > 0) {
                const qty = Math.min(remainingDamaged, fifo.quantity);
                await barangKeluarDetail_service_1.BarangKeluarDetailServices.addBarangKeluar({
                    req: {
                        barangKeluarId,
                        produkId: detail.transactionDetail.produkId,
                        jumlahStok: qty,
                        hargaModalSatuan: fifo.hargaBeli,
                    },
                    tx,
                });
                const totalNilai = fifo.hargaBeli * qty;
                // update total nilai barang keluar
                await barangKeluar_service_1.BarangKeluarServices.incrementTotalNilai({
                    tx,
                    id: barangKeluarId,
                    totalNilai,
                });
                fifo.quantity -= qty;
                remainingDamaged -= qty;
            }
        }
        if (remainingGood > 0 || remainingDamaged > 0) {
            throw new response_type_1.AppError("Alokasi FIFO return tidak mencukupi.", 400, [
                "fifo_not_enough",
            ]);
        }
    }
    static async prepareInventory(params) {
        const { tx, returnTransaction } = params;
        const hasGood = returnTransaction.details.some((detail) => detail.quantityGood > 0);
        const hasBad = returnTransaction.details.some((detail) => detail.quantityDamaged > 0);
        const barangMasuk = hasGood
            ? await barangMasuk_service_1.BarangMasukServices.create({
                customKodeReferensi: returnTransaction.kodeReferensi,
                tanggalMasuk: new Date(),
                keterangan: `Return Transaksi ${returnTransaction.kodeReferensi}`,
                status: constant_types_1.STATUS_INVENTORI_TYPE.PENDING,
            }, tx)
            : null;
        const barangKeluar = hasBad
            ? await barangKeluar_service_1.BarangKeluarServices.create({
                customKodeReferensi: returnTransaction.kodeReferensi,
                tanggalKeluar: new Date(),
                keterangan: `Return Transaksi ${returnTransaction.kodeReferensi}`,
                jenisKeluarId: 1,
                status: constant_types_1.STATUS_INVENTORI_TYPE.PENDING,
            }, tx)
            : null;
        for (const detail of returnTransaction.details) {
            await this.processReturnDetail({
                tx,
                detail,
                barangMasukId: barangMasuk?.id,
                barangKeluarId: barangKeluar?.id,
            });
        }
    }
    // create
    static async create(request, createdById) {
        return prisma_1.default.$transaction(async (tx) => {
            // 1. Cari transaksi
            const transaction = await transaction_service_1.TransactionServices.findTransactionForReturn({
                id: request.transactionId,
            });
            // 2. Validasi transaksi
            if (!transaction) {
                throw new response_type_1.AppError("Transaksi tidak ditemukan.", 404, ["not_found"]);
            }
            // TODO:
            // Validasi status transaksi harus COMPLETED
            // Validasi quantity return
            // Validasi sisa quantity yang dapat direturn
            // 3. Generate nomor return
            const lastReturn = await ReturnServices.findLastTodayReturn();
            const lastNumber = lastReturn
                ? String(lastReturn.lastNumber + 1).padStart(4, "0")
                : "0001";
            const today = (0, dayjs_1.default)().format("YYYYMMDD");
            // generate kode referensi
            const kodeReferensiFinal = `${constant_types_1.KODE_REFERENSI_PREFIX.BRAND}-${constant_types_1.KODE_REFERENSI_PREFIX.RETURN}-${today}-${lastNumber}`;
            // 4. Simpan header
            const returnTransaction = await this.createHeader({
                tx,
                transactionId: request.transactionId,
                createdById,
                kodeReferensi: kodeReferensiFinal,
                keterangan: request.keterangan ?? "Pengajuan Return",
                totalRefund: request.customTotalRefund ??
                    request.details.reduce((acc, detail) => acc +
                        (detail.quantityDamaged + detail.quantityGood) * detail.hargaJual, 0),
            });
            const returnDetails = await this.createDetails({
                tx,
                returnTransactionId: returnTransaction.id,
                details: request.details,
            });
            await this.prepareInventory({
                tx,
                returnTransaction: {
                    details: returnDetails,
                    kodeReferensi: returnTransaction.kodeReferensi,
                },
            });
            // find by id
            const findReturnTransaction = await tx.returnTransaction.findUnique({
                where: {
                    id: returnTransaction.id,
                },
                select: {
                    id: true,
                    kodeReferensi: true,
                    status: true,
                    createdAt: true,
                    verifiedById: true,
                    createdById: true,
                    transactionId: true,
                    totalRefundAll: true,
                    details: {
                        select: {
                            id: true,
                            quantityGood: true,
                            quantityDamaged: true,
                            quantityReturn: true,
                            totalRefund: true,
                            transactionDetail: {
                                select: {
                                    id: true,
                                    quantity: true,
                                    hargaJual: true,
                                    subtotal: true,
                                    produk: {
                                        select: {
                                            id: true,
                                            kode: true,
                                            nama: true,
                                            hargaBeliTerakhir: true,
                                        },
                                    },
                                },
                            },
                        },
                    },
                },
            });
            if (!findReturnTransaction)
                throw new response_type_1.AppError("return transaction tidak ditemukan", 400, [
                    "not_found",
                ]);
            const finalResponseReturnTransaction = {
                ...findReturnTransaction,
                status: findReturnTransaction.status,
                totalRefundAll: Number(findReturnTransaction.totalRefundAll),
                details: findReturnTransaction.details.map((item) => ({
                    ...item,
                    totalRefund: Number(item.totalRefund),
                    transactionDetail: {
                        ...item.transactionDetail,
                        hargaJual: Number(item.transactionDetail.hargaJual),
                        subtotal: Number(item.transactionDetail.subtotal),
                        produk: {
                            id: item.transactionDetail.produk.id,
                            nama: item.transactionDetail.produk.nama,
                            kode: item.transactionDetail.produk.kode,
                            hargaBeli: Number(item.transactionDetail.produk.hargaBeliTerakhir),
                        },
                    },
                })),
            };
            // 6. Response
            return finalResponseReturnTransaction;
        });
    }
    // verifikasi
    static async verifikasi(params) {
        const { status, barangKeluarId, barangMasukId, returnTransactionId, verifiedById, } = params;
        const result = await prisma_1.default.$transaction(async (tx) => {
            if (barangMasukId) {
                // check status
                if (status === constant_types_1.STATUS_INVENTORI_TYPE.REJECTED) {
                    const findBarangMasuk = await barangMasuk_service_1.BarangMasukServices.findDetail(barangMasukId, tx);
                    // chekc
                    if (!findBarangMasuk)
                        throw new response_type_1.AppError("barang masuk tidak ditemukan", 400, [
                            "not_found",
                        ]);
                    await barangMasuk_service_1.BarangMasukServices.updateStatus({
                        id: findBarangMasuk.id,
                        status,
                        tx,
                    });
                }
                else if (status === constant_types_1.STATUS_INVENTORI_TYPE.POSTED) {
                    const postedBarangMasuk = await barangMasuk_controller_1.BarangMasukControllers.utilsPosted(barangMasukId, tx);
                    // check
                    if (postedBarangMasuk.data === null) {
                        throw new response_type_1.AppError(postedBarangMasuk.message, 400, postedBarangMasuk.customField);
                    }
                }
            }
            if (barangKeluarId) {
                // check status
                if (status === constant_types_1.STATUS_INVENTORI_TYPE.REJECTED) {
                    const findBarangKeluar = await barangKeluar_service_1.BarangKeluarServices.findDetail(barangKeluarId, tx);
                    // chekc
                    if (!findBarangKeluar)
                        throw new response_type_1.AppError("barang keluar tidak ditemukan", 400, [
                            "not_found",
                        ]);
                    await barangKeluar_service_1.BarangKeluarServices.updateStatus({
                        id: findBarangKeluar.id,
                        status,
                        tx,
                    });
                }
                else if (status === constant_types_1.STATUS_INVENTORI_TYPE.POSTED) {
                    const postedBarangKeluar = await barangKeluar_controller_1.BarangKeluarControllers.utilsPosted(barangKeluarId, tx);
                    // check
                    if (postedBarangKeluar.data === null) {
                        throw new response_type_1.AppError(postedBarangKeluar.message, 400, postedBarangKeluar.customField);
                    }
                }
            }
            // update data return
            const serviceUpdate = await ReturnServices.updateData({
                verifiedById,
                id: returnTransactionId,
                status: status === constant_types_1.STATUS_INVENTORI_TYPE.POSTED
                    ? constant_types_1.RETURN_STATUS.APPROVED
                    : constant_types_1.RETURN_STATUS.REJECTED,
                tx,
            });
            return serviceUpdate;
        }, {
            timeout: 1000,
        });
        return result;
    }
    // update status
    static async updateData(params) {
        // get params
        const { id, status, tx, verifiedById } = params;
        const result = await (tx ?? prisma_1.default).returnTransaction.update({
            where: {
                id,
            },
            data: {
                status,
                verifiedById,
                verifiedAt: new Date(),
            },
            select: {
                id: true,
                kodeReferensi: true,
                status: true,
                transactionId: true,
                createdBy: {
                    select: {
                        id: true,
                        nama: true,
                        role: true,
                    },
                },
                tanggalReturn: true,
                keterangan: true,
                verifiedBy: {
                    select: {
                        id: true,
                        nama: true,
                        role: true,
                    },
                },
                verifiedAt: true,
                createdAt: true,
                updatedAt: true,
                details: {
                    select: {
                        totalRefund: true,
                    },
                },
            },
        });
        if (!result)
            throw new response_type_1.AppError("Return transaction tidak ditemukan", 404, [
                "not_found",
            ]);
        return {
            id: result.id,
            kodeReferensi: result.kodeReferensi,
            status: result.status,
            transactionId: result.transactionId,
            createdAt: result.createdAt,
            createdBy: {
                ...result.createdBy,
                role: result.createdBy.role,
            },
            tanggalReturn: result.tanggalReturn,
            keterangan: result.keterangan,
            totalRefundAll: result.details.reduce((acc, curr) => acc + Number(curr.totalRefund), 0),
            verifiedBy: result.verifiedBy
                ? {
                    ...result.verifiedBy,
                    role: result.verifiedBy.role,
                }
                : null,
            verifiedAt: result.verifiedAt,
            updatedAt: result.updatedAt,
        };
    }
    // find by kode referensi
    static async findByKodeReferensiOrIdAndStatus(params) {
        const { kodeReferensi, id, status, tx } = params;
        const result = await (tx ?? prisma_1.default).returnTransaction.findFirst({
            where: {
                ...(kodeReferensi && { kodeReferensi }),
                ...(id && { id }),
                status: status ?? constant_types_1.RETURN_STATUS.PENDING,
            },
            select: {
                id: true,
                verifiedAt: true,
                updatedAt: true,
            },
        });
        if (!result)
            throw new response_type_1.AppError("Return transaction tidak ditemukan", 404, [
                "not_found",
            ]);
        return {
            id: result.id,
            verifiedAt: result.verifiedAt ?? result.updatedAt,
        };
    }
    // get total refund by kode transaction id
    static async getQuantityReturnByTransactionDetailIds(transactionDetailIds) {
        const result = await prisma_1.default.returnDetail.groupBy({
            by: ["transactionDetailId"],
            where: {
                transactionDetailId: {
                    in: transactionDetailIds,
                },
                returnTransaction: {
                    status: constant_types_1.RETURN_STATUS.APPROVED,
                },
            },
            _sum: {
                quantityReturn: true,
            },
        });
        return result.map((item) => ({
            transactionDetailId: item.transactionDetailId,
            quantityReturn: item._sum.quantityReturn ?? 0,
        }));
    }
    static async updateStatus(params) {
        // get params
        const { id, status } = params;
        const result = await prisma_1.default.$transaction(async (tx) => {
            const updateStatusReturnTransaction = await tx.returnTransaction.update({
                where: {
                    id,
                },
                data: {
                    status,
                },
                select: {
                    id: true,
                    kodeReferensi: true,
                    status: true,
                    updatedAt: true,
                    details: {
                        select: {
                            quantityGood: true,
                            quantityDamaged: true,
                        },
                    },
                },
            });
            // update barang masuk
            if (updateStatusReturnTransaction.details.some((item) => item.quantityGood > 0)) {
                await tx.barangMasuk.update({
                    where: {
                        kodeReferensi: updateStatusReturnTransaction.kodeReferensi,
                    },
                    data: {
                        status: updateStatusReturnTransaction.status,
                    },
                });
            }
            // update barang keluar
            if (updateStatusReturnTransaction.details.some((item) => item.quantityDamaged > 0)) {
                await tx.barangKeluar.update({
                    where: {
                        kodeReferensi: updateStatusReturnTransaction.kodeReferensi,
                    },
                    data: {
                        status: updateStatusReturnTransaction.status,
                    },
                });
            }
            const { details, ...response } = updateStatusReturnTransaction;
            return response;
        });
        if (!result)
            throw new response_type_1.AppError("Return transaction tidak ditemukan", 400);
        return {
            id: result.id,
            kodeReferensi: result.kodeReferensi,
            status: result.status,
            tanggalDiAjukan: result.updatedAt,
        };
    }
    // cancel verifikasi
    static async cancelVerifikasi(params) {
        const { barangKeluarId, barangMasukId, returnTransactionId } = params;
        const result = await prisma_1.default.$transaction(async (tx) => {
            let dataCancelPosted = null;
            if (barangMasukId) {
                const serviceBarangMasuk = await barangMasuk_service_1.BarangMasukServices.cancelPostedTx({
                    barangMasukId,
                    status: constant_types_1.STATUS_INVENTORI_TYPE.PENDING,
                    tx,
                });
                if (!serviceBarangMasuk) {
                    throw new response_type_1.AppError("barang masuk tidak ditemukan", 400, [
                        "not_found",
                    ]);
                }
                await notifikasiProduk_service_1.NotifikasiProdukServices.pushNotifikasiRaw(serviceBarangMasuk.detailBarangMasuks.map((item) => ({
                    produkId: item.produk.id,
                    stokCurrent: item.produk.stok,
                    stokMinimum: item.stokMinimum,
                })));
                // data cancel posted
                dataCancelPosted = serviceBarangMasuk.detailBarangMasuks.map((item) => ({
                    produkId: item.produk.id,
                    stokCurrent: item.produk.stok,
                    stokMinimum: item.stokMinimum,
                }));
            }
            if (barangKeluarId) {
                const serviceBarangKeluar = await barangKeluar_service_1.BarangKeluarServices.cancelPostedTx({
                    barangKeluarId,
                    status: constant_types_1.STATUS_INVENTORI_TYPE.PENDING,
                    tx,
                });
                if (!serviceBarangKeluar) {
                    throw new response_type_1.AppError("barang kelaur tidak ditemukan", 400);
                }
                await notifikasiProduk_service_1.NotifikasiProdukServices.pushNotifikasiRaw(serviceBarangKeluar.detailBarangKeluars.map((item) => ({
                    produkId: item.produk.id,
                    stokCurrent: item.produk.stok,
                    stokMinimum: item.stokMinimum,
                })));
                // data cancel posted
                dataCancelPosted = serviceBarangKeluar.detailBarangKeluars.map((item) => ({
                    produkId: item.produk.id,
                    stokCurrent: item.produk.stok,
                    stokMinimum: item.stokMinimum,
                }));
            }
            if (!dataCancelPosted) {
                throw new response_type_1.AppError("data tidak ditemukan", 400);
            }
            //   push notifikasi
            await notifikasiProduk_service_1.NotifikasiProdukServices.pushNotifikasiRaw(dataCancelPosted.map((item) => ({
                produkId: item.produkId,
                stokCurrent: item.stokCurrent,
                stokMinimum: item.stokMinimum,
            })), tx);
            // update return status
            const resultUpdateReturnTransaction = await tx.returnTransaction.update({
                where: {
                    id: returnTransactionId,
                },
                data: {
                    status: constant_types_1.RETURN_STATUS.PENDING,
                    verifiedAt: null,
                    verifiedById: null,
                },
                select: {
                    id: true,
                    kodeReferensi: true,
                    status: true,
                },
            });
            return resultUpdateReturnTransaction;
        }, {
            timeout: 1000,
        });
        return {
            id: result.id,
            kodeReferensi: result.kodeReferensi,
            status: result.status,
        };
    }
    // find all with pagination
    static async findAll(params) {
        const { role, transactionId, query: { page = 1, limit = 10, search, sort, status }, } = params;
        const currentPage = page < 1 ? 1 : page;
        const conditional = {
            transactionId,
            ...(role === constant_types_1.ROLE_INTERNAL_TYPE.OWNER && {
                status: {
                    notIn: [constant_types_1.RETURN_STATUS.DRAFT],
                },
            }),
            ...(role === constant_types_1.ROLE_INTERNAL_TYPE.KASIR && {
                createdBy: {
                    role: {
                        notIn: [constant_types_1.ROLE_INTERNAL_TYPE.OWNER],
                    },
                },
            }),
            ...(status && {
                status,
            }),
            ...(search && {
                OR: [
                    {
                        kodeReferensi: {
                            contains: search,
                        },
                    },
                    {
                        keterangan: {
                            contains: search,
                        },
                    },
                    {
                        createdBy: {
                            nama: {
                                contains: search,
                            },
                        },
                    },
                ],
            }),
        };
        const totalData = await prisma_1.default.returnTransaction.count({
            where: conditional,
        });
        const totalPage = Math.ceil(totalData / limit);
        const result = await prisma_1.default.returnTransaction.findMany({
            where: conditional,
            skip: (currentPage - 1) * limit,
            take: limit,
            orderBy: {
                createdAt: (sort ?? "desc"),
            },
            select: {
                id: true,
                kodeReferensi: true,
                status: true,
                transactionId: true,
                totalRefundAll: true,
                createdBy: {
                    select: {
                        id: true,
                        nama: true,
                        role: true,
                    },
                },
                tanggalReturn: true,
                keterangan: true,
                verifiedBy: {
                    select: {
                        id: true,
                        nama: true,
                        role: true,
                    },
                },
                verifiedAt: true,
                createdAt: true,
                updatedAt: true,
                details: {
                    select: {
                        totalRefund: true,
                    },
                },
            },
        });
        return {
            data: result.map((item) => ({
                id: item.id,
                kodeReferensi: item.kodeReferensi,
                status: item.status,
                transactionId: item.transactionId,
                createdAt: item.createdAt,
                createdBy: {
                    ...item.createdBy,
                    role: item.createdBy.role,
                },
                tanggalReturn: item.tanggalReturn,
                keterangan: item.keterangan,
                totalRefundAll: Number(item.totalRefundAll),
                verifiedBy: item.verifiedBy
                    ? {
                        ...item.verifiedBy,
                        role: item.verifiedBy.role,
                    }
                    : null,
                verifiedAt: item.verifiedAt,
                updatedAt: item.updatedAt,
            })),
            meta: {
                totalData,
                totalPage,
                currentPage,
                limit,
            },
        };
    }
    // find by id
    static async findById(params) {
        const { returnTransactionid } = params;
        const result = await prisma_1.default.returnTransaction.findUnique({
            where: {
                id: returnTransactionid,
            },
            select: {
                id: true,
                kodeReferensi: true,
                status: true,
                createdAt: true,
                keterangan: true,
                tanggalReturn: true,
                verifiedAt: true,
                verifiedBy: {
                    select: {
                        id: true,
                        nama: true,
                        username: true,
                        role: true,
                    },
                },
                createdBy: {
                    select: {
                        id: true,
                        nama: true,
                        username: true,
                        role: true,
                    },
                },
                transaction: {
                    select: {
                        id: true,
                        nomorTransaksi: true,
                        status: true,
                        completedAt: true,
                        pelanggan: {
                            select: {
                                id: true,
                                nama: true,
                                noWa: true,
                                isActive: true,
                            },
                        },
                        details: {
                            select: {
                                id: true,
                                produk: {
                                    select: {
                                        id: true,
                                        img: true,
                                    },
                                },
                                namaProduk: true,
                                kodeProduk: true,
                                hargaJual: true,
                                quantity: true,
                                diskon: true,
                                subtotal: true,
                                totalHarga: true,
                                returnDetails: {
                                    where: {
                                        returnTransaction: {
                                            status: constant_types_1.RETURN_STATUS.APPROVED,
                                        },
                                    },
                                    select: {
                                        quantityReturn: true,
                                    },
                                },
                            },
                        },
                    },
                },
                totalRefundAll: true,
                details: {
                    select: {
                        id: true,
                        quantityGood: true,
                        quantityDamaged: true,
                        quantityReturn: true,
                        totalRefund: true,
                        createdAt: true,
                        updatedAt: true,
                        transactionDetailId: true,
                    },
                },
            },
        });
        if (!result)
            throw new response_type_1.AppError("Return transaction tidak ditemukan", 404, [
                "not_found",
            ]);
        return {
            id: result.id,
            createdBy: {
                ...result.createdBy,
                role: result.createdBy.role,
            },
            verifiedBy: result.verifiedBy
                ? {
                    ...result.verifiedBy,
                    role: result.verifiedBy.role,
                }
                : undefined,
            kodeReferensi: result.kodeReferensi,
            keterangan: result.keterangan,
            status: result.status,
            tanggalReturn: result.tanggalReturn,
            totalRefundAll: Number(result.totalRefundAll),
            verifiedAt: result.verifiedAt ?? undefined,
            transaction: {
                id: result.transaction.id,
                nomorTransaksi: result.transaction.nomorTransaksi,
                pelanggan: {
                    id: result.transaction.pelanggan.id,
                    nama: result.transaction.pelanggan.nama,
                    noWa: result.transaction.pelanggan.noWa,
                    isActive: result.transaction.pelanggan.isActive,
                },
                status: result.transaction.status,
                details: result.transaction.details.map((item) => ({
                    id: item.id,
                    produk: {
                        id: item.produk.id,
                        nama: item.namaProduk,
                        img: (0, utils_1.generateImgUrl)({
                            filename: item.produk.img,
                            folderPath: "produk",
                        }),
                        kode: item.kodeProduk,
                    },
                    hargaJual: Number(item.hargaJual),
                    totalHarga: Number(item.totalHarga),
                    subtotal: Number(item.subtotal),
                    diskon: Number(item.diskon),
                    quantity: item.quantity,
                    totalRetur: item.returnDetails.reduce((prev, curr) => prev + curr.quantityReturn, 0),
                })),
                completedAt: result.transaction.completedAt,
            },
            returDetails: result.details.map((item) => ({
                id: item.id,
                quantityGood: item.quantityGood,
                quantityDamaged: item.quantityDamaged,
                quantityReturn: item.quantityReturn,
                totalRefund: Number(item.totalRefund),
                createdAt: item.createdAt,
                updatedAt: item.updatedAt,
                transactionDetailId: item.transactionDetailId,
            })),
        };
    }
    // delete
    static async delete(params) {
        // params
        const { id } = params;
        const result = await prisma_1.default.$transaction(async (tx) => {
            const findData = await tx.returnTransaction.findUnique({
                where: {
                    id,
                    status: {
                        in: [constant_types_1.RETURN_STATUS.DRAFT, constant_types_1.RETURN_STATUS.REJECTED],
                    },
                },
                select: {
                    id: true,
                    kodeReferensi: true,
                    details: {
                        select: {
                            quantityDamaged: true,
                            quantityGood: true,
                        },
                    },
                },
            });
            // check data
            if (!findData)
                throw new response_type_1.AppError("Return transaction tidak ditemukan", 404, [
                    "not_found",
                ]);
            // delete data
            const deleteData = await tx.returnTransaction.delete({
                where: {
                    id,
                },
            });
            // check delete
            if (!deleteData)
                throw new response_type_1.AppError("Return transaction tidak ditemukan", 404, [
                    "not_found",
                ]);
            // check some retur good
            if (findData.details.some((item) => item.quantityGood > 0)) {
                // delete barang masuk by kode referensi
                await tx.barangMasuk.deleteMany({
                    where: {
                        kodeReferensi: findData.kodeReferensi,
                    },
                });
            }
            // check some retur damaged
            if (findData.details.some((item) => item.quantityDamaged > 0)) {
                // delete barang masuk by kode referensi
                await tx.barangKeluar.deleteMany({
                    where: {
                        kodeReferensi: findData.kodeReferensi,
                    },
                });
            }
            return true;
        });
        return result;
    }
    static async findAllByReturnTransactionId(params) {
        const { returnTransactionId } = params;
        const result = await prisma_1.default.returnTransaction.findUnique({
            where: {
                id: returnTransactionId,
            },
            select: {
                totalRefundAll: true,
                keterangan: true,
                details: {
                    select: {
                        id: true,
                        quantityGood: true,
                        quantityDamaged: true,
                        quantityReturn: true,
                        totalRefund: true,
                        transactionDetailId: true,
                    },
                },
            },
        });
        if (!result)
            throw new response_type_1.AppError("Return transaction tidak ditemukan", 404, [
                "not_found",
            ]);
        return {
            customTotalRefund: Number(result.totalRefundAll),
            keterangan: result.keterangan,
            details: result.details.map((item) => ({
                id: item.id,
                quantityGood: item.quantityGood,
                quantityDamaged: item.quantityDamaged,
                quantityReturn: item.quantityReturn,
                totalRefund: Number(item.totalRefund),
                transactionDetailId: item.transactionDetailId,
            })),
        };
    }
    // find for update
    static async findForUpdate(params) {
        const { tx, returnTransactionId } = params;
        const result = await tx.returnTransaction.findUnique({
            where: {
                id: returnTransactionId,
            },
            select: {
                id: true,
                kodeReferensi: true,
                status: true,
                transactionId: true,
                totalRefundAll: true,
                keterangan: true,
                createdById: true,
                verifiedById: true,
                details: {
                    select: {
                        id: true,
                        transactionDetailId: true,
                        quantityGood: true,
                        quantityDamaged: true,
                        quantityReturn: true,
                        totalRefund: true,
                        transactionDetail: {
                            select: {
                                id: true,
                                quantity: true,
                                hargaJual: true,
                                produkId: true,
                                transactionDetailFifos: {
                                    select: {
                                        id: true,
                                        quantity: true,
                                        hargaBeli: true,
                                        subtotalHpp: true,
                                        detailBarangMasukId: true,
                                    },
                                },
                            },
                        },
                    },
                },
            },
        });
        if (!result) {
            throw new response_type_1.AppError("Return transaction tidak ditemukan.", 404, [
                "not_found",
            ]);
        }
        return result;
    }
    // update header
    static async updateHeader(params) {
        const { tx, returnTransactionId, request } = params;
        const totalRefund = request.customTotalRefund ??
            request.details.reduce((acc, detail) => acc +
                (detail.quantityGood + detail.quantityDamaged) * detail.hargaJual, 0);
        return tx.returnTransaction.update({
            where: {
                id: returnTransactionId,
            },
            data: {
                keterangan: request.keterangan ?? "Pengajuan Return",
                totalRefundAll: totalRefund,
                status: constant_types_1.RETURN_STATUS.PENDING,
            },
        });
    }
    static async syncReturnDetails(params) {
        const { tx, returnTransactionId, details } = params;
        // Ambil detail retur yang sudah ada
        const existingDetails = await tx.returnDetail.findMany({
            where: {
                returnTransactionId,
            },
            select: {
                id: true,
                transactionDetailId: true,
                quantityGood: true,
                quantityDamaged: true,
                quantityReturn: true,
                totalRefund: true,
            },
        });
        const existingMap = new Map(existingDetails.map((item) => [item.transactionDetailId, item]));
        const requestMap = new Map(details.map((item) => [item.transactionDetailId, item]));
        /*
         * =========================
         * UPDATE
         * =========================
         */
        for (const item of details) {
            const existing = existingMap.get(item.transactionDetailId);
            // Belum ada → nanti dibuat
            if (!existing) {
                continue;
            }
            const quantityReturn = item.quantityGood + item.quantityDamaged;
            const isChanged = existing.quantityGood !== item.quantityGood ||
                existing.quantityDamaged !== item.quantityDamaged ||
                existing.quantityReturn !== quantityReturn ||
                Number(existing.totalRefund) !== quantityReturn * item.hargaJual;
            // Tidak ada perubahan
            if (!isChanged) {
                continue;
            }
            await tx.returnDetail.update({
                where: {
                    id: existing.id,
                },
                data: {
                    quantityGood: item.quantityGood,
                    quantityDamaged: item.quantityDamaged,
                    quantityReturn,
                    totalRefund: quantityReturn * item.hargaJual,
                },
            });
        }
        /*
         * =========================
         * CREATE
         * =========================
         */
        const newDetails = details.filter((item) => !existingMap.has(item.transactionDetailId));
        if (newDetails.length > 0) {
            await tx.returnDetail.createMany({
                data: newDetails.map((item) => {
                    const quantityReturn = item.quantityGood + item.quantityDamaged;
                    return {
                        returnTransactionId,
                        transactionDetailId: item.transactionDetailId,
                        quantityGood: item.quantityGood,
                        quantityDamaged: item.quantityDamaged,
                        quantityReturn,
                        totalRefund: quantityReturn * item.hargaJual,
                    };
                }),
            });
        }
        /*
         * =========================
         * DELETE
         * =========================
         */
        const deletedDetails = existingDetails.filter((item) => !requestMap.has(item.transactionDetailId));
        for (const item of deletedDetails) {
            await tx.returnDetail.delete({
                where: {
                    id: item.id,
                },
            });
        }
    }
    static async syncReturnInventory(params) {
        const { tx, returnTransactionId } = params;
        /**
         * 1. Ambil return transaction + detail terbaru
         */
        const returnTransaction = await tx.returnTransaction.findUnique({
            where: {
                id: returnTransactionId,
            },
            select: {
                id: true,
                kodeReferensi: true,
                details: {
                    select: {
                        id: true,
                        quantityGood: true,
                        quantityDamaged: true,
                        transactionDetail: {
                            select: {
                                id: true,
                                produkId: true,
                                transactionDetailFifos: {
                                    select: {
                                        id: true,
                                        quantity: true,
                                        hargaBeli: true,
                                        subtotalHpp: true,
                                        detailBarangMasukId: true,
                                    },
                                },
                            },
                        },
                    },
                },
            },
        });
        if (!returnTransaction) {
            throw new response_type_1.AppError("Return transaction tidak ditemukan.", 404, [
                "not_found",
            ]);
        }
        /**
         * 2. Tentukan apakah masih membutuhkan
         *    BarangMasuk / BarangKeluar
         */
        const hasGood = returnTransaction.details.some((detail) => detail.quantityGood > 0);
        const hasDamaged = returnTransaction.details.some((detail) => detail.quantityDamaged > 0);
        /**
         * 3. Cari inventory milik retur
         *
         * Inventory retur menggunakan kodeReferensi
         * yang sama dengan ReturnTransaction.
         */
        const [barangMasuk, barangKeluar] = await Promise.all([
            tx.barangMasuk.findFirst({
                where: {
                    kodeReferensi: returnTransaction.kodeReferensi,
                    status: {
                        in: [
                            constant_types_1.STATUS_INVENTORI_TYPE.PENDING,
                            constant_types_1.STATUS_INVENTORI_TYPE.REJECTED,
                            constant_types_1.STATUS_INVENTORI_TYPE.DRAFT,
                        ],
                    },
                },
                select: {
                    id: true,
                },
            }),
            tx.barangKeluar.findFirst({
                where: {
                    kodeReferensi: returnTransaction.kodeReferensi,
                    status: {
                        in: [
                            constant_types_1.STATUS_INVENTORI_TYPE.PENDING,
                            constant_types_1.STATUS_INVENTORI_TYPE.REJECTED,
                            constant_types_1.STATUS_INVENTORI_TYPE.DRAFT,
                        ],
                    },
                },
                select: {
                    id: true,
                },
            }),
        ]);
        /**
         * 4. Hapus detail inventory lama
         *
         * Aman karena inventory belum POSTED.
         */
        if (barangMasuk) {
            await tx.detailBarangMasuk.deleteMany({
                where: {
                    barangMasukId: barangMasuk.id,
                },
            });
            await tx.barangMasuk.update({
                where: {
                    id: barangMasuk.id,
                },
                data: {
                    totalNilai: 0,
                    status: constant_types_1.STATUS_INVENTORI_TYPE.PENDING,
                },
            });
        }
        if (barangKeluar) {
            await tx.detailBarangKeluar.deleteMany({
                where: {
                    barangKeluarId: barangKeluar.id,
                },
            });
            await tx.barangKeluar.update({
                where: {
                    id: barangKeluar.id,
                },
                data: {
                    totalNilai: 0,
                    status: constant_types_1.STATUS_INVENTORI_TYPE.PENDING,
                },
            });
        }
        /**
         * 5. Kalau sebelumnya tidak ada header inventory
         *    dan sekarang membutuhkan inventory,
         *    buat header baru.
         */
        let barangMasukId = barangMasuk?.id ?? null;
        let barangKeluarId = barangKeluar?.id ?? null;
        if (hasGood && !barangMasukId) {
            const result = await barangMasuk_service_1.BarangMasukServices.create({
                customKodeReferensi: returnTransaction.kodeReferensi,
                tanggalMasuk: new Date(),
                keterangan: `Return Transaksi ${returnTransaction.kodeReferensi}`,
                status: constant_types_1.STATUS_INVENTORI_TYPE.PENDING,
            }, tx);
            if (!result) {
                throw new response_type_1.AppError("Gagal membuat barang masuk retur.", 400, [
                    "create_barang_masuk_failed",
                ]);
            }
            barangMasukId = result.id;
        }
        if (hasDamaged && !barangKeluarId) {
            const result = await barangKeluar_service_1.BarangKeluarServices.create({
                customKodeReferensi: returnTransaction.kodeReferensi,
                tanggalKeluar: new Date(),
                keterangan: `Return Transaksi ${returnTransaction.kodeReferensi}`,
                jenisKeluarId: 1,
                status: constant_types_1.STATUS_INVENTORI_TYPE.PENDING,
            }, tx);
            if (!result) {
                throw new response_type_1.AppError("Gagal membuat barang keluar retur.", 400, [
                    "create_barang_keluar_failed",
                ]);
            }
            barangKeluarId = result.id;
        }
        /**
         * 6. Kalau sekarang sudah tidak membutuhkan
         *    inventory tertentu, hapus header lamanya.
         *
         * Contoh:
         * sebelumnya ada good,
         * kemudian user ubah good menjadi 0.
         */
        if (!hasGood && barangMasukId) {
            await tx.barangMasuk.delete({
                where: {
                    id: barangMasukId,
                },
            });
            barangMasukId = null;
        }
        if (!hasDamaged && barangKeluarId) {
            await tx.barangKeluar.delete({
                where: {
                    id: barangKeluarId,
                },
            });
            barangKeluarId = null;
        }
        /**
         * 7. Rebuild detail inventory berdasarkan
         *    ReturnDetail terbaru + FIFO transaksi.
         */
        let totalBarangMasuk = 0;
        let totalBarangKeluar = 0;
        for (const detail of returnTransaction.details) {
            /**
             * Buat salinan FIFO.
             * Jangan mengubah FIFO transaksi asli.
             */
            const fifos = [...detail.transactionDetail.transactionDetailFifos]
                .map((fifo) => ({
                detailBarangMasukId: fifo.detailBarangMasukId,
                hargaBeli: Number(fifo.hargaBeli),
                quantity: fifo.quantity,
            }))
                .sort((a, b) => b.hargaBeli - a.hargaBeli);
            let remainingGood = detail.quantityGood;
            let remainingDamaged = detail.quantityDamaged;
            for (const fifo of fifos) {
                if (remainingGood <= 0 && remainingDamaged <= 0) {
                    break;
                }
                if (fifo.quantity <= 0) {
                    continue;
                }
                /**
                 * =========================
                 * BARANG MASUK
                 * =========================
                 */
                if (barangMasukId && remainingGood > 0) {
                    const quantity = Math.min(remainingGood, fifo.quantity);
                    await tx.detailBarangMasuk.create({
                        data: {
                            barangMasukId,
                            produkId: detail.transactionDetail.produkId,
                            hargaBeli: fifo.hargaBeli,
                            isiPerBox: 0,
                            jumlahBox: 0,
                            jumlahStok: quantity,
                            sisaStok: 0,
                        },
                    });
                    totalBarangMasuk += fifo.hargaBeli * quantity;
                    fifo.quantity -= quantity;
                    remainingGood -= quantity;
                }
                /**
                 * =========================
                 * BARANG KELUAR
                 * =========================
                 */
                if (barangKeluarId && remainingDamaged > 0 && fifo.quantity > 0) {
                    const quantity = Math.min(remainingDamaged, fifo.quantity);
                    await tx.detailBarangKeluar.create({
                        data: {
                            barangKeluarId,
                            produkId: detail.transactionDetail.produkId,
                            jumlahStok: quantity,
                            hargaModalSatuan: fifo.hargaBeli,
                        },
                    });
                    totalBarangKeluar += fifo.hargaBeli * quantity;
                    fifo.quantity -= quantity;
                    remainingDamaged -= quantity;
                }
            }
            /**
             * FIFO tidak mencukupi
             */
            if (remainingGood > 0 || remainingDamaged > 0) {
                throw new response_type_1.AppError("Alokasi FIFO return tidak mencukupi.", 400, [
                    "fifo_not_enough",
                ]);
            }
        }
        /**
         * 8. Set total nilai final.
         *
         * Jangan increment karena detail lama
         * sudah dihapus dan total dihitung ulang.
         */
        if (barangMasukId) {
            await tx.barangMasuk.update({
                where: {
                    id: barangMasukId,
                },
                data: {
                    totalNilai: totalBarangMasuk,
                },
            });
        }
        if (barangKeluarId) {
            await tx.barangKeluar.update({
                where: {
                    id: barangKeluarId,
                },
                data: {
                    totalNilai: totalBarangKeluar,
                },
            });
        }
    }
    static async findResponseById(params) {
        const { tx, returnTransactionId } = params;
        const result = await tx.returnTransaction.findUnique({
            where: {
                id: returnTransactionId,
            },
            select: {
                id: true,
                kodeReferensi: true,
                status: true,
                createdAt: true,
                verifiedById: true,
                createdById: true,
                transactionId: true,
                totalRefundAll: true,
                details: {
                    select: {
                        id: true,
                        quantityGood: true,
                        quantityDamaged: true,
                        quantityReturn: true,
                        totalRefund: true,
                        transactionDetail: {
                            select: {
                                id: true,
                                quantity: true,
                                hargaJual: true,
                                subtotal: true,
                                produk: {
                                    select: {
                                        id: true,
                                        kode: true,
                                        nama: true,
                                        hargaBeliTerakhir: true,
                                    },
                                },
                            },
                        },
                    },
                },
            },
        });
        if (!result) {
            throw new response_type_1.AppError("Return transaction tidak ditemukan.", 404, [
                "not_found",
            ]);
        }
        return {
            ...result,
            status: result.status,
            totalRefundAll: Number(result.totalRefundAll),
            details: result.details.map((item) => ({
                ...item,
                totalRefund: Number(item.totalRefund),
                transactionDetail: {
                    ...item.transactionDetail,
                    hargaJual: Number(item.transactionDetail.hargaJual),
                    subtotal: Number(item.transactionDetail.subtotal),
                    produk: {
                        id: item.transactionDetail.produk.id,
                        nama: item.transactionDetail.produk.nama,
                        kode: item.transactionDetail.produk.kode,
                        hargaBeli: Number(item.transactionDetail.produk.hargaBeliTerakhir),
                    },
                },
            })),
        };
    }
    // update after verifikasi
    static async update(params) {
        const { request, returnTransactionId } = params;
        return prisma_1.default.$transaction(async (tx) => {
            // 1. Ambil retur lama
            const existingReturn = await this.findForUpdate({
                tx,
                returnTransactionId,
            });
            // 2. Validasi
            if (!existingReturn) {
                throw new response_type_1.AppError("Return transaction tidak ditemukan.", 404, [
                    "not_found",
                ]);
            }
            if (existingReturn.status !== constant_types_1.RETURN_STATUS.DRAFT &&
                existingReturn.status !== constant_types_1.RETURN_STATUS.REJECTED) {
                throw new response_type_1.AppError("Return tidak dapat diubah.", 400, [
                    "invalid_status",
                ]);
            }
            // 3. Update header
            await this.updateHeader({
                tx,
                returnTransactionId,
                request,
            });
            // 4. Sinkronisasi return detail
            await this.syncReturnDetails({
                tx,
                returnTransactionId,
                details: request.details,
            });
            // 5. Sinkronisasi inventory
            await this.syncReturnInventory({
                tx,
                returnTransactionId,
            });
            // 6. Ambil response terbaru
            return this.findResponseById({
                tx,
                returnTransactionId,
            });
        });
    }
}
exports.ReturnServices = ReturnServices;
