import { NextFunction, Request, Response } from "express";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import {
  CreateTransactionForRequestType,
  ResponseForReturBarang,
  ResponseRiwayatTransactionType,
  ResponseRiwayatTransaksiPelangganType,
  ResponseStatistikBookingType,
  ResponseStatistikKebutuhanBarang,
  ResponseTransactionType,
  ResponseTransactionWithMetaType,
  ResponseTransaksiBookingByPelangganType,
  ResponseTransaksiBookingWithPelangganWithMetaType,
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
import {
  BOOKING_MODE,
  HPP_STATUS,
  INSTALLMENT_STATUS_TYPE,
  JENIS_NOTIFIKASI_PRODUK_TYPE,
  PAYMENT_METHOD_TYPE,
  TEMPO_STATUS_TYPE,
  TRANSACTION_PAYMENT_STATUS_TYPE,
  TRANSACTION_STATUS_TYPE,
} from "../types/constant.types";
import { PaginationType } from "../models/pagination.model";
import { PenggunaInternalServices } from "../services/penggunaInternal.service";
import { TempoServices } from "../services/tempo.service";
import { BarangMasukDetailServices } from "../services/barangMasukDetail.service";
import { endOfDay, format, isToday, startOfDay } from "date-fns";
import { NotifikasiTempoServices } from "../services/notifikasiTempo.service";
import { PushNotifikasiTempoType } from "../models/notifikasiTempo.model";

// interface FifoResult {
//   batchId: number;
//   quantity: number;
//   hargaBeli: number;
//   subtotalHpp: number;
// }

export class TransactionControllers {
  private static calculateFifo(
    batches: {
      id: number;
      hargaBeli: number;
      sisaStok: number;
    }[],
    quantityDelivered: number,
  ) {
    let remaining = quantityDelivered;

    let totalHpp = 0;

    const details: {
      batchId: number;
      quantityDelivered: number;
      hargaBeli: number;
      subtotalHpp: number;
    }[] = [];

    for (const batch of batches) {
      if (remaining <= 0) break;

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

    const notShouldCalculateFifo =
      statusTransaction === TRANSACTION_STATUS_TYPE.BOOKING ||
      statusTransaction === TRANSACTION_STATUS_TYPE.CART ||
      statusTransaction === TRANSACTION_STATUS_TYPE.CANCELLED;

    const fifoUpdates: {
      batchId: number;
      quantity: number;
    }[] = [];

    const fifoDetails: {
      produkId: number;
      quantity: number;
      hargaBeli: number;
      subtotalHpp: number;
      detailBarangMasukId: number;
    }[] = [];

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

      const totalHarga = item.quantity * item.hargaJual;

      const subtotal = totalHarga - item.diskon;

      let hpp = 0;

      let laba = subtotal;

      if (!notShouldCalculateFifo) {
        if (produk.stok < item.quantity) {
          throw new Error(`${produk.nama} stok tidak mencukupi.`);
        }

        const batches = await BarangMasukDetailServices.getBacth(produk.id);

        const fifo = TransactionControllers.calculateFifo(
          batches,
          item.quantity,
        );

        if (fifo.remaining > 0) {
          throw new Error(`${produk.nama} stok tidak mencukupi.`);
        }

        hpp = fifo.totalHpp;

        laba = subtotal - hpp;

        fifoUpdates.push(
          ...fifo.details.map((detail) => ({
            batchId: detail.batchId,
            quantity: detail.quantityDelivered,
          })),
        );

        fifoDetails.push(
          ...fifo.details.map((detail) => ({
            produkId: produk.id,
            quantity: detail.quantityDelivered,
            hargaBeli: detail.hargaBeli,
            subtotalHpp: detail.subtotalHpp,
            detailBarangMasukId: detail.batchId,
          })),
        );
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
      fifoUpdates,
      fifoDetails,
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
        tempo,
        diBayar,
        kasirId,
        status,
        kembalian,
        metodePembayaranUangDp,
      } = req.body;

      // check existing transaction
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

      // check pelanggan
      const pelanggan = await PelangganServices.findById(pelangganId);

      if (!pelanggan) {
        return ResponseResult.error(res, 400, "Pelanggan tidak ditemukan");
      }

      // check kasir
      const kasir = await PenggunaInternalServices.findById(kasirId);

      if (!kasir) {
        return ResponseResult.error(res, 400, "Kasir tidak ditemukan");
      }

      // calculate fifo
      const transactionDetails = await TransactionControllers.details({
        details,
        statusTransaction: status,
      });

      const {
        dataDetails,
        fifoUpdates,
        fifoDetails,
        totalDiskonAll,
        totalBayarAll,
        totalItem,
      } = transactionDetails;

      // nomor transaksi
      const getLastNumber =
        await TransactionServices.findLastTodayTransaction();

      const nomorTransaksi = getLastNumber
        ? String(getLastNumber.lastNumber + 1).padStart(4, "0")
        : "0001";

      // create transaction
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

          fifoUpdates,

          fifoDetails,

          payment:
            diBayar > 0
              ? {
                  metodePembayaran:
                    metodePembayaran === PAYMENT_METHOD_TYPE.TEMPO
                      ? metodePembayaranUangDp
                      : metodePembayaran,

                  dibayar: diBayar,

                  kembalian,
                }
              : undefined,
        },
      });

      if (!service) {
        return ResponseResult.error(res, 400, "Gagal membuat transaksi");
      }

      const shouldUpdateStock = service.status !== TRANSACTION_STATUS_TYPE.CART;

      // generate notifikasi produk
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

      if (metodePembayaran === PAYMENT_METHOD_TYPE.TEMPO) {
        // check tempo
        if (!tempo)
          return ResponseResult.error(res, 400, "Tempo tidak boleh kosong");

        if (service.status === TRANSACTION_STATUS_TYPE.BOOKING) {
          const createTempo = await TempoServices.createNonWithInstallment({
            periode: tempo.periode,
            jumlahCicilan: tempo.jumlahCicilan,
            totalTagihan: totalBayarAll - (tempo.uangMuka ?? 0),
            uangMuka: tempo.uangMuka,
            transactionId: service.id,
          });

          // check
          if (!createTempo) {
            return ResponseResult.error(res, 400, "Gagal membuat tempo");
          }
        } else {
          // check installment
          if (!tempo.installments)
            return ResponseResult.error(
              res,
              400,
              "Installment tidak boleh kosong",
            );

          // service
          const serviceTempo = await TempoServices.create({
            periode: tempo.periode,
            jumlahCicilan: tempo.jumlahCicilan,
            totalTagihan: totalBayarAll - (tempo.uangMuka ?? 0),
            uangMuka: tempo.uangMuka,
            installments: tempo.installments,
            transactionId: service.id,
          });

          // check
          if (!serviceTempo) {
            return ResponseResult.error(res, 400, "Gagal membuat tempo");
          }

          // check if overdue push notification
          const isOverdue: PushNotifikasiTempoType[] = [];

          // loop
          for (const installment of serviceTempo.installments) {
            if (installment.status === INSTALLMENT_STATUS_TYPE.OVERDUE) {
              isOverdue.push({
                installmentId: installment.id,
                tempoId: serviceTempo.id,
              });

              continue;
            }

            if (
              installment.status === INSTALLMENT_STATUS_TYPE.UNPAID &&
              isToday(installment.jatuhTempo)
            ) {
              isOverdue.push({
                installmentId: installment.id,
                tempoId: serviceTempo.id,
              });
            }
          }

          // chekc
          if (isOverdue.length > 0) {
            await NotifikasiTempoServices.pushNotifikasiTempo(isOverdue);
          }
        }
      }

      // DEBUGG
      if (dataNotifikasiProduk.length > 0) {
        await NotifikasiProdukServices.pushNotifikasiAfterCheck(
          dataNotifikasiProduk,
        );
      }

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

  // find all
  // static async findAll(
  //   _req: Request,
  //   res: Response<
  //     ResponseStructure<ResponseTransactionWithMetaType | null>,
  //     {
  //       validatedQuery: PaginationType & {
  //         startDate?: string;
  //         endDate?: string;
  //         status?: TRANSACTION_STATUS_TYPE;
  //       };
  //     }
  //   >,
  //   next: NextFunction,
  // ) {
  //   try {
  //     // get query
  //     const { limit, page, search, sort, startDate, endDate, status } =
  //       res.locals.validatedQuery;

  //     // call service
  //     const service = await TransactionServices.findAll({
  //       limit,
  //       page,
  //       search,
  //       sort,
  //       startDate,
  //       endDate,
  //       status,
  //     });

  //     // check service
  //     if (!service) {
  //       return ResponseResult.error(res, 400, "Gagal menampilkan transaksi");
  //     }

  //     // response
  //     return ResponseResult.success<ResponseTransactionWithMetaType | null>(
  //       service,
  //       res,
  //     );
  //   } catch (error) {
  //     next(error);
  //   }
  // }

  // find all
  static async findAllCompletedNotTempoByPelanggan(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseRiwayatTransaksiPelangganType | null>,
      {
        validatedParams: { pelangganId: number };
        validatedQuery: PaginationType & {
          startDate?: string;
          endDate?: string;
          metodePembayaran?: Lowercase<Exclude<PAYMENT_METHOD_TYPE, "TEMPO">>;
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
      const startDateTime = startOfDay(
        startDate ||
          format(
            new Date(
              new Date().getFullYear(),
              new Date().getMonth() - 1,
              new Date().getDate(),
            ),
            "yyyy-MM-dd",
          ),
      );

      const endDateTime = endOfDay(endDate || format(new Date(), "yyyy-MM-dd"));

      // call service
      const service =
        await TransactionServices.findAllCompletedNotTempoByPelanggan({
          pelangganId,
          query: {
            limit,
            page,
            search,
            sort,
            startDate: startDateTime,
            endDate: endDateTime,
            metodePembayaran: metodePembayaran?.toUpperCase() as Exclude<
              PAYMENT_METHOD_TYPE,
              "TEMPO"
            >,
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

      // call service
      const service = await TransactionServices.findRiwayatTransaction({
        startDate,
        endDate,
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

      // // start date time
      // const startDateTime = startOfDay(
      //   startDate ||
      //     format(
      //       new Date(
      //         new Date().getFullYear(),
      //         new Date().getMonth() - 1,
      //         new Date().getDate(),
      //       ),
      //       "yyyy-MM-dd",
      //     ),
      // );

      const endDateTime = endOfDay(endDate || format(new Date(), "yyyy-MM-dd"));

      // call service
      const service =
        await TransactionServices.findRiwayatTransaksiBookingByPelanggan({
          pelangganId,
          query: {
            limit,
            page,
            search,
            sort,
            startDate,
            endDate,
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
}
