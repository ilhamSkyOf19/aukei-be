import { NextFunction, Request, Response } from "express";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import {
  CreateTransactionForRequestType,
  ResponseRiwayatTransactionType,
  ResponseRiwayatTransaksiPelangganType,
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
        withActive: true,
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
  static async findAllByPelanggan(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseRiwayatTransaksiPelangganType | null>,
      {
        validatedParams: { pelangganId: number };
        validatedQuery: PaginationType & {
          startDate?: string;
          endDate?: string;
          status?: Lowercase<TRANSACTION_STATUS_TYPE>;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      // get query
      const { limit, page, search, sort, startDate, endDate, status } =
        res.locals.validatedQuery;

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
      const service = await TransactionServices.findAllByPelanggan({
        pelangganId,
        query: {
          limit,
          page,
          search,
          sort,
          startDate: startDateTime,
          endDate: endDateTime,
          ...(status && {
            status: status?.toUpperCase() as TRANSACTION_STATUS_TYPE,
          }),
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
}
