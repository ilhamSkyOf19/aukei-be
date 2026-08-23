"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TransactionControllers = void 0;
const response_type_1 = require("../types/response.type");
const pelanggan_service_1 = require("../services/pelanggan.service");
const transaction_service_1 = require("../services/transaction.service");
const produk_service_1 = require("../services/produk.service");
const notifikasiProduk_service_1 = require("../services/notifikasiProduk.service");
const helpers_1 = require("../helpers/helpers");
const constant_types_1 = require("../types/constant.types");
const penggunaInternal_service_1 = require("../services/penggunaInternal.service");
const tempo_service_1 = require("../services/tempo.service");
const barangMasukDetail_service_1 = require("../services/barangMasukDetail.service");
const date_fns_1 = require("date-fns");
const notifikasiTempo_service_1 = require("../services/notifikasiTempo.service");
// interface FifoResult {
//   batchId: number;
//   quantity: number;
//   hargaBeli: number;
//   subtotalHpp: number;
// }
class TransactionControllers {
    static calculateFifo(batches, quantityDelivered) {
        let remaining = quantityDelivered;
        let totalHpp = 0;
        const details = [];
        for (const batch of batches) {
            if (remaining <= 0)
                break;
            const qtyTake = Math.min(batch.sisaStok, remaining);
            const subtotal = qtyTake * batch.hargaBeli;
            totalHpp += subtotal;
            details.push({
                batchId: batch.id,
                quantityDelivered: qtyTake,
                hargaBeli: batch.hargaBeli,
                subtotalHpp: subtotal,
            });
            remaining -= qtyTake;
        }
        return {
            totalHpp,
            remaining,
            details,
        };
    }
    // details
    static async details(params) {
        const { details, statusTransaction } = params;
        const dataDetails = [];
        const notShouldCalculateFifo = statusTransaction === constant_types_1.TRANSACTION_STATUS_TYPE.BOOKING ||
            statusTransaction === constant_types_1.TRANSACTION_STATUS_TYPE.CART ||
            statusTransaction === constant_types_1.TRANSACTION_STATUS_TYPE.CANCELLED;
        const fifoUpdates = [];
        const fifoDetails = [];
        for (const item of details) {
            const produk = await produk_service_1.ProdukServices.findById({
                id: item.produkId,
                withActive: true,
            });
            if (!produk) {
                throw new Error("Produk tidak ditemukan");
            }
            if (item.quantity <= 0) {
                throw new Error(`${produk.nama} quantity harus lebih dari 0.`);
            }
            const totalHarga = item.quantity * item.hargaJual;
            const subtotal = totalHarga - item.diskon;
            let hpp = 0;
            let laba = subtotal;
            if (!notShouldCalculateFifo) {
                if (produk.stok < item.quantity) {
                    throw new Error(`${produk.nama} stok tidak mencukupi.`);
                }
                const batches = await barangMasukDetail_service_1.BarangMasukDetailServices.getBacth(produk.id);
                const fifo = TransactionControllers.calculateFifo(batches, item.quantity);
                if (fifo.remaining > 0) {
                    throw new Error(`${produk.nama} stok tidak mencukupi.`);
                }
                hpp = fifo.totalHpp;
                laba = subtotal - hpp;
                fifoUpdates.push(...fifo.details.map((detail) => ({
                    batchId: detail.batchId,
                    quantity: detail.quantityDelivered,
                })));
                fifoDetails.push(...fifo.details.map((detail) => ({
                    produkId: produk.id,
                    quantity: detail.quantityDelivered,
                    hargaBeli: detail.hargaBeli,
                    subtotalHpp: detail.subtotalHpp,
                    detailBarangMasukId: detail.batchId,
                })));
            }
            dataDetails.push({
                produkId: produk.id,
                namaProduk: produk.nama,
                kodeProduk: produk.kode,
                quantity: item.quantity,
                hargaJual: item.hargaJual,
                totalHarga,
                diskon: item.diskon,
                subtotal,
                hpp,
                laba,
                totalRetur: 0,
            });
        }
        const totalDiskonAll = dataDetails.reduce((total, item) => total + item.diskon, 0);
        const totalBayarAll = dataDetails.reduce((total, item) => total + item.subtotal, 0);
        const totalItem = dataDetails.reduce((total, item) => total + item.quantity, 0);
        return {
            dataDetails,
            fifoUpdates,
            fifoDetails,
            totalDiskonAll,
            totalBayarAll,
            totalItem,
        };
    }
    // create
    static async create(req, res, next) {
        try {
            const { id, details, metodePembayaran, pelangganId, tempo, diBayar, kasirId, status, kembalian, metodePembayaranUangDp, } = req.body;
            // check existing transaction
            if (id) {
                const existing = await transaction_service_1.TransactionServices.checkExistingById(id);
                if (!existing) {
                    return response_type_1.ResponseResult.error(res, 404, "Data transaksi tidak tersedia", ["not_existing_transaction"]);
                }
            }
            // check pelanggan
            const pelanggan = await pelanggan_service_1.PelangganServices.findById(pelangganId);
            if (!pelanggan) {
                return response_type_1.ResponseResult.error(res, 400, "Pelanggan tidak ditemukan");
            }
            // check kasir
            const kasir = await penggunaInternal_service_1.PenggunaInternalServices.findById(kasirId);
            if (!kasir) {
                return response_type_1.ResponseResult.error(res, 400, "Kasir tidak ditemukan");
            }
            // calculate fifo
            const transactionDetails = await TransactionControllers.details({
                details,
                statusTransaction: status,
            });
            const { dataDetails, fifoUpdates, fifoDetails, totalDiskonAll, totalBayarAll, totalItem, } = transactionDetails;
            // nomor transaksi
            const getLastNumber = await transaction_service_1.TransactionServices.findLastTodayTransaction();
            const nomorTransaksi = getLastNumber
                ? String(getLastNumber.lastNumber + 1).padStart(4, "0")
                : "0001";
            // create transaction
            const service = await transaction_service_1.TransactionServices.create({
                req: {
                    id,
                    nomorTransaksi,
                    pelangganId: pelanggan.id,
                    kasirId: kasir.id,
                    metodePembayaran,
                    status,
                    totalItem,
                    totalDiskon: totalDiskonAll,
                    totalBayar: totalBayarAll,
                    details: dataDetails,
                    fifoUpdates,
                    fifoDetails,
                    payment: diBayar > 0
                        ? {
                            metodePembayaran: metodePembayaran === constant_types_1.PAYMENT_METHOD_TYPE.TEMPO
                                ? metodePembayaranUangDp
                                : metodePembayaran,
                            dibayar: diBayar,
                            kembalian,
                        }
                        : undefined,
                },
            });
            if (!service) {
                return response_type_1.ResponseResult.error(res, 400, "Gagal membuat transaksi");
            }
            const shouldUpdateStock = service.status !== constant_types_1.TRANSACTION_STATUS_TYPE.CART;
            // generate notifikasi produk
            const dataNotifikasiProduk = [];
            if (shouldUpdateStock) {
                for (const item of service.details) {
                    const produk = await produk_service_1.ProdukServices.findById({
                        id: item.produk.id,
                    });
                    if (!produk)
                        continue;
                    const generate = (0, helpers_1.generateJenisNotifikasiProduk)({
                        stokCurrent: produk.stok,
                        stokMinimum: produk.stokMinimum,
                    });
                    if (generate) {
                        dataNotifikasiProduk.push({
                            jenisNotifikasiProduk: generate,
                            produkId: produk.id,
                            stokCurrent: produk.stok,
                            stokMinimum: produk.stokMinimum,
                        });
                    }
                }
            }
            if (metodePembayaran === constant_types_1.PAYMENT_METHOD_TYPE.TEMPO) {
                // check tempo
                if (!tempo)
                    return response_type_1.ResponseResult.error(res, 400, "Tempo tidak boleh kosong");
                if (service.status === constant_types_1.TRANSACTION_STATUS_TYPE.BOOKING) {
                    const createTempo = await tempo_service_1.TempoServices.createNonWithInstallment({
                        periode: tempo.periode,
                        jumlahCicilan: tempo.jumlahCicilan,
                        totalTagihan: totalBayarAll - (tempo.uangMuka ?? 0),
                        uangMuka: tempo.uangMuka,
                        transactionId: service.id,
                    });
                    // check
                    if (!createTempo) {
                        return response_type_1.ResponseResult.error(res, 400, "Gagal membuat tempo");
                    }
                }
                else {
                    // check installment
                    if (!tempo.installments)
                        return response_type_1.ResponseResult.error(res, 400, "Installment tidak boleh kosong");
                    // service
                    const serviceTempo = await tempo_service_1.TempoServices.create({
                        periode: tempo.periode,
                        jumlahCicilan: tempo.jumlahCicilan,
                        totalTagihan: totalBayarAll - (tempo.uangMuka ?? 0),
                        uangMuka: tempo.uangMuka,
                        installments: tempo.installments,
                        transactionId: service.id,
                    });
                    // check
                    if (!serviceTempo) {
                        return response_type_1.ResponseResult.error(res, 400, "Gagal membuat tempo");
                    }
                    // check if overdue push notification
                    const isOverdue = [];
                    // loop
                    for (const installment of serviceTempo.installments) {
                        if (installment.status === constant_types_1.INSTALLMENT_STATUS_TYPE.OVERDUE) {
                            isOverdue.push({
                                installmentId: installment.id,
                                tempoId: serviceTempo.id,
                            });
                            continue;
                        }
                        if (installment.status === constant_types_1.INSTALLMENT_STATUS_TYPE.UNPAID &&
                            (0, date_fns_1.isToday)(installment.jatuhTempo)) {
                            isOverdue.push({
                                installmentId: installment.id,
                                tempoId: serviceTempo.id,
                            });
                        }
                    }
                    // chekc
                    if (isOverdue.length > 0) {
                        await notifikasiTempo_service_1.NotifikasiTempoServices.pushNotifikasiTempo(isOverdue);
                    }
                }
            }
            // DEBUGG
            if (dataNotifikasiProduk.length > 0) {
                await notifikasiProduk_service_1.NotifikasiProdukServices.pushNotifikasiAfterCheck(dataNotifikasiProduk);
            }
            return response_type_1.ResponseResult.success(service, res, 201, "success create");
        }
        catch (error) {
            next(error);
        }
    }
    // find all
    static async findAllByPelanggan(_req, res, next) {
        try {
            // get query
            const { limit, page, search, sort, startDate, endDate, metodePembayaran, } = res.locals.validatedQuery;
            // get id
            const { pelangganId } = res.locals.validatedParams;
            // check existing transaction by pelanggan id
            const checkTransaction = await transaction_service_1.TransactionServices.checkExistingByPelangganId({ pelangganId });
            if (!checkTransaction) {
                const pelanggan = await pelanggan_service_1.PelangganServices.findById(pelangganId);
                // check pelanggan
                if (!pelanggan)
                    return response_type_1.ResponseResult.error(res, 400, "pelanggan tidak ditemukan");
                return response_type_1.ResponseResult.success({ data: { pelanggan } }, res, 200, "transaksi tidak ditemukan");
            }
            // start date time
            const { startDate: startDateTime, endDate: endDateTime } = (0, helpers_1.formatRangeDate)({ startDate, endDate });
            // call service
            const service = await transaction_service_1.TransactionServices.findAllByPelanggan({
                pelangganId,
                query: {
                    limit,
                    page,
                    search,
                    sort,
                    startDate: startDateTime,
                    endDate: endDateTime,
                    metodePembayaran: metodePembayaran?.toUpperCase(),
                },
            });
            // check service
            if (!service) {
                return response_type_1.ResponseResult.error(res, 400, "Gagal menampilkan transaksi");
            }
            // response
            return response_type_1.ResponseResult.success(service, res);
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
            const service = await transaction_service_1.TransactionServices.findById(id);
            // check service
            if (!service) {
                return response_type_1.ResponseResult.error(res, 400, "Data transaksi tidak ditemukan");
            }
            // response
            return response_type_1.ResponseResult.success(service, res);
        }
        catch (error) {
            next(error);
        }
    }
    // riwayat transaksi
    static async findRiwayatTransaksi(_req, res, next) {
        try {
            // get query
            const { startDate, endDate, metodePembayaran, limit, page, search, sort, } = res.locals.validatedQuery;
            const { startDate: startDateTime, endDate: endDateTime } = (0, helpers_1.formatRangeDate)({ startDate, endDate });
            // call service
            const service = await transaction_service_1.TransactionServices.findRiwayatTransaction({
                startDate: startDateTime,
                endDate: endDateTime,
                limit,
                page,
                search,
                sort,
                metodePembayaran: metodePembayaran?.toUpperCase(),
            });
            // response
            return response_type_1.ResponseResult.success(service, res);
        }
        catch (error) {
            next(error);
        }
    }
    // riwayat transaksi booking
    static async findRiwayatTransaksiBooking(_req, res, next) {
        try {
            // get query
            const { limit, page, search, sort } = res.locals.validatedQuery;
            // call service
            const service = await transaction_service_1.TransactionServices.findBookingWithPelanggan({
                limit,
                page,
                search,
                sort,
            });
            // response
            return response_type_1.ResponseResult.success(service, res);
        }
        catch (error) {
            next(error);
        }
    }
    // statsitik
    static async statistikBookingAll(_req, res, next) {
        try {
            const service = await transaction_service_1.TransactionServices.statistikTransaksiBooking({});
            return response_type_1.ResponseResult.success(service, res);
        }
        catch (error) {
            next(error);
        }
    }
    // statsitik pelanggan
    static async statistikBookingByPelanggan(_req, res, next) {
        try {
            // get params
            const { pelangganId } = res.locals.validatedParams;
            // find pelanggan
            const findPelanggan = await pelanggan_service_1.PelangganServices.findById(pelangganId);
            // check
            if (!findPelanggan)
                return response_type_1.ResponseResult.error(res, 400, "pelanggan tidak ditemukan");
            const service = await transaction_service_1.TransactionServices.statistikTransaksiBooking({
                pelangganId,
            });
            if (!service)
                return response_type_1.ResponseResult.error(res, 400, "Pelanggan tidak ditemukan");
            return response_type_1.ResponseResult.success({
                ...service,
                pelanggan: {
                    id: findPelanggan.id,
                    nama: findPelanggan.nama,
                    noWa: findPelanggan.noWa,
                    isActive: findPelanggan.isActive,
                },
            }, res);
        }
        catch (error) {
            next(error);
        }
    }
    // find all
    static async findTransacionBookingByPelanggan(_req, res, next) {
        try {
            // get query
            const { limit, page, search, sort, startDate, endDate, statusTempo, metodePembayaran, } = res.locals.validatedQuery;
            // get id
            const { pelangganId } = res.locals.validatedParams;
            const { startDate: startDateTime, endDate: endDateTime } = (0, helpers_1.formatRangeDate)({ startDate, endDate });
            // call service
            const service = await transaction_service_1.TransactionServices.findRiwayatTransaksiBookingByPelanggan({
                pelangganId,
                query: {
                    limit,
                    page,
                    search,
                    sort,
                    startDate: startDateTime,
                    endDate: endDateTime,
                    metodePembayaran: metodePembayaran?.toUpperCase(),
                    statusTempo: statusTempo?.toUpperCase(),
                },
            });
            // check service
            if (!service) {
                return response_type_1.ResponseResult.error(res, 400, "Gagal menampilkan transaksi");
            }
            // response
            return response_type_1.ResponseResult.success(service, res);
        }
        catch (error) {
            next(error);
        }
    }
    // statistik kebutuhan barang booking
    static async kebutuhanBarang(_req, res, next) {
        try {
            // get query
            const { transactionId } = res.locals.validatedQuery;
            // call service
            const service = await transaction_service_1.TransactionServices.kebutuhanBarang(transactionId);
            // response
            return response_type_1.ResponseResult.success(service, res);
        }
        catch (error) {
            next(error);
        }
    }
    static async findDetailForReturBarang(_req, res, next) {
        try {
            // get query
            const { id } = res.locals.validatedParams;
            // call service
            const service = await transaction_service_1.TransactionServices.findDetailForReturBarang(id);
            // response
            return response_type_1.ResponseResult.success(service, res);
        }
        catch (error) {
            next(error);
        }
    }
}
exports.TransactionControllers = TransactionControllers;
