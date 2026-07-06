import { NextFunction, Request, Response } from "express";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import {
  CreateTransactionForRequestType,
  ResponseChartType,
  ResponseRingkasanStatistikType,
  ResponseRiwayatTransactionType,
  ResponseStatistikWithPersentaseType,
  ResponseTransactionType,
  ResponseTransactionWithMetaType,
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
  HPP_STATUS,
  PAYMENT_METHOD_TYPE,
  TEMPO_STATUS_TYPE,
  TRANSACTION_STATUS_TYPE,
} from "../types/constant.types";
import { PaginationType } from "../models/pagination.model";
import { PenggunaInternalServices } from "../services/penggunaInternal.service";
import { TempoServices } from "../services/tempo.service";
import { BarangMasukDetailServices } from "../services/barangMasukDetail.service";
import prisma from "../libs/prisma";
import { endOfDay, format, startOfDay } from "date-fns";

interface FifoResult {
  batchId: number;
  quantity: number;
  hargaBeli: number;
  subtotalHpp: number;
}

export class TransactionControllers {
  private static calculateFifo(
    batches: {
      id: number;
      hargaBeli: number;
      sisaStok: number;
    }[],
    quantity: number,
  ) {
    let remaining = quantity;

    let totalHpp = 0;

    const details: {
      batchId: number;
      quantity: number;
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

        quantity: qtyTake,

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

  private static calculatePercentage(
    current: number,
    previous: number,
  ): number {
    if (previous === 0) {
      if (current === 0) return 0;
      return 100;
    }

    return Number((((current - previous) / previous) * 100).toFixed(2));
  }

  private static getPreviousPeriod(startDate: Date, endDate: Date) {
    const MS_PER_DAY = 1000 * 60 * 60 * 24;

    const totalDays =
      Math.floor((endDate.getTime() - startDate.getTime()) / MS_PER_DAY) + 1;

    const previousEndDate = new Date(startDate);
    previousEndDate.setDate(previousEndDate.getDate() - 1);

    const previousStartDate = new Date(previousEndDate);

    previousStartDate.setDate(previousStartDate.getDate() - totalDays + 1);

    return {
      previousStartDate: startOfDay(previousStartDate),
      previousEndDate: endOfDay(previousEndDate),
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
      // cari produk
      const produk = await ProdukServices.findById({
        id: item.produkId,
      });

      if (!produk) {
        throw new Error("Produk tidak ditemukan");
      }

      // transaksi biasa harus stok cukup
      if (
        statusTransaction !== TRANSACTION_STATUS_TYPE.BOOKING &&
        produk.stok < item.quantity
      ) {
        throw new Error(
          `${produk.nama} stok tidak mencukupi. Silakan gunakan transaksi BOOKING.`,
        );
      }

      // ambil batch FIFO
      const batches = await BarangMasukDetailServices.getBacth(produk.id);

      // hitung fifo
      const fifo = TransactionControllers.calculateFifo(batches, item.quantity);

      let hpp = fifo.totalHpp;

      let hppStatus = HPP_STATUS.FINAL;

      let hargaBeliEstimasi: number | null = null;

      // booking
      if (
        statusTransaction === TRANSACTION_STATUS_TYPE.BOOKING &&
        fifo.remaining > 0
      ) {
        const estimasi = fifo.remaining * produk.hargaBeli;

        hpp += estimasi;

        hargaBeliEstimasi = produk.hargaBeli;

        hppStatus = HPP_STATUS.ESTIMATED;
      }

      const totalHarga = item.quantity * item.hargaJual;

      const subtotal = totalHarga - item.diskon;

      const laba = subtotal - hpp;

      // prepare detail transaksi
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

        hppStatus,

        hargaBeliEstimasi,
      });

      // prepare update batch
      fifoUpdates.push(
        ...fifo.details.map((detail) => ({
          batchId: detail.batchId,

          quantity: detail.quantity,
        })),
      );

      // prepare histori fifo
      fifoDetails.push(
        ...fifo.details.map((detail) => ({
          produkId: produk.id,

          quantity: detail.quantity,

          hargaBeli: detail.hargaBeli,

          subtotalHpp: detail.subtotalHpp,

          detailBarangMasukId: detail.batchId,
        })),
      );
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
        statusTransaction: status,
        details,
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

          diBayar,

          metodePembayaran,

          status,

          totalItem,

          totalDiskon: totalDiskonAll,

          totalBayar: totalBayarAll,

          details: dataDetails,

          fifoUpdates,

          fifoDetails,
        },
      });

      if (!service) {
        return ResponseResult.error(res, 400, "Gagal membuat transaksi");
      }

      // generate notifikasi produk
      const dataNotifikasiProduk: PushNotifikasiProdukType[] = [];

      for (const item of service.details) {
        const produk = await ProdukServices.findById({
          id: item.id,
        });

        if (!produk) continue;

        const generate = generateJenisNotifikasiProduk({
          stokCurrent: produk.stok,
          stokMinimum: produk.stokMinimum,
        });

        if (generate) {
          dataNotifikasiProduk.push({
            produkId: produk.id,

            stokCurrent: produk.stok,

            stokMinimum: produk.stokMinimum,
          });
        }
      }

      if (metodePembayaran === PAYMENT_METHOD_TYPE.TEMPO) {
        // check tempo
        if (!tempo)
          return ResponseResult.error(res, 400, "Tempo tidak boleh kosong");

        // service
        const serviceTempo = await TempoServices.create({
          jumlahCicilan: tempo.jumlahCicilan,
          tenor: tempo.tenor,
          totalTagihan: totalBayarAll,
          uangMuka: tempo.uangMuka,
          installments: tempo.installments,
          transactionId: service.id,
        });

        // check
        if (!serviceTempo) {
          return ResponseResult.error(res, 400, "Gagal membuat tempo");
        }
      }

      if (dataNotifikasiProduk.length > 0) {
        await NotifikasiProdukServices.pushNotifikasi(dataNotifikasiProduk);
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
  // static async findAllByPelanggan(
  //   _req: Request,
  //   res: Response<
  //     ResponseStructure<ResponseTransactionWithMetaType | null>,
  //     {
  //       validatedParams: { pelangganId: number };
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

  //     // get id
  //     const { pelangganId } = res.locals.validatedParams;

  //     // call service
  //     const service = await TransactionServices.findAllByPelanggan({
  //       pelangganId,
  //       query: {
  //         limit,
  //         page,
  //         search,
  //         sort,
  //         startDate,
  //         endDate,
  //         status,
  //       },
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

  // ringkasan transaksis
  static async ringkasanTransaction(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseRingkasanStatistikType | null>,
      {
        validatedQuery: {
          startDate?: string;
          endDate?: string;
          metodePembayaran?: PAYMENT_METHOD_TYPE;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      // get query
      const { startDate, endDate, metodePembayaran } =
        res.locals.validatedQuery;

      // call service
      const service = await TransactionServices.ringkasanStatistik({
        startDate,
        endDate,
        metodePembayaran,
      });

      // check service
      if (!service) {
        return ResponseResult.error(res, 400, "Data transaksi tidak ditemukan");
      }

      // response
      return ResponseResult.success<ResponseRingkasanStatistikType | null>(
        service,
        res,
      );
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
        statusTempo,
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
        statusTempo: statusTempo?.toUpperCase() as TEMPO_STATUS_TYPE,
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

  //
  static async findStatistikWithPersentaseType(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseStatistikWithPersentaseType | null>,
      {
        validatedQuery: {
          startDate?: string;
          endDate?: string;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      // get query
      const { startDate, endDate } = res.locals.validatedQuery;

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

      console.log("start", startDateTime);

      console.log("end", endDateTime);

      const { previousStartDate, previousEndDate } =
        TransactionControllers.getPreviousPeriod(startDateTime, endDateTime);

      console.log("previous start", previousStartDate);

      console.log("previous end", previousEndDate);

      const [current, previous] = await Promise.all([
        TransactionServices.ringkasanStatistik({
          startDate: startDateTime,
          endDate: endDateTime,
        }),
        TransactionServices.ringkasanStatistik({
          startDate: previousStartDate,
          endDate: previousEndDate,
        }),
      ]);

      if (!current || !previous) {
        return ResponseResult.error(res, 400, "Data transaksi tidak ditemukan");
      }

      const result: ResponseStatistikWithPersentaseType = {
        totalTransaksi: {
          total: current.totalTransaksi,
          persentase: TransactionControllers.calculatePercentage(
            current.totalTransaksi,
            previous.totalTransaksi,
          ),
        },

        totalOmzet: {
          total: current.totalOmzet,
          persentase: TransactionControllers.calculatePercentage(
            current.totalOmzet,
            previous.totalOmzet,
          ),
        },

        totalRataRataTransaksi: {
          total: current.totalRataRataTransaksi,
          persentase: TransactionControllers.calculatePercentage(
            current.totalRataRataTransaksi,
            previous.totalRataRataTransaksi,
          ),
        },

        totalModal: {
          total: current.totalModal,
          persentase: TransactionControllers.calculatePercentage(
            current.totalModal,
            previous.totalModal,
          ),
        },

        totalLaba: {
          total: current.totalLaba,
          persentase: TransactionControllers.calculatePercentage(
            current.totalLaba,
            previous.totalLaba,
          ),
        },

        totalPiutang: {
          total: current.totalPiutang,
          persentase: TransactionControllers.calculatePercentage(
            current.totalPiutang,
            previous.totalPiutang,
          ),
        },

        totalProdukTerjual: {
          total: current.totalProdukTerjual,
          persentase: TransactionControllers.calculatePercentage(
            current.totalProdukTerjual,
            previous.totalProdukTerjual,
          ),
        },

        totalItemTerjual: {
          total: current.totalItemTerjual,
          persentase: TransactionControllers.calculatePercentage(
            current.totalItemTerjual,
            previous.totalItemTerjual,
          ),
        },

        totalKerugian: {
          total: current.totalKerugian,
          persentase: TransactionControllers.calculatePercentage(
            current.totalKerugian,
            previous.totalKerugian,
          ),
        },
      };

      return ResponseResult.success(result, res);
    } catch (error) {
      next(error);
    }
  }

  // chart omzet
  static async chartOmzet(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseChartType[] | null>,
      {
        validatedQuery: {
          startDate?: string;
          endDate?: string;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      const { startDate, endDate } = res.locals.validatedQuery;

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

      const result = await TransactionServices.chartOmzet(
        startDateTime,
        endDateTime,
      );

      return ResponseResult.success<ResponseChartType[] | null>(result, res);
    } catch (error) {
      next(error);
    }
  }
}
