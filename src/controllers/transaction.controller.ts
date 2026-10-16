import { NextFunction, Request, Response } from "express";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import {
  CreateTransactionForRequestType,
  ResponseForReturBarang,
  ResponsePilihPelangganType,
  ResponseProdukDetailType,
  ResponseRiwayatTransactionType,
  ResponseRiwayatTransaksiPelangganType,
  ResponseStatistikBookingType,
  ResponseStatistikKebutuhanBarang,
  ResponseTransactionType,
  ResponseTransactionWithMetaType,
  ResponseTransaksiBookingByPelangganType,
  ResponseTransaksiBookingWithPelangganWithMetaType,
  ResponseTransaksiDraftType,
  TambahProdukDetailForReqeustType,
  UpdatePembayaran,
  UpdateProdukDetail,
} from "../models/transaction.model";
import { PelangganServices } from "../services/pelanggan.service";
import { TransactionServices } from "../services/transaction.service";
import {
  CreateTransactionDetailForServiceType,
  ITransactionDetailType,
} from "../models/transactionDetail.model";
import { ProdukServices } from "../services/produk.service";
import { NotifikasiProdukServices } from "../services/notifikasiProduk.service";
import { PushNotifikasiProdukType } from "../models/notifikasiProduk.model";
import { generateJenisNotifikasiProduk } from "../helpers/helpers";
import { formatRangeDate } from "../helpers/date";
import {
  JENIS_NOTIFIKASI_PRODUK_TYPE,
  PAYMENT_METHOD_TYPE,
  TEMPO_STATUS_TYPE,
  TRANSACTION_STATUS_TYPE,
} from "../types/constant.types";
import { PaginationType } from "../models/pagination.model";
import { PenggunaInternalServices } from "../services/penggunaInternal.service";
import { AuthRequest } from "../types/request.type";
import { ResponsePelangganType } from "../models/pelanggan.model";

// interface FifoResult {
//   batchId: number;
//   quantity: number;
//   hargaBeli: number;
//   subtotalHpp: number;
// }

export class TransactionControllers {
  // details
  static async details(params: {
    statusTransaction?: TRANSACTION_STATUS_TYPE;
    details: (Pick<
      ITransactionDetailType,
      "quantity" | "hargaJual" | "diskon"
    > & {
      produkId: number;
    })[];
  }) {
    const { details, statusTransaction } = params;

    const dataDetails: CreateTransactionDetailForServiceType[] = [];

    const notShouldCalculateHpp =
      statusTransaction === TRANSACTION_STATUS_TYPE.BOOKING ||
      statusTransaction === TRANSACTION_STATUS_TYPE.CART ||
      statusTransaction === TRANSACTION_STATUS_TYPE.CANCELLED ||
      statusTransaction === TRANSACTION_STATUS_TYPE.DRAFT;

    for (const item of details) {
      const produk = await ProdukServices.findById({
        id: item.produkId,
        withActive: true,
      });

      if (!produk) {
        throw new Error("Produk tidak ditemukan");
      }

      if (item.quantity <= 0) {
        throw new Error(`${produk.nama} quantity harus lebih dari 0.`);
      }

      // ==============================================
      // TOTAL HARGA
      // ==============================================

      const totalHarga = item.quantity * item.hargaJual;

      // ==============================================
      // SUBTOTAL
      // ==============================================

      const subtotal = totalHarga - item.diskon;

      // ==============================================
      // HPP & LABA
      // ==============================================

      let hpp = 0;

      let laba = subtotal;

      if (!notShouldCalculateHpp) {
        // ============================================
        // VALIDASI STOK
        // ============================================

        if (produk.stok < item.quantity) {
          throw new Error(`${produk.nama} stok tidak mencukupi.`);
        }

        // ============================================
        // HPP NON-FIFO
        //
        // HPP = quantity × hargaModalRataRata
        // ============================================

        const hargaModalRataRata = Number(produk.hargaModalRataRata);

        hpp = item.quantity * hargaModalRataRata;

        // ============================================
        // LABA
        // ============================================

        laba = subtotal - hpp;
      }

      // ==============================================
      // DATA DETAIL
      // ==============================================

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

    // ================================================
    // TOTAL DISKON
    // ================================================

    const totalDiskonAll = dataDetails.reduce(
      (total, item) => total + item.diskon,
      0,
    );

    // ================================================
    // TOTAL BAYAR
    // ================================================

    const totalBayarAll = dataDetails.reduce(
      (total, item) => total + item.subtotal,
      0,
    );

    // ================================================
    // TOTAL ITEM
    // ================================================

    const totalItem = dataDetails.reduce(
      (total, item) => total + item.quantity,
      0,
    );

    return {
      dataDetails,

      totalDiskonAll,

      totalBayarAll,

      totalItem,
    };
  }

  // create
  static async create(
    req: Request<{}, {}, CreateTransactionForRequestType>,
    res: Response<ResponseStructure<ResponseTransactionType | null>>,
    next: NextFunction,
  ) {
    try {
      const {
        id,
        details,
        metodePembayaran,
        pelangganId,
        diBayar,
        kasirId,
        status,
        kembalian,
      } = req.body;

      // ==============================================
      // CHECK EXISTING TRANSACTION
      // ==============================================

      if (id) {
        const existing = await TransactionServices.checkExistingById(id);

        if (!existing) {
          return ResponseResult.error(
            res,
            404,
            "Data transaksi tidak tersedia",
            ["not_existing_transaction"],
          );
        }
      }

      // ==============================================
      // CHECK PELANGGAN
      // ==============================================

      const pelanggan = await PelangganServices.findById(pelangganId);

      if (!pelanggan) {
        return ResponseResult.error(res, 400, "Pelanggan tidak ditemukan");
      }

      // ==============================================
      // CHECK KASIR
      // ==============================================

      const kasir = await PenggunaInternalServices.findById(kasirId);

      if (!kasir) {
        return ResponseResult.error(res, 400, "Kasir tidak ditemukan");
      }

      // ==============================================
      // CALCULATE TRANSACTION DETAILS
      //
      // NON-FIFO:
      // HPP menggunakan Produk.hargaModalRataRata
      // ==============================================

      const transactionDetails = await TransactionControllers.details({
        details,
        statusTransaction: status,
      });

      const { dataDetails, totalDiskonAll, totalBayarAll, totalItem } =
        transactionDetails;

      // ==============================================
      // NOMOR TRANSAKSI
      // ==============================================

      const getLastNumber =
        await TransactionServices.findLastTodayTransaction();

      const nomorTransaksi = getLastNumber
        ? String(getLastNumber.lastNumber + 1).padStart(4, "0")
        : "0001";

      // ==============================================
      // PAYMENT
      // ==============================================

      const payment =
        diBayar > 0 && metodePembayaran !== PAYMENT_METHOD_TYPE.TEMPO
          ? {
              metodePembayaran,

              dibayar: diBayar,

              kembalian,
            }
          : undefined;

      // ==============================================
      // CREATE TRANSACTION
      // ==============================================

      const service = await TransactionServices.create({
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

          payment,
        },
      });

      if (!service) {
        return ResponseResult.error(res, 400, "Gagal membuat transaksi");
      }

      // ==============================================
      // CHECK STOCK NOTIFICATION
      // ==============================================

      const shouldUpdateStock = service.status !== TRANSACTION_STATUS_TYPE.CART;

      const dataNotifikasiProduk: (PushNotifikasiProdukType & {
        jenisNotifikasiProduk: JENIS_NOTIFIKASI_PRODUK_TYPE;
      })[] = [];

      if (shouldUpdateStock) {
        for (const item of service.details) {
          const produk = await ProdukServices.findById({
            id: item.produk.id,
          });

          if (!produk) continue;

          const generate = generateJenisNotifikasiProduk({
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

      // ==============================================
      // PUSH NOTIFICATION
      // ==============================================

      if (dataNotifikasiProduk.length > 0) {
        await NotifikasiProdukServices.pushNotifikasiAfterCheck(
          dataNotifikasiProduk,
        );
      }

      // ==============================================
      // RESPONSE
      // ==============================================

      return ResponseResult.success<ResponseTransactionType | null>(
        service,
        res,
        201,
        "success create",
      );
    } catch (error) {
      next(error);
    }
  }

  static async findTransaksiDraft(
    _req: Request,
    res: Response<ResponseStructure<ResponseTransaksiDraftType | null>>,
    next: NextFunction,
  ) {
    try {
      // call service
      const service = await TransactionServices.findTransaksiDraft();

      // response
      return ResponseResult.success<ResponseTransaksiDraftType | null>(
        service,
        res,
      );
    } catch (error) {
      next(error);
    }
  }

  // find draft cart by id
  static async findTransaksiDraftCartById(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseTransaksiDraftType | null>,
      { validatedParams: { id: number } }
    >,
    next: NextFunction,
  ) {
    try {
      const id = res.locals.validatedParams.id;

      // call service
      const service = await TransactionServices.findTransaksiDraftCartById({
        id,
      });

      // response
      return ResponseResult.success<ResponseTransaksiDraftType | null>(
        service,
        res,
      );
    } catch (error) {
      next(error);
    }
  }

  // find transaction complate for update by id
  static async findTransactionComplateForUpdateById(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseTransaksiDraftType | null>,
      { validatedParams: { id: number } }
    >,
    next: NextFunction,
  ) {
    try {
      const id = res.locals.validatedParams.id;

      // call service
      const service = await TransactionServices.findTransaksiComplateById({
        id,
      });

      // response
      return ResponseResult.success<ResponseTransaksiDraftType | null>(
        service,
        res,
      );
    } catch (error) {
      next(error);
    }
  }

  // =========================================================
  // PILIH PELANGGAN
  // =========================================================

  static async pilihPelanggan(
    req: AuthRequest<{}, {}, { pelangganId: number; transactionId?: number }>,
    res: Response<ResponseStructure<ResponsePilihPelangganType | null>>,
    next: NextFunction,
  ) {
    try {
      // get body
      const { pelangganId } = req.body;

      // find pelanggan
      const pelanggan = await PelangganServices.findById(pelangganId);

      // check
      if (!pelanggan) {
        return ResponseResult.error(res, 400, "Pelanggan tidak ditemukan");
      }

      /*
       * Sesuaikan dengan middleware auth yang kamu gunakan.
       * Misalnya req.user.id adalah kasir yang sedang login.
       */
      const kasirId = req.data?.id;

      // check kasir id
      if (!kasirId) {
        return ResponseResult.error(res, 400, "Kasir tidak ditemukan");
      }

      let result: ResponsePilihPelangganType | null = null;

      if (!req.body.transactionId) {
        // find transaksi draft
        const findTransaksiDraft =
          await TransactionServices.findTransaksiDraft();

        if (findTransaksiDraft) {
          result = await TransactionServices.updatePilihPelanggan({
            pelangganId,
            transactionId: findTransaksiDraft.id,
          });
        } else {
          result = await TransactionServices.pilihPelanggan({
            pelangganId,
            kasirId,
          });
        }
      }

      if (req.body.transactionId) {
        result = await TransactionServices.updatePilihPelanggan({
          transactionId: req.body.transactionId,
          pelangganId,
        });
      }

      if (!result) {
        return ResponseResult.error(res, 400, "Gagal membuat transaksi");
      }

      return ResponseResult.success<ResponsePilihPelangganType | null>(
        result,
        res,
      );
    } catch (error) {
      next(error);
    }
  }

  // create and choose pelanggan
  static async createAndChoosePelanggan(
    req: AuthRequest<
      {},
      {},
      { pelangganId: number; nama: string; transactionId: number }
    >,
    res: Response<ResponseStructure<ResponsePilihPelangganType | null>>,
    next: NextFunction,
  ) {
    try {
      const { pelangganId: pelangganOld, nama, transactionId } = req.body;

      const kasirId = req?.data?.id; // sesuaikan dengan struktur AuthRequest kamu

      // check kasir id
      if (!kasirId) {
        return ResponseResult.error(res, 400, "Kasir tidak ditemukan");
      }

      if (nama.toLowerCase().trim() === "tanpa nama")
        return ResponseResult.successNoContent(res);

      const pelanggan: ResponsePelangganType | null =
        await PelangganServices.create({ nama });

      if (!pelanggan) {
        return ResponseResult.error(res, 400, "Gagal membuat pelanggan");
      }

      // setelah dapat pelanggan, langsung jalankan pilihPelanggan
      const result = await TransactionServices.updatePilihPelanggan({
        pelangganId: pelanggan.id,
        transactionId,
      });

      if (!result) {
        return ResponseResult.error(res, 400, "Gagal membuat transaksi");
      }

      // get count
      const countTransaction = await PelangganServices.getCoundTransaction({
        pelangganId: pelangganOld,
      });

      if (countTransaction === 0) {
        // delete customer
        await PelangganServices.delete(pelangganOld);
      }

      return ResponseResult.success<ResponsePilihPelangganType | null>(
        result,
        res,
      );
    } catch (error) {
      next(error);
    }
  }

  // =========================================================
  // UPDATE PELANGGAN PADA CART
  // =========================================================

  static async updatePilihPelanggan(
    req: Request<{ pelangganId: string }>,
    res: Response<
      ResponseStructure<ResponsePilihPelangganType | null>,
      { validatedParams: { id: number } }
    >,
    next: NextFunction,
  ) {
    try {
      // get transaction id
      const transactionId = res.locals.validatedParams.id;

      // get pelanggan id
      const pelangganId = Number(req.body.pelangganId);

      // pelanggan id
      const findPelanggan = await PelangganServices.findById(pelangganId);

      // check
      if (!findPelanggan) {
        return ResponseResult.error(res, 400, "Pelanggan tidak ditemukan");
      }

      const result = await TransactionServices.updatePilihPelanggan({
        transactionId,
        pelangganId,
      });

      if (!result) {
        return ResponseResult.error(res, 400, "Gagal mengubah pelanggan");
      }

      return ResponseResult.success<ResponsePilihPelangganType | null>(
        result,
        res,
      );
    } catch (error) {
      next(error);
    }
  }

  // =========================================================
  // TAMBAH PRODUK
  // =========================================================

  static async tambahProdukDetail(
    req: Request<
      {},
      {},
      Omit<TambahProdukDetailForReqeustType, "transactionId">
    >,
    res: Response<ResponseStructure<ResponseProdukDetailType | null>>,
    next: NextFunction,
  ) {
    try {
      const { detail } = req.body;

      // find transsaction draft
      const transaction = await TransactionServices.findTransaksiDraft();

      // check
      if (!transaction) {
        return ResponseResult.error(res, 400, "Silahkan pilih pelanggan");
      }

      // calculated
      const calculated = await TransactionControllers.details({
        statusTransaction: TRANSACTION_STATUS_TYPE.DRAFT,
        details: [
          {
            produkId: Number(detail.produkId),
            quantity: Number(detail.quantity),
            hargaJual: Number(detail.hargaJual),
            diskon: Number(detail.diskon ?? 0),
          },
        ],
      });

      const dataDetail = calculated.dataDetails[0];

      /*
       * Simpan hasil kalkulasi ke service.
       *
       * Service tidak perlu percaya hasil perhitungan
       * dari frontend.
       */
      const result = await TransactionServices.tambahProdukDetail({
        transactionId: transaction.id,
        detail: dataDetail,
      });

      if (!result) {
        return ResponseResult.error(res, 400, "Produk gagal ditambahkan");
      }

      return ResponseResult.success<ResponseProdukDetailType | null>(
        result,
        res,
      );
    } catch (error) {
      next(error);
    }
  }

  // tambah produk detail by transaction id
  static async tambahProdukByTransactionId(
    req: Request<
      {},
      {},
      Omit<TambahProdukDetailForReqeustType, "transactionId">
    >,
    res: Response<
      ResponseStructure<ResponseProdukDetailType | null>,
      {
        validatedParams: { id: number };
      }
    >,
    next: NextFunction,
  ) {
    try {
      const { detail } = req.body;

      // get id
      const { id } = res.locals.validatedParams;

      // calculated
      const calculated = await TransactionControllers.details({
        statusTransaction: TRANSACTION_STATUS_TYPE.COMPLETED,
        details: [
          {
            produkId: Number(detail.produkId),
            quantity: Number(detail.quantity),
            hargaJual: Number(detail.hargaJual),
            diskon: Number(detail.diskon ?? 0),
          },
        ],
      });

      const dataDetail = calculated.dataDetails[0];

      /*
       * Simpan hasil kalkulasi ke service.
       *
       * Service tidak perlu percaya hasil perhitungan
       * dari frontend.
       */
      const result = await TransactionServices.tambahProdukDetail({
        transactionId: id,
        detail: dataDetail,
      });

      if (!result) {
        return ResponseResult.error(res, 400, "Produk gagal ditambahkan");
      }

      return ResponseResult.success<ResponseProdukDetailType | null>(
        result,
        res,
      );
    } catch (error) {
      next(error);
    }
  }

  // =========================================================
  // UPDATE PRODUK DETAIL
  // =========================================================

  static async updateProdukDetail(
    req: Request<{}, {}, UpdateProdukDetail>,
    res: Response<
      ResponseStructure<ResponseProdukDetailType | null>,
      { validatedParams: { detailId: number } }
    >,
    next: NextFunction,
  ) {
    try {
      const detailId = res.locals.validatedParams.detailId;

      const { qty, hargaJual, diskon } = req.body;

      const result = await TransactionServices.updateProdukDetail({
        detailId,
        req: {
          ...(qty !== undefined && {
            qty: Number(qty),
          }),
          ...(hargaJual !== undefined && {
            hargaJual: Number(hargaJual),
          }),
          ...(diskon !== undefined && {
            diskon: Number(diskon),
          }),
        },
      });

      if (!result) {
        return ResponseResult.error(res, 400, "Produk gagal diubah");
      }

      return ResponseResult.success<ResponseProdukDetailType | null>(
        result,
        res,
      );
    } catch (error) {
      next(error);
    }
  }

  // =========================================================
  // HAPUS PRODUK DETAIL
  // =========================================================

  static async deleteProdukDetail(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseProdukDetailType | null>,
      { validatedParams: { detailId: number } }
    >,
    next: NextFunction,
  ) {
    try {
      // get id
      const { detailId } = res.locals.validatedParams;

      const result = await TransactionServices.deleteProdukDetail(detailId);

      if (!result) {
        return ResponseResult.error(res, 400, "Produk gagal dihapus");
      }

      return ResponseResult.success<ResponseProdukDetailType | null>(
        result,
        res,
      );
    } catch (error) {
      next(error);
    }
  }

  // =========================================================
  // HAPUS ALL PRODUK DETAIL
  // =========================================================

  static async deleteAllProdukDetail(
    _req: Request,
    res: Response<ResponseStructure<null>, { validatedParams: { id: number } }>,
    next: NextFunction,
  ) {
    try {
      // get id
      const { id } = res.locals.validatedParams;

      // get transaction id
      const findTransaction = await TransactionServices.findById(id);

      // check
      if (!findTransaction)
        return ResponseResult.error(res, 404, "Transaksi tidak ditemukan");

      const result = await TransactionServices.deleteAllProdukDetail(
        findTransaction.id,
      );

      if (!result) {
        return ResponseResult.error(res, 400, "Produk gagal dihapus");
      }

      return ResponseResult.success<null>(null, res);
    } catch (error) {
      next(error);
    }
  }

  // find all
  static async findAllByPelanggan(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseRiwayatTransaksiPelangganType | null>,
      {
        validatedParams: { pelangganId: number };
        validatedQuery: PaginationType & {
          startDate?: string;
          endDate?: string;
          metodePembayaran?: Lowercase<PAYMENT_METHOD_TYPE>;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      // get query
      const {
        limit,
        page,
        search,
        sort,
        startDate,
        endDate,
        metodePembayaran,
      } = res.locals.validatedQuery;

      // get id
      const { pelangganId } = res.locals.validatedParams;

      // check existing transaction by pelanggan id
      const checkTransaction =
        await TransactionServices.checkExistingByPelangganId({ pelangganId });

      if (!checkTransaction) {
        const pelanggan = await PelangganServices.findById(pelangganId);

        // check pelanggan
        if (!pelanggan)
          return ResponseResult.error(res, 400, "pelanggan tidak ditemukan");

        return ResponseResult.success<ResponseRiwayatTransaksiPelangganType>(
          { data: { pelanggan } },
          res,
          200,
          "transaksi tidak ditemukan",
        );
      }

      // start date time
      const { startDate: startDateTime, endDate: endDateTime } =
        formatRangeDate({ startDate, endDate });

      // call service
      const service = await TransactionServices.findAllByPelanggan({
        pelangganId,
        query: {
          limit,
          page,
          search,
          sort,
          startDate: startDateTime,
          endDate: endDateTime,
          metodePembayaran:
            metodePembayaran?.toUpperCase() as PAYMENT_METHOD_TYPE,
        },
      });

      // check service
      if (!service) {
        return ResponseResult.error(res, 400, "Gagal menampilkan transaksi");
      }

      // response
      return ResponseResult.success<ResponseRiwayatTransaksiPelangganType | null>(
        service,
        res,
      );
    } catch (error) {
      next(error);
    }
  }

  // find by id
  static async findById(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseTransactionType | null>,
      { validatedParams: { id: number } }
    >,
    next: NextFunction,
  ) {
    try {
      // get id
      const { id } = res.locals.validatedParams;

      // call service
      const service = await TransactionServices.findById(id);

      // check service
      if (!service) {
        return ResponseResult.error(res, 400, "Data transaksi tidak ditemukan");
      }

      // response
      return ResponseResult.success(service, res);
    } catch (error) {
      next(error);
    }
  }

  // riwayat transaksi
  static async findRiwayatTransaksi(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseRiwayatTransactionType | null>,
      {
        validatedQuery: PaginationType & {
          startDate?: string;
          endDate?: string;
          metodePembayaran?: Lowercase<PAYMENT_METHOD_TYPE>;
          statusTempo?: Lowercase<TEMPO_STATUS_TYPE>;
          statusTransaction?: Lowercase<
            Exclude<TRANSACTION_STATUS_TYPE, "CART">
          >;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      // get query
      const {
        startDate,
        endDate,
        metodePembayaran,
        limit,
        page,
        search,
        sort,
      } = res.locals.validatedQuery;

      const { startDate: startDateTime, endDate: endDateTime } =
        formatRangeDate({ startDate, endDate });

      // call service
      const service = await TransactionServices.findRiwayatTransaction({
        startDate: startDateTime,
        endDate: endDateTime,
        limit,
        page,
        search,
        sort,
        metodePembayaran:
          metodePembayaran?.toUpperCase() as PAYMENT_METHOD_TYPE,
      });

      // response
      return ResponseResult.success<ResponseRiwayatTransactionType | null>(
        service,
        res,
      );
    } catch (error) {
      next(error);
    }
  }

  // riwayat transaksi booking
  static async findRiwayatTransaksiBooking(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseTransaksiBookingWithPelangganWithMetaType | null>,
      {
        validatedQuery: PaginationType;
      }
    >,
    next: NextFunction,
  ) {
    try {
      // get query
      const { limit, page, search, sort } = res.locals.validatedQuery;

      // call service
      const service = await TransactionServices.findBookingWithPelanggan({
        limit,
        page,
        search,
        sort,
      });

      // response
      return ResponseResult.success<ResponseTransaksiBookingWithPelangganWithMetaType | null>(
        service,
        res,
      );
    } catch (error) {
      next(error);
    }
  }

  // statsitik
  static async statistikBookingAll(
    _req: Request,
    res: Response<ResponseStructure<ResponseStatistikBookingType | null>>,
    next: NextFunction,
  ) {
    try {
      const service = await TransactionServices.statistikTransaksiBooking({});

      return ResponseResult.success<ResponseStatistikBookingType | null>(
        service,
        res,
      );
    } catch (error) {
      next(error);
    }
  }

  // statsitik pelanggan
  static async statistikBookingByPelanggan(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseStatistikBookingType | null>,
      {
        validatedParams: {
          pelangganId: number;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      // get params
      const { pelangganId } = res.locals.validatedParams;

      // find pelanggan
      const findPelanggan = await PelangganServices.findById(pelangganId);

      // check
      if (!findPelanggan)
        return ResponseResult.error(res, 400, "pelanggan tidak ditemukan");

      const service = await TransactionServices.statistikTransaksiBooking({
        pelangganId,
      });

      if (!service)
        return ResponseResult.error(res, 400, "Pelanggan tidak ditemukan");

      return ResponseResult.success<ResponseStatistikBookingType | null>(
        {
          ...service,
          pelanggan: {
            id: findPelanggan.id,
            nama: findPelanggan.nama,
            noWa: findPelanggan.noWa,
            isActive: findPelanggan.isActive,
          },
        },
        res,
      );
    } catch (error) {
      next(error);
    }
  }

  // find all
  static async findTransacionBookingByPelanggan(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseTransaksiBookingByPelangganType | null>,
      {
        validatedParams: { pelangganId: number };
        validatedQuery: PaginationType & {
          startDate?: string;
          endDate?: string;
          metodePembayaran?: Lowercase<PAYMENT_METHOD_TYPE>;
          statusTempo?: Lowercase<TEMPO_STATUS_TYPE>;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      // get query
      const {
        limit,
        page,
        search,
        sort,
        startDate,
        endDate,
        statusTempo,
        metodePembayaran,
      } = res.locals.validatedQuery;

      // get id
      const { pelangganId } = res.locals.validatedParams;

      const { startDate: startDateTime, endDate: endDateTime } =
        formatRangeDate({ startDate, endDate });

      // call service
      const service =
        await TransactionServices.findRiwayatTransaksiBookingByPelanggan({
          pelangganId,
          query: {
            limit,
            page,
            search,
            sort,
            startDate: startDateTime,
            endDate: endDateTime,
            metodePembayaran:
              metodePembayaran?.toUpperCase() as PAYMENT_METHOD_TYPE,
            statusTempo: statusTempo?.toUpperCase() as TEMPO_STATUS_TYPE,
          },
        });

      // check service
      if (!service) {
        return ResponseResult.error(res, 400, "Gagal menampilkan transaksi");
      }

      // response
      return ResponseResult.success<ResponseTransaksiBookingByPelangganType | null>(
        service,
        res,
      );
    } catch (error) {
      next(error);
    }
  }

  // statistik kebutuhan barang booking
  static async kebutuhanBarang(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseStatistikKebutuhanBarang[] | null>,
      { validatedQuery: { transactionId?: number } }
    >,
    next: NextFunction,
  ) {
    try {
      // get query
      const { transactionId } = res.locals.validatedQuery;

      // call service
      const service = await TransactionServices.kebutuhanBarang(transactionId);

      // response
      return ResponseResult.success<ResponseStatistikKebutuhanBarang[] | null>(
        service,
        res,
      );
    } catch (error) {
      next(error);
    }
  }

  static async findDetailForReturBarang(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseForReturBarang | null>,
      { validatedParams: { id: number } }
    >,
    next: NextFunction,
  ) {
    try {
      // get query
      const { id } = res.locals.validatedParams;

      // call service
      const service = await TransactionServices.findDetailForReturBarang(id);

      // response
      return ResponseResult.success<ResponseForReturBarang | null>(
        service,
        res,
      );
    } catch (error) {
      next(error);
    }
  }

  // update metode pembayaran
  static async updateMetodePembayaran(
    req: Request<{}, {}, { metodePembayaran: PAYMENT_METHOD_TYPE }>,
    res: Response<
      ResponseStructure<{
        transactionId: number;
        metodePembayaran: PAYMENT_METHOD_TYPE;
      } | null>,
      { validatedParams: { id: number } }
    >,
    next: NextFunction,
  ) {
    try {
      // get transaction id
      const transactionId = res.locals.validatedParams.id;

      const { metodePembayaran } = req.body;

      const result = await TransactionServices.updateMetodePembayaran({
        transactionId,
        metodePembayaran,
      });

      if (!result) {
        return ResponseResult.error(res, 400, "Gagal mengubah pelanggan");
      }

      return ResponseResult.success<{
        transactionId: number;
        metodePembayaran: PAYMENT_METHOD_TYPE;
      } | null>(result, res);
    } catch (error) {
      next(error);
    }
  }

  static async updateOngkir(
    req: Request<{}, {}, { ongkir: number }>,
    res: Response<
      ResponseStructure<{
        transactionId: number;
        ongkir: number;
      } | null>,
      { validatedParams: { id: number } }
    >,
    next: NextFunction,
  ) {
    try {
      // get transaction id
      const transactionId = res.locals.validatedParams.id;

      const { ongkir } = req.body;

      const result = await TransactionServices.updateOngkir({
        transactionId,
        ongkir,
      });

      if (!result) {
        return ResponseResult.error(res, 400, "Gagal mengubah ongkir");
      }

      return ResponseResult.success<{
        transactionId: number;
        ongkir: number;
      } | null>(result, res);
    } catch (error) {
      next(error);
    }
  }

  // update pembayaran
  static async updatePembayaran(
    req: Request<{}, {}, UpdatePembayaran>,
    res: Response<
      ResponseStructure<{
        nominal: number;
      } | null>,
      { validatedParams: { id: number } }
    >,
    next: NextFunction,
  ) {
    try {
      // get transaction id
      const transactionId = res.locals.validatedParams.id;

      const { nominal } = req.body;

      const result = await TransactionServices.updatePembayaran({
        transactionId,
        nominal,
      });

      if (!result) {
        return ResponseResult.error(res, 400, "Gagal mengubah ongkir");
      }

      return ResponseResult.success<{
        nominal: number;
      } | null>(result, res);
    } catch (error) {
      next(error);
    }
  }

  // cancel transaction
  static async cancelTransaction(
    _req: Request,
    res: Response<
      ResponseStructure<{ id: number; status: TRANSACTION_STATUS_TYPE } | null>,
      { validatedParams: { id: number } }
    >,
    next: NextFunction,
  ) {
    try {
      // get transaction id
      const { id } = res.locals.validatedParams;

      const result = await TransactionServices.cancelTransaction({
        id,
      });

      if (!result) {
        return ResponseResult.error(res, 400, "Gagal mengubah ongkir");
      }

      return ResponseResult.success<{
        id: number;
        status: TRANSACTION_STATUS_TYPE;
      } | null>(result, res);
    } catch (error) {
      next(error);
    }
  }

  static async cancelUpdatePembayaran(
    _req: Request,
    res: Response<
      ResponseStructure<{ success: boolean } | null>,
      {
        validatedParams: { id: number };
      }
    >,
    next: NextFunction,
  ) {
    try {
      // get params
      const { id: transactionId } = res.locals.validatedParams;

      // cancel update pembayaran
      const service = await TransactionServices.cancelUpdatePembayaran({
        transactionId,
      });

      return ResponseResult.success(service, res);
    } catch (error) {
      next(error);
    }
  }
}
