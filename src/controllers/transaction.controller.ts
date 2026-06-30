import { NextFunction, Request, Response } from "express";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import {
  CreateTransactionForKeranjangType,
  CreateTransactionForRequestType,
  ResponseTransactionForKeranjangType,
  ResponseTransactionType,
  ResponseTransactionWithMetaType,
  UpdateTransactionForRequestType,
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
import { TransactionDetailServices } from "../services/transactionDetail.service";
import { TRANSACTION_STATUS_TYPE } from "../types/constant.types";
import { PaginationType } from "../models/pagination.model";
import { PenggunaInternalServices } from "../services/penggunaInternal.service";

export class TransactionControllers {
  // details
  private static async details(
    details: (Pick<
      ITransactionDetailType,
      "quantity" | "hargaJual" | "diskon"
    > & {
      produkId: number;
    })[],
  ) {
    //   get data details
    const dataDetails: CreateTransactionDetailForServiceType[] = [];

    for (const item of details) {
      // find produk
      const findProduk = await ProdukServices.findById({ id: item.produkId });

      // check
      if (!findProduk) {
        throw new Error("Produk tidak ditemukan");
      }

      // get total harga
      const totalHarga = item.hargaJual * item.quantity;

      // get sub total
      const subtotal = totalHarga - item.diskon;

      // push data
      dataDetails.push({
        produkId: item.produkId,
        quantity: item.quantity,
        totalHarga,
        hargaJual: item.hargaJual,
        diskon: item.diskon,
        kodeProduk: findProduk.kode,
        namaProduk: findProduk.nama,
        subtotal,
      });
    }

    //   get total diskon all
    const totalDiskonAll = dataDetails.reduce(
      (total, item) => total + item.diskon,
      0,
    );

    // get total bayar
    const totalBayarAll = dataDetails.reduce(
      (total, item) => total + item.totalHarga,
      0,
    );

    //   get total item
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
      // get body
      const {
        details,
        metodePembayaran,
        pelangganId,
        tempo,
        diBayar,
        kasirId,
      } = req.body;

      //   find pelanggan
      const findPelanggan = await PelangganServices.findById(pelangganId);

      // check
      if (!findPelanggan) {
        return ResponseResult.error(res, 400, "Pelanggan tidak ditemukan");
      }

      // find kasir
      const findKasir = await PenggunaInternalServices.findById(kasirId);

      // check
      if (!findKasir) {
        return ResponseResult.error(res, 400, "Kasir tidak ditemukan");
      }

      const thisDetails = await TransactionControllers.details(details);

      //   check
      if (!thisDetails) {
        return ResponseResult.error(res, 400, "Produk tidak ditemukan");
      }

      const { dataDetails, totalDiskonAll, totalBayarAll, totalItem } =
        thisDetails;

      //   generate nomor transaksi
      const getLastNumber =
        await TransactionServices.findLastTodayTransaction();

      // generate kode referensi
      const nomorTransaksi = getLastNumber
        ? String(getLastNumber.lastNumber + 1).padStart(4, "0")
        : "0001";

      //   service
      const service = await TransactionServices.create({
        req: {
          kasirId: findKasir.id,
          diBayar,
          pelangganId: findPelanggan.id,
          nomorTransaksi,
          totalItem,
          totalDiskon: totalDiskonAll,
          totalBayar: totalBayarAll,
          details: dataDetails,
          metodePembayaran,
        },
      });

      //   check service
      if (!service) {
        return ResponseResult.error(res, 400, "Gagal membuat transaksi");
      }

      //   response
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

  // create for keranjang
  static async createForKeranjang(
    req: Request<{}, {}, CreateTransactionForKeranjangType>,
    res: Response<
      ResponseStructure<ResponseTransactionForKeranjangType | null>
    >,
    next: NextFunction,
  ) {
    try {
      // get body
      const { details, pelangganId } = req.body;

      //   find pelanggan
      const findPelanggan = await PelangganServices.findById(pelangganId);

      // check
      if (!findPelanggan) {
        return ResponseResult.error(res, 400, "Pelanggan tidak ditemukan");
      }

      // check cart
      const findCart =
        await TransactionServices.checkTransactionKeranjangByPelangganId(
          pelangganId,
        );

      // check
      if (findCart) {
        return ResponseResult.error(res, 400, "Sudah ada transaksi keranjang", [
          "existing_keranjang",
        ]);
      }

      // get data details
      const thisDetails = await TransactionControllers.details(details);

      //   check
      if (!thisDetails) {
        return ResponseResult.error(res, 400, "Produk tidak ditemukan");
      }

      const { dataDetails, totalDiskonAll, totalBayarAll, totalItem } =
        thisDetails;

      //   service
      const service = await TransactionServices.createForKeranjang({
        req: {
          status: TRANSACTION_STATUS_TYPE.CART,
          pelangganId: findPelanggan.id,
          totalItem,
          totalDiskon: totalDiskonAll,
          totalBayar: totalBayarAll,
          details: dataDetails,
        },
      });

      //   check service
      if (!service) {
        return ResponseResult.error(res, 400, "Gagal membuat transaksi");
      }

      //   response
      return ResponseResult.success<ResponseTransactionForKeranjangType | null>(
        service,
        res,
        201,
        "success create",
      );
    } catch (error) {
      next(error);
    }
  }

  // update
  static async update(
    req: Request<{}, {}, UpdateTransactionForRequestType>,
    res: Response<
      ResponseStructure<ResponseTransactionType | null>,
      { validatedParams: { id: number } }
    >,
    next: NextFunction,
  ) {
    try {
      // get id
      const { id } = res.locals.validatedParams;

      // get body
      const { details, metodePembayaran, pelangganId, tempo } = req.body;

      // find transaction
      const findTransaction = await TransactionServices.findById(id);

      // check
      if (!findTransaction) {
        return ResponseResult.error(res, 400, "Transaksi tidak ditemukan");
      }

      // check status
      if (findTransaction.status === TRANSACTION_STATUS_TYPE.COMPLETED) {
        return ResponseResult.error(res, 400, "Transaksi sudah selesai");
      }

      // check pelanggan id
      if (pelangganId) {
        //   find pelanggan
        const findPelanggan = await PelangganServices.findById(pelangganId);

        // check
        if (!findPelanggan) {
          return ResponseResult.error(res, 400, "Pelanggan tidak ditemukan");
        }
      }

      //   get data details
      const dataDetails: (CreateTransactionDetailForServiceType & {
        id?: number;
      })[] = [];

      if (details && details?.length > 0) {
        for (const item of details) {
          if (item.id) {
            // check existing data
            const existingData =
              await TransactionDetailServices.checkExistingData(item.id);

            if (!existingData) {
              return ResponseResult.error(
                res,
                400,
                "Detail transaksi tidak ditemukan",
              );
            }
          }

          // find produk
          const findProduk = await ProdukServices.findById({
            id: item.produkId,
          });

          // check
          if (!findProduk) {
            return ResponseResult.error(res, 400, "Produk tidak ditemukan");
          }

          // get total harga
          const totalHarga = item.hargaJual * item.quantity;

          // get sub total
          const subtotal = totalHarga - item.diskon;

          // push data
          dataDetails.push({
            id: item.id,
            produkId: item.produkId,
            quantity: item.quantity,
            totalHarga,
            hargaJual: item.hargaJual,
            diskon: item.diskon,
            kodeProduk: findProduk.kode,
            namaProduk: findProduk.nama,
            subtotal,
          });
        }
      }

      //   get total diskon all
      const totalDiskonAll = dataDetails.reduce(
        (total, item) => total + item.diskon,
        0,
      );

      // get total bayar
      const totalBayarAll = dataDetails.reduce(
        (total, item) => total + item.totalHarga,
        0,
      );

      //   get total item
      const totalItem = dataDetails.reduce(
        (total, item) => total + item.quantity,
        0,
      );

      const idForDelete: number[] = [];

      // delete transaction detail if not exist
      if (details && details?.length > 0) {
        // get id details for request
        const requestDetailIds =
          details
            ?.filter((item) => item.id !== undefined)
            .map((item) => item.id as number) ?? [];

        const findData: number[] =
          findTransaction.details
            .filter((item) => !requestDetailIds.includes(item.id))
            .map((item) => item.id) ?? [];

        // push
        idForDelete.push(...findData);
      }

      //   service
      const service = await TransactionServices.update({
        idForDelete,
        id,
        req: {
          pelangganId,
          totalItem,
          totalDiskon: totalDiskonAll,
          totalBayar: totalBayarAll,
          ...(dataDetails &&
            dataDetails?.length > 0 && { details: dataDetails }),
          metodePembayaran,
        },
      });

      //   check service
      if (!service) {
        return ResponseResult.error(res, 400, "Gagal mengupdate transaksi");
      }

      //   response
      return ResponseResult.success(service, res, 200, "success update");
    } catch (error) {
      next(error);
    }
  }

  //   completed
  static async completed(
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
      const findTransaction = await TransactionServices.findById(id);

      // check
      if (!findTransaction) {
        return ResponseResult.error(res, 404, "Transaksi tidak ditemukan");
      }

      //   data for push notifikasi produk
      const dataNotifikasiProduk: PushNotifikasiProdukType[] = [];

      for (const item of findTransaction.details) {
        // find produk
        const findProduk = await ProdukServices.findById({
          id: item.produk.id,
        });

        // check
        if (!findProduk) {
          return ResponseResult.error(res, 400, "Produk tidak ditemukan");
        }
        // genrate
        const generateJenisNotifikasi = generateJenisNotifikasiProduk({
          stokCurrent: findProduk.stok - item.quantity,
          stokMinimum: findProduk.stokMinimum,
        });

        // chekc
        if (generateJenisNotifikasi) {
          dataNotifikasiProduk.push({
            produkId: item.produk.id,
            stokCurrent: findProduk.stok - item.quantity,
            stokMinimum: findProduk.stokMinimum,
          });
        }

        await ProdukServices.decrementStok({
          id: item.produk.id,
          stok: item.quantity,
        });
      }

      //   push notifikasi
      await NotifikasiProdukServices.pushNotifikasi(dataNotifikasiProduk);

      //   completed
      const service = await TransactionServices.completed(id);

      //   check service
      if (!service) {
        return ResponseResult.error(res, 400, "Gagal menyelesaikan transaksi");
      }

      //   response
      return ResponseResult.success(service, res, 200, "success completed");
    } catch (error) {
      next(error);
    }
  }

  // find all
  static async findAll(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseTransactionWithMetaType | null>,
      {
        validatedQuery: PaginationType & {
          startDate?: string;
          endDate?: string;
          status?: TRANSACTION_STATUS_TYPE;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      // get query
      const { limit, page, search, sort, startDate, endDate, status } =
        res.locals.validatedQuery;

      // call service
      const service = await TransactionServices.findAll({
        limit,
        page,
        search,
        sort,
        startDate,
        endDate,
        status,
      });

      // check service
      if (!service) {
        return ResponseResult.error(res, 400, "Gagal menampilkan transaksi");
      }

      // response
      return ResponseResult.success<ResponseTransactionWithMetaType | null>(
        service,
        res,
      );
    } catch (error) {
      next(error);
    }
  }

  // find all
  static async findAllByPelanggan(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseTransactionWithMetaType | null>,
      {
        validatedParams: { pelangganId: number };
        validatedQuery: PaginationType & {
          startDate?: string;
          endDate?: string;
          status?: TRANSACTION_STATUS_TYPE;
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

      // call service
      const service = await TransactionServices.findAllByPelanggan({
        pelangganId,
        query: {
          limit,
          page,
          search,
          sort,
          startDate,
          endDate,
          status,
        },
      });

      // check service
      if (!service) {
        return ResponseResult.error(res, 400, "Gagal menampilkan transaksi");
      }

      // response
      return ResponseResult.success<ResponseTransactionWithMetaType | null>(
        service,
        res,
      );
    } catch (error) {
      next(error);
    }
  }

  // find all
  static async findForKeranjangByPelangganId(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseTransactionForKeranjangType | null>,
      {
        validatedParams: { pelangganId: number };
      }
    >,
    next: NextFunction,
  ) {
    try {
      // get id
      const { pelangganId } = res.locals.validatedParams;

      // call service
      const service = await TransactionServices.findForKeranjangByPelangganId({
        pelangganId,
      });

      // check service
      if (!service) {
        return ResponseResult.error(res, 400, "Gagal menampilkan transaksi");
      }

      // response
      return ResponseResult.success<ResponseTransactionForKeranjangType | null>(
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
}
