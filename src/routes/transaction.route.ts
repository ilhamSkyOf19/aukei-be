import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware";
import { aclMiddleware } from "../middlewares/acl.middleware";
import {
  PAYMENT_METHOD_TYPE,
  ROLE_INTERNAL_TYPE,
  TEMPO_STATUS_TYPE,
  TRANSACTION_STATUS_TYPE,
} from "../types/constant.types";
import { validation } from "../middlewares/validation.middleware";
import {
  CreateTransactionForRequestType,
  TambahProdukDetailForReqeustType,
  UpdateProdukDetail,
} from "../models/transaction.model";
import { TransactionValidation } from "../validations/transaction.validation";
import { TransactionControllers } from "../controllers/transaction.controller";
import { validationParams } from "../middlewares/validationParams.middleware";
import { GlobalValidation } from "../validations/global.validation";
import { validationQuery } from "../middlewares/validationQuery.model";
import { PaginationType } from "../models/pagination.model";

const transactionRoute: Router = Router();

// find transaksi draft
transactionRoute.get(
  "/draft",
  [authMiddleware],
  TransactionControllers.findTransaksiDraft,
);

// find transaksi draft
transactionRoute.get(
  "/:id/complate",
  [authMiddleware],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  TransactionControllers.findTransactionComplateForUpdateById,
);

// find transaksi draft
transactionRoute.get(
  "/:id/draft-cart",
  [authMiddleware],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  TransactionControllers.findTransaksiDraftCartById,
);

// create
transactionRoute.post(
  "/",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.KASIR])],
  validation<CreateTransactionForRequestType>(TransactionValidation.CREATE),
  TransactionControllers.create,
);

// statistik
transactionRoute.get(
  "/booking/statistik/pelanggan/:pelangganId",
  authMiddleware,
  validationParams<{ pelangganId: number }>(
    GlobalValidation.PARAMS_PELANGGAN_ID,
  ),
  TransactionControllers.statistikBookingByPelanggan,
);

// statistik
transactionRoute.get(
  "/booking/statistik",
  authMiddleware,
  TransactionControllers.statistikBookingAll,
);

// statistik
transactionRoute.get(
  "/booking/kebutuhan-barang",
  authMiddleware,
  validationQuery<{ transactionId?: number }>(
    TransactionValidation.QUERY_TRANSACTION_ID,
  ),
  TransactionControllers.kebutuhanBarang,
);

// find all riwayat booking
transactionRoute.get(
  "/booking",
  [authMiddleware],
  validationQuery<PaginationType>(GlobalValidation.QUERY),
  TransactionControllers.findRiwayatTransaksiBooking,
);

// find all  booking by pelanggan
transactionRoute.get(
  "/booking/pelanggan/:pelangganId",
  [authMiddleware],
  validationParams<{ pelangganId: number }>(
    GlobalValidation.PARAMS_PELANGGAN_ID,
  ),
  validationQuery<
    PaginationType & {
      startDate?: string;
      endDate?: string;
      statusTempo?: Lowercase<TEMPO_STATUS_TYPE>;
      metodePembayaran?: Lowercase<PAYMENT_METHOD_TYPE>;
    }
  >(TransactionValidation.QUERY),
  TransactionControllers.findTransacionBookingByPelanggan,
);

// find by pelanggan id
transactionRoute.get(
  "/completed/pelanggan/:pelangganId",
  [authMiddleware],
  validationParams<{ pelangganId: number }>(
    GlobalValidation.PARAMS_PELANGGAN_ID,
  ),
  validationQuery<
    PaginationType & {
      startDate?: string;
      endDate?: string;
      status?: Lowercase<TRANSACTION_STATUS_TYPE>;
      metodePembayaran?: Lowercase<PAYMENT_METHOD_TYPE>;
    }
  >(TransactionValidation.QUERY_COMPLETED),
  TransactionControllers.findAllByPelanggan,
);

//  find for retur barang
transactionRoute.get(
  "/:id/for-retur-barang",
  [authMiddleware],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  TransactionControllers.findDetailForReturBarang,
);

transactionRoute.get(
  "/",
  [authMiddleware],
  validationQuery<
    PaginationType & {
      startDate?: string;
      endDate?: string;
      statusTempo?: Lowercase<TEMPO_STATUS_TYPE>;
      statusTransaction?: Lowercase<Exclude<TRANSACTION_STATUS_TYPE, "CART">>;
      metodePembayaran?: Lowercase<PAYMENT_METHOD_TYPE>;
    }
  >(TransactionValidation.QUERY),
  TransactionControllers.findRiwayatTransaksi,
);

// find by id
transactionRoute.get(
  "/:id",
  [authMiddleware],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  TransactionControllers.findById,
);

// pilih pelanggan
transactionRoute.post(
  "/pilih-pelanggan",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.KASIR])],
  validation<{ pelangganId: number }>(TransactionValidation.PILIH_PELANGGAN),
  TransactionControllers.pilihPelanggan,
);

// creat or update pelanggan
transactionRoute.post(
  "/fast-create-customer",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.KASIR])],
  validation<{ pelangganId: number; nama: string; transactionId: number }>(
    TransactionValidation.CREATE_FAST_PELANGGAN,
  ),
  TransactionControllers.createAndChoosePelanggan,
);

// update pelanggan
transactionRoute.patch(
  "/:id/pilih-pelanggan",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.KASIR])],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  validation(TransactionValidation.UPDATE_PILIH_PELANGGAN),
  TransactionControllers.updatePilihPelanggan,
);

// update pembayaran transaction complete
transactionRoute.patch(
  "/:id/update-pembayaran",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  validation<{ nominal: number }>(TransactionValidation.UPDATE_PEMBAYARAN),
  TransactionControllers.updatePembayaran,
);

transactionRoute.patch(
  "/:id/cancel-update-pembayaran",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  TransactionControllers.cancelUpdatePembayaran,
);

// tambah produk detail
transactionRoute.post(
  "/tambah-produk",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.KASIR])],
  validation<Pick<TambahProdukDetailForReqeustType, "detail">>(
    TransactionValidation.TAMBAH_PRODUK_DETAIL,
  ),
  TransactionControllers.tambahProdukDetail,
);

// tambah produk by id transaction
transactionRoute.post(
  "/tambah-produk-by-transaction/:id",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.KASIR])],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  validation<Pick<TambahProdukDetailForReqeustType, "detail">>(
    TransactionValidation.TAMBAH_PRODUK_DETAIL,
  ),
  TransactionControllers.tambahProdukByTransactionId,
);

// update produk detail
transactionRoute.patch(
  "/:id/metode-pembayaran",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  validation<{ metodePembayaran: PAYMENT_METHOD_TYPE }>(
    TransactionValidation.UPDATE_METODE_PEMBAYARAN,
  ),
  TransactionControllers.updateMetodePembayaran,
);

transactionRoute.patch(
  "/:id/ongkir",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.KASIR])],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  validation<{ ongkir: number }>(TransactionValidation.UPDATE_ONGKIR),
  TransactionControllers.updateOngkir,
);

// update produk detail
transactionRoute.patch(
  "/detail/:detailId",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.KASIR])],
  validationParams<{ detailId: number }>(
    TransactionValidation.PARAMS_DETAIL_ID,
  ),
  validation<UpdateProdukDetail>(TransactionValidation.UPDATE_PRODUK_DETAIL),
  TransactionControllers.updateProdukDetail,
);

// hapus produk detail
transactionRoute.delete(
  "/detail/:detailId",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.KASIR])],
  validationParams<{ detailId: number }>(
    TransactionValidation.PARAMS_DETAIL_ID,
  ),
  TransactionControllers.deleteProdukDetail,
);

// hapus produk detail
transactionRoute.delete(
  "/:id/all-detail",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.KASIR])],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  TransactionControllers.deleteAllProdukDetail,
);

// cancel transaction
transactionRoute.patch(
  "/:id/cancel",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  TransactionControllers.cancelTransaction,
);

// exp
export default transactionRoute;
