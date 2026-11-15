import { NextFunction, Request, Response } from "express";
import {
  AppError,
  ResponseResult,
  ResponseStructure,
} from "../types/response.type";
import {
  RequestCreateTransactionType,
  RequestAddTransactionDetailType,
  RequestUpdateTransactionDetailType,
  RequestUpdateTransactionPaymentType,
  ResponseTransactionForReturType,
  ResponsePilihPelangganType,
  ResponseRiwayatTransactionType,
  ResponseRiwayatTransaksiPelangganType,
  ResponseStatistikBookingType,
  ResponseStatistikKebutuhanBarangType,
  ResponseTransactionType,
  ResponseTransaksiBookingByPelangganType,
  ResponseTransaksiBookingWithPelangganWithMetaType,
  ResponseTransaksiDraftType,
  ResponseTransactionDetailType,
  RequestUpdateUangMukaBookingType,
  ResponseUpdateUangMukaBookingType,
} from "../models/transaction.model";
import { PelangganServices } from "../services/pelanggan.service";
import { TransactionServices } from "../services/transaction.service";
import {
  ServiceCreateTransactionDetailType,
  ITransactionDetailType,
} from "../models/transactionDetail.model";
import { ProdukServices } from "../services/produk.service";
import { NotifikasiProdukServices } from "../services/notifikasiProduk.service";
import { ServicePushNotifikasiProdukType } from "../models/notifikasiProduk.model";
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

export class TransactionControllers {
  // PERHITUNGAN DETAIL TRANSAKSI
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

    const dataDetails: ServiceCreateTransactionDetailType[] = [];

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
        throw new Error(`Jumlah produk ${produk.nama} harus lebih dari 0`);
      }

      const totalHarga = item.quantity * item.hargaJual;
      const subtotal = totalHarga - item.diskon;

      let hpp = 0;
      let laba = subtotal;

      if (!notShouldCalculateHpp) {
        if (produk.stok < item.quantity) {
          throw new AppError(
            `Stok produk ${produk.nama} tidak mencukupi`,
            400,
            ["stock_not_enough"],
          );
        }

        const hargaModalRataRata = Number(produk.hargaModalRataRata);

        hpp = item.quantity * hargaModalRataRata;
        laba = subtotal - hpp;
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

    const totalDiskonAll = dataDetails.reduce(
      (total, item) => total + item.diskon,
      0,
    );

    const totalBayarAll = dataDetails.reduce(
      (total, item) => total + item.subtotal,
      0,
    );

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

  // CREATE TRANSACTION
  static async create(
    req: Request<{}, {}, RequestCreateTransactionType>,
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

      // Validasi transaksi jika ID tersedia
      if (id) {
        const existing = await TransactionServices.checkExistingById(id);

        if (!existing) {
          return ResponseResult.error(
            res,
            404,
            "Data transaksi tidak ditemukan",
            ["not_existing_transaction"],
          );
        }
      }

      // Validasi pelanggan
      const pelanggan = await PelangganServices.findById(pelangganId);

      if (!pelanggan) {
        return ResponseResult.error(res, 400, "Pelanggan tidak ditemukan");
      }

      // Validasi kasir
      const kasir = await PenggunaInternalServices.findById(kasirId);

      if (!kasir) {
        return ResponseResult.error(res, 400, "Kasir tidak ditemukan");
      }

      // Hitung detail transaksi
      const transactionDetails = await TransactionControllers.details({
        details,
        statusTransaction: status,
      });

      const { dataDetails, totalDiskonAll, totalBayarAll, totalItem } =
        transactionDetails;

      // Buat nomor transaksi
      const getLastNumber =
        await TransactionServices.findLastTodayTransaction();

      const nomorTransaksi = getLastNumber
        ? String(getLastNumber.lastNumber + 1).padStart(4, "0")
        : "0001";

      // Siapkan pembayaran
      const payment =
        diBayar > 0 && metodePembayaran !== PAYMENT_METHOD_TYPE.TEMPO
          ? {
              metodePembayaran,
              dibayar: diBayar,
              kembalian,
            }
          : undefined;

      // Buat transaksi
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
          bookingDiBayarLunas: diBayar <= 0 ? true : false,
        },
      });

      if (!service) {
        return ResponseResult.error(res, 400, "Gagal membuat transaksi");
      }

      // Periksa stok untuk notifikasi produk
      const shouldUpdateStock = service.status !== TRANSACTION_STATUS_TYPE.CART;

      const dataNotifikasiProduk: (ServicePushNotifikasiProdukType & {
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

      // Kirim notifikasi produk
      if (dataNotifikasiProduk.length > 0) {
        await NotifikasiProdukServices.pushNotifikasiAfterCheck(
          dataNotifikasiProduk,
        );
      }

      return ResponseResult.success<ResponseTransactionType | null>(
        service,
        res,
        201,
        "Transaksi berhasil dibuat",
      );
    } catch (error) {
      next(error);
    }
  }

  // FIND TRANSAKSI DRAFT
  static async findTransaksiDraft(
    _req: Request,
    res: Response<ResponseStructure<ResponseTransaksiDraftType | null>>,
    next: NextFunction,
  ) {
    try {
      const service = await TransactionServices.findTransaksiDraftOrBooking(
        TRANSACTION_STATUS_TYPE.DRAFT,
      );

      return ResponseResult.success<ResponseTransaksiDraftType | null>(
        service,
        res,
      );
    } catch (error) {
      next(error);
    }
  }

  // FIND TRANSAKSI DRAFT CART BY ID
  static async findTransaksiDraftCartById(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseTransaksiDraftType | null>,
      {
        validatedParams: {
          id: number;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      const { id } = res.locals.validatedParams;

      const service = await TransactionServices.findTransaksiDraftCartById({
        id,
      });

      return ResponseResult.success<ResponseTransaksiDraftType | null>(
        service,
        res,
      );
    } catch (error) {
      next(error);
    }
  }

  // FIND TRANSAKSI SELESAI UNTUK DIPERBARUI
  static async findTransactionComplateForUpdateById(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseTransaksiDraftType | null>,
      {
        validatedParams: {
          id: number;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      const { id } = res.locals.validatedParams;

      const service = await TransactionServices.findTransaksiComplateById({
        id,
      });

      return ResponseResult.success<ResponseTransaksiDraftType | null>(
        service,
        res,
      );
    } catch (error) {
      next(error);
    }
  }

  // PILIH PELANGGAN
  static async pilihPelanggan(
    req: AuthRequest<
      {},
      {},
      {
        pelangganId: number;
        transactionId?: number;
      }
    >,
    res: Response<ResponseStructure<ResponsePilihPelangganType | null>>,
    next: NextFunction,
  ) {
    try {
      const { pelangganId, transactionId } = req.body;

      const pelanggan = await PelangganServices.findById(pelangganId);

      if (!pelanggan) {
        return ResponseResult.error(res, 400, "Pelanggan tidak ditemukan");
      }

      const kasirId = req.data?.id;

      if (!kasirId) {
        return ResponseResult.error(res, 400, "Kasir tidak ditemukan");
      }

      let result: ResponsePilihPelangganType | null = null;

      if (!transactionId) {
        const findTransaksiDraft =
          await TransactionServices.findTransaksiDraftOrBooking(
            TRANSACTION_STATUS_TYPE.DRAFT,
          );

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

      if (transactionId) {
        result = await TransactionServices.updatePilihPelanggan({
          transactionId,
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

  // BUAT DAN PILIH PELANGGAN
  static async createAndChoosePelanggan(
    req: AuthRequest<
      {},
      {},
      {
        pelangganId: number;
        nama: string;
        transactionId: number;
      }
    >,
    res: Response<ResponseStructure<ResponsePilihPelangganType | null>>,
    next: NextFunction,
  ) {
    try {
      const { pelangganId: pelangganOld, nama, transactionId } = req.body;

      const kasirId = req.data?.id;

      if (!kasirId) {
        return ResponseResult.error(res, 400, "Kasir tidak ditemukan");
      }

      if (nama.toLowerCase().trim() === "tanpa nama") {
        return ResponseResult.successNoContent(res);
      }

      const pelanggan: ResponsePelangganType | null =
        await PelangganServices.create({ nama });

      if (!pelanggan) {
        return ResponseResult.error(res, 400, "Gagal membuat pelanggan");
      }

      const result = await TransactionServices.updatePilihPelanggan({
        pelangganId: pelanggan.id,
        transactionId,
      });

      if (!result) {
        return ResponseResult.error(res, 400, "Gagal membuat transaksi");
      }

      const countTransaction = await PelangganServices.getCoundTransaction({
        pelangganId: pelangganOld,
      });

      if (countTransaction === 0) {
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

  // UPDATE PELANGGAN PADA CART
  static async updatePilihPelanggan(
    req: Request<{}, {}, { pelangganId: number }>,
    res: Response<
      ResponseStructure<ResponsePilihPelangganType | null>,
      {
        validatedParams: {
          id: number;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      const transactionId = res.locals.validatedParams.id;
      const pelangganId = Number(req.body.pelangganId);

      const findPelanggan = await PelangganServices.findById(pelangganId);

      if (!findPelanggan) {
        return ResponseResult.error(res, 400, "Pelanggan tidak ditemukan");
      }

      const result = await TransactionServices.updatePilihPelanggan({
        transactionId,
        pelangganId,
      });

      if (!result) {
        return ResponseResult.error(res, 400, "Gagal memperbarui pelanggan");
      }

      return ResponseResult.success<ResponsePilihPelangganType | null>(
        result,
        res,
      );
    } catch (error) {
      next(error);
    }
  }

  // TAMBAH PRODUK KE DRAFT
  static async tambahProdukDetail(
    req: Request<
      {},
      {},
      Omit<RequestAddTransactionDetailType, "transactionId">
    >,
    res: Response<ResponseStructure<ResponseTransactionDetailType | null>>,
    next: NextFunction,
  ) {
    try {
      const { detail } = req.body;

      const transaction = await TransactionServices.findTransaksiDraftOrBooking(
        TRANSACTION_STATUS_TYPE.DRAFT,
      );

      if (!transaction) {
        return ResponseResult.error(
          res,
          400,
          "Silakan pilih pelanggan terlebih dahulu",
        );
      }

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

      const result = await TransactionServices.tambahProdukDetail({
        transactionId: transaction.id,
        detail: dataDetail,
      });

      if (!result) {
        return ResponseResult.error(res, 400, "Gagal menambahkan produk");
      }

      return ResponseResult.success<ResponseTransactionDetailType | null>(
        result,
        res,
      );
    } catch (error) {
      next(error);
    }
  }

  // TAMBAH PRODUK BERDASARKAN ID TRANSAKSI
  static async tambahProdukByTransactionId(
    req: Request<
      {},
      {},
      Omit<RequestAddTransactionDetailType, "transactionId">
    >,
    res: Response<
      ResponseStructure<ResponseTransactionDetailType | null>,
      {
        validatedParams: {
          id: number;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      const { detail, fromUpdateBooking } = req.body;
      const { id } = res.locals.validatedParams;

      const calculated = await TransactionControllers.details({
        statusTransaction: fromUpdateBooking
          ? TRANSACTION_STATUS_TYPE.BOOKING
          : TRANSACTION_STATUS_TYPE.COMPLETED,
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

      const result = await TransactionServices.tambahProdukDetail({
        transactionId: id,
        detail: dataDetail,
      });

      if (!result) {
        return ResponseResult.error(res, 400, "Gagal menambahkan produk");
      }

      return ResponseResult.success<ResponseTransactionDetailType | null>(
        result,
        res,
      );
    } catch (error) {
      next(error);
    }
  }

  // UPDATE DETAIL PRODUK
  static async updateProdukDetail(
    req: Request<{}, {}, RequestUpdateTransactionDetailType>,
    res: Response<
      ResponseStructure<ResponseTransactionDetailType | null>,
      {
        validatedParams: {
          detailId: number;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      const { detailId } = res.locals.validatedParams;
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
        return ResponseResult.error(
          res,
          400,
          "Gagal memperbarui detail produk",
        );
      }

      return ResponseResult.success<ResponseTransactionDetailType | null>(
        result,
        res,
      );
    } catch (error) {
      next(error);
    }
  }

  // HAPUS DETAIL PRODUK
  static async deleteProdukDetail(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseTransactionDetailType | null>,
      {
        validatedParams: {
          detailId: number;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      const { detailId } = res.locals.validatedParams;

      const result = await TransactionServices.deleteProdukDetail(detailId);

      if (!result) {
        return ResponseResult.error(res, 400, "Gagal menghapus detail produk");
      }

      return ResponseResult.success<ResponseTransactionDetailType | null>(
        result,
        res,
      );
    } catch (error) {
      next(error);
    }
  }

  // HAPUS SEMUA DETAIL PRODUK
  static async deleteAllProdukDetail(
    _req: Request,
    res: Response<
      ResponseStructure<null>,
      {
        validatedParams: {
          id: number;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      const { id } = res.locals.validatedParams;

      const findTransaction = await TransactionServices.findById(id);

      if (!findTransaction) {
        return ResponseResult.error(res, 404, "Transaksi tidak ditemukan");
      }

      const result = await TransactionServices.deleteAllProdukDetail(
        findTransaction.id,
      );

      if (!result) {
        return ResponseResult.error(res, 400, "Gagal menghapus detail produk");
      }

      return ResponseResult.success<null>(null, res);
    } catch (error) {
      next(error);
    }
  }

  // RIWAYAT TRANSAKSI BERDASARKAN PELANGGAN
  static async findAllByPelanggan(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseRiwayatTransaksiPelangganType | null>,
      {
        validatedParams: {
          pelangganId: number;
        };
        validatedQuery: PaginationType & {
          metodePembayaran?: Lowercase<PAYMENT_METHOD_TYPE>;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      const { limit, page, search, sort, metodePembayaran } =
        res.locals.validatedQuery;

      const { pelangganId } = res.locals.validatedParams;

      const checkTransaction =
        await TransactionServices.checkExistingByPelangganId({
          pelangganId,
        });

      if (!checkTransaction) {
        const pelanggan = await PelangganServices.findById(pelangganId);

        if (!pelanggan) {
          return ResponseResult.error(res, 400, "Pelanggan tidak ditemukan");
        }

        return ResponseResult.success<ResponseRiwayatTransaksiPelangganType>(
          {
            data: {
              pelanggan,
            },
          },
          res,
          200,
          "Data transaksi tidak ditemukan",
        );
      }

      const service = await TransactionServices.findAllByPelanggan({
        pelangganId,
        query: {
          limit,
          page,
          search,
          sort,
          metodePembayaran:
            metodePembayaran?.toUpperCase() as PAYMENT_METHOD_TYPE,
        },
      });

      if (!service) {
        return ResponseResult.error(res, 400, "Gagal memuat data transaksi");
      }

      return ResponseResult.success<ResponseRiwayatTransaksiPelangganType | null>(
        service,
        res,
      );
    } catch (error) {
      next(error);
    }
  }

  // FIND TRANSAKSI BERDASARKAN ID
  static async findById(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseTransactionType | null>,
      {
        validatedParams: {
          id: number;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      const { id } = res.locals.validatedParams;

      const service = await TransactionServices.findById(id);

      if (!service) {
        return ResponseResult.error(res, 400, "Data transaksi tidak ditemukan");
      }

      return ResponseResult.success(service, res);
    } catch (error) {
      next(error);
    }
  }

  // RIWAYAT TRANSAKSI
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
        formatRangeDate({
          startDate,
          endDate,
        });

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

      return ResponseResult.success<ResponseRiwayatTransactionType | null>(
        service,
        res,
      );
    } catch (error) {
      next(error);
    }
  }

  // RIWAYAT TRANSAKSI BOOKING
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
      const { limit, page, search, sort } = res.locals.validatedQuery;

      const service = await TransactionServices.findBookingWithPelanggan({
        limit,
        page,
        search,
        sort,
      });

      return ResponseResult.success<ResponseTransaksiBookingWithPelangganWithMetaType | null>(
        service,
        res,
      );
    } catch (error) {
      next(error);
    }
  }

  // STATISTIK BOOKING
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

  // STATISTIK BOOKING BERDASARKAN PELANGGAN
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
      const { pelangganId } = res.locals.validatedParams;

      const findPelanggan = await PelangganServices.findById(pelangganId);

      if (!findPelanggan) {
        return ResponseResult.error(res, 400, "Pelanggan tidak ditemukan");
      }

      const service = await TransactionServices.statistikTransaksiBooking({
        pelangganId,
      });

      if (!service) {
        return ResponseResult.error(
          res,
          400,
          "Data statistik booking pelanggan tidak ditemukan",
        );
      }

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

  // TRANSAKSI BOOKING BERDASARKAN PELANGGAN
  static async findTransacionBookingByPelanggan(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseTransaksiBookingByPelangganType | null>,
      {
        validatedParams: {
          pelangganId: number;
        };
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

      const { pelangganId } = res.locals.validatedParams;

      const { startDate: startDateTime, endDate: endDateTime } =
        formatRangeDate({
          startDate,
          endDate,
        });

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

      if (!service) {
        return ResponseResult.error(res, 400, "Gagal memuat data transaksi");
      }

      return ResponseResult.success<ResponseTransaksiBookingByPelangganType | null>(
        service,
        res,
      );
    } catch (error) {
      next(error);
    }
  }

  // STATISTIK KEBUTUHAN BARANG BOOKING
  static async kebutuhanBarang(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseStatistikKebutuhanBarangType[] | null>,
      {
        validatedQuery: {
          transactionId?: number;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      const { transactionId } = res.locals.validatedQuery;

      const service = await TransactionServices.kebutuhanBarang(transactionId);

      return ResponseResult.success<
        ResponseStatistikKebutuhanBarangType[] | null
      >(service, res);
    } catch (error) {
      next(error);
    }
  }

  // DETAIL TRANSAKSI UNTUK RETUR BARANG
  static async findDetailForReturBarang(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseTransactionForReturType | null>,
      {
        validatedParams: {
          id: number;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      const { id } = res.locals.validatedParams;

      const service = await TransactionServices.findDetailForReturBarang(id);

      return ResponseResult.success<ResponseTransactionForReturType | null>(
        service,
        res,
      );
    } catch (error) {
      next(error);
    }
  }

  // UPDATE METODE PEMBAYARAN
  static async updateMetodePembayaran(
    req: Request<
      {},
      {},
      {
        metodePembayaran: PAYMENT_METHOD_TYPE;
      }
    >,
    res: Response<
      ResponseStructure<{
        transactionId: number;
        metodePembayaran: PAYMENT_METHOD_TYPE;
      } | null>,
      {
        validatedParams: {
          id: number;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      const transactionId = res.locals.validatedParams.id;
      const { metodePembayaran } = req.body;

      const result = await TransactionServices.updateMetodePembayaran({
        transactionId,
        metodePembayaran,
      });

      if (!result) {
        return ResponseResult.error(
          res,
          400,
          "Gagal memperbarui metode pembayaran",
        );
      }

      return ResponseResult.success<{
        transactionId: number;
        metodePembayaran: PAYMENT_METHOD_TYPE;
      } | null>(result, res);
    } catch (error) {
      next(error);
    }
  }

  // UPDATE ONGKIR
  static async updateOngkir(
    req: Request<{}, {}, { ongkir: number }>,
    res: Response<
      ResponseStructure<{
        transactionId: number;
        ongkir: number;
      } | null>,
      {
        validatedParams: {
          id: number;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      const transactionId = res.locals.validatedParams.id;
      const { ongkir } = req.body;

      const result = await TransactionServices.updateOngkir({
        transactionId,
        ongkir,
      });

      if (!result) {
        return ResponseResult.error(res, 400, "Gagal memperbarui ongkos kirim");
      }

      return ResponseResult.success<{
        transactionId: number;
        ongkir: number;
      } | null>(result, res);
    } catch (error) {
      next(error);
    }
  }

  // UPDATE PEMBAYARAN
  static async updatePembayaran(
    req: Request<{}, {}, RequestUpdateTransactionPaymentType>,
    res: Response<
      ResponseStructure<{
        nominal: number;
      } | null>,
      {
        validatedParams: {
          id: number;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      const transactionId = res.locals.validatedParams.id;
      const { nominal } = req.body;

      const result = await TransactionServices.updatePembayaran({
        transactionId,
        nominal,
      });

      if (!result) {
        return ResponseResult.error(res, 400, "Gagal memperbarui pembayaran");
      }

      return ResponseResult.success<{
        nominal: number;
      } | null>(result, res);
    } catch (error) {
      next(error);
    }
  }

  // BATALKAN TRANSAKSI
  static async cancelTransaction(
    _req: Request,
    res: Response<
      ResponseStructure<{
        id: number;
        status: TRANSACTION_STATUS_TYPE;
      } | null>,
      {
        validatedParams: {
          id: number;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      const { id } = res.locals.validatedParams;

      const result = await TransactionServices.cancelTransaction({
        id,
      });

      if (!result) {
        return ResponseResult.error(res, 400, "Gagal membatalkan transaksi");
      }

      return ResponseResult.success<{
        id: number;
        status: TRANSACTION_STATUS_TYPE;
      } | null>(result, res);
    } catch (error) {
      next(error);
    }
  }

  // BATALKAN PEMBARUAN PEMBAYARAN
  static async cancelUpdatePembayaran(
    _req: Request,
    res: Response<
      ResponseStructure<{
        success: boolean;
      } | null>,
      {
        validatedParams: {
          id: number;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      const { id: transactionId } = res.locals.validatedParams;

      const service = await TransactionServices.cancelUpdatePembayaran({
        transactionId,
      });

      return ResponseResult.success(service, res);
    } catch (error) {
      next(error);
    }
  }

  static async updateUangMukaBooking(
    req: Request<{}, {}, RequestUpdateUangMukaBookingType>,
    res: Response<
      ResponseStructure<ResponseUpdateUangMukaBookingType | null>,
      { validatedParams: { id: number } }
    >,
    next: NextFunction,
  ) {
    try {
      const { uangMuka, metodePembayaran } = req.body;

      const { id } = res.locals.validatedParams;

      const service = await TransactionServices.updateUangMukaBooking({
        transactionId: id,
        uangMuka,
        metodePembayaran,
      });

      return ResponseResult.success(service, res);
    } catch (error) {
      next(error);
    }
  }
}
