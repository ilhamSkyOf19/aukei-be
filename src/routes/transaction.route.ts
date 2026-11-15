import { Router } from "express";

import { authMiddleware } from "../middlewares/auth.middleware";
import { aclMiddleware } from "../middlewares/acl.middleware";
import { validation } from "../middlewares/validation.middleware";
import { validationParams } from "../middlewares/validationParams.middleware";
import { validationQuery } from "../middlewares/validationQuery.model";

import {
  PAYMENT_METHOD_TYPE,
  ROLE_INTERNAL_TYPE,
  TEMPO_STATUS_TYPE,
  TRANSACTION_STATUS_TYPE,
} from "../types/constant.types";

import { PaginationType } from "../models/pagination.model";
import {
  RequestAddTransactionDetailType,
  RequestCreateTransactionType,
  RequestUpdateTransactionDetailType,
  RequestUpdateUangMukaBookingType,
} from "../models/transaction.model";

import { TransactionValidation } from "../validations/transaction.validation";
import { GlobalValidation } from "../validations/global.validation";

import { TransactionControllers } from "../controllers/transaction.controller";

const transactionRoute: Router = Router();

// Mendapatkan transaksi draft
transactionRoute.get(
  "/draft",
  authMiddleware,
  TransactionControllers.findTransaksiDraft,
);

// Mendapatkan transaksi completed untuk update
transactionRoute.get(
  "/:id/complate",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  TransactionControllers.findTransactionComplateForUpdateById,
);

// Mendapatkan draft cart berdasarkan ID transaksi
transactionRoute.get(
  "/:id/draft-cart",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  TransactionControllers.findTransaksiDraftCartById,
);

// Membuat transaksi
transactionRoute.post(
  "/",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.KASIR])],
  validation<RequestCreateTransactionType>(TransactionValidation.CREATE),
  TransactionControllers.create,
);

// Statistik booking berdasarkan pelanggan
transactionRoute.get(
  "/booking/statistik/pelanggan/:pelangganId",
  authMiddleware,
  validationParams<{ pelangganId: number }>(
    GlobalValidation.PARAMS_PELANGGAN_ID,
  ),
  TransactionControllers.statistikBookingByPelanggan,
);

// Statistik seluruh booking
transactionRoute.get(
  "/booking/statistik",
  authMiddleware,
  TransactionControllers.statistikBookingAll,
);

// Kebutuhan barang booking
transactionRoute.get(
  "/booking/kebutuhan-barang",
  authMiddleware,
  validationQuery<{ transactionId?: number }>(
    TransactionValidation.QUERY_TRANSACTION_ID,
  ),
  TransactionControllers.kebutuhanBarang,
);

// Mendapatkan riwayat transaksi booking
transactionRoute.get(
  "/booking",
  authMiddleware,
  validationQuery<PaginationType>(GlobalValidation.QUERY),
  TransactionControllers.findRiwayatTransaksiBooking,
);

// Mendapatkan transaksi booking berdasarkan pelanggan
transactionRoute.get(
  "/booking/pelanggan/:pelangganId",
  authMiddleware,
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

// Mendapatkan transaksi completed berdasarkan pelanggan
transactionRoute.get(
  "/completed/pelanggan/:pelangganId",
  authMiddleware,
  validationParams<{ pelangganId: number }>(
    GlobalValidation.PARAMS_PELANGGAN_ID,
  ),
  validationQuery<
    PaginationType & {
      status?: Lowercase<TRANSACTION_STATUS_TYPE>;
      metodePembayaran?: Lowercase<PAYMENT_METHOD_TYPE>;
    }
  >(TransactionValidation.QUERY_COMPLETED),
  TransactionControllers.findAllByPelanggan,
);

// Mendapatkan detail transaksi untuk retur barang
transactionRoute.get(
  "/:id/for-retur-barang",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  TransactionControllers.findDetailForReturBarang,
);

// Mendapatkan riwayat seluruh transaksi
transactionRoute.get(
  "/",
  authMiddleware,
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

// Mendapatkan transaksi berdasarkan ID
transactionRoute.get(
  "/:id",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  TransactionControllers.findById,
);

// Memilih pelanggan
transactionRoute.post(
  "/pilih-pelanggan",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.KASIR])],
  validation<{ pelangganId: number }>(TransactionValidation.PILIH_PELANGGAN),
  TransactionControllers.pilihPelanggan,
);

// Membuat pelanggan sekaligus memilih pelanggan untuk transaksi
transactionRoute.post(
  "/fast-create-customer",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.KASIR])],
  validation<{
    pelangganId: number;
    nama: string;
    transactionId: number;
  }>(TransactionValidation.CREATE_FAST_PELANGGAN),
  TransactionControllers.createAndChoosePelanggan,
);

// Memperbarui pelanggan yang dipilih
transactionRoute.patch(
  "/:id/pilih-pelanggan",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.KASIR])],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  validation<{ pelangganId: number }>(
    TransactionValidation.UPDATE_PILIH_PELANGGAN,
  ),
  TransactionControllers.updatePilihPelanggan,
);

// Memperbarui pembayaran transaksi completed
transactionRoute.patch(
  "/:id/update-pembayaran",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  validation<{ nominal: number }>(TransactionValidation.UPDATE_PEMBAYARAN),
  TransactionControllers.updatePembayaran,
);

// Membatalkan update pembayaran
transactionRoute.patch(
  "/:id/cancel-update-pembayaran",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  TransactionControllers.cancelUpdatePembayaran,
);

// Menambahkan produk ke transaksi
transactionRoute.post(
  "/tambah-produk",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.KASIR])],
  validation<Pick<RequestAddTransactionDetailType, "detail">>(
    TransactionValidation.TAMBAH_PRODUK_DETAIL,
  ),
  TransactionControllers.tambahProdukDetail,
);

// Menambahkan produk berdasarkan ID transaksi
transactionRoute.post(
  "/tambah-produk-by-transaction/:id",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.KASIR])],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  validation<
    Pick<RequestAddTransactionDetailType, "detail" | "fromUpdateBooking">
  >(TransactionValidation.TAMBAH_PRODUK_DETAIL),
  TransactionControllers.tambahProdukByTransactionId,
);

// Memperbarui metode pembayaran
transactionRoute.patch(
  "/:id/metode-pembayaran",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  validation<{ metodePembayaran: PAYMENT_METHOD_TYPE }>(
    TransactionValidation.UPDATE_METODE_PEMBAYARAN,
  ),
  TransactionControllers.updateMetodePembayaran,
);

// Memperbarui ongkir
transactionRoute.patch(
  "/:id/ongkir",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.KASIR])],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  validation<{ ongkir: number }>(TransactionValidation.UPDATE_ONGKIR),
  TransactionControllers.updateOngkir,
);

// Memperbarui detail produk transaksi
transactionRoute.patch(
  "/detail/:detailId",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.KASIR])],
  validationParams<{ detailId: number }>(
    TransactionValidation.PARAMS_DETAIL_ID,
  ),
  validation<RequestUpdateTransactionDetailType>(
    TransactionValidation.UPDATE_PRODUK_DETAIL,
  ),
  TransactionControllers.updateProdukDetail,
);

// Menghapus detail produk transaksi
transactionRoute.delete(
  "/detail/:detailId",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.KASIR])],
  validationParams<{ detailId: number }>(
    TransactionValidation.PARAMS_DETAIL_ID,
  ),
  TransactionControllers.deleteProdukDetail,
);

// Menghapus seluruh detail produk transaksi
transactionRoute.delete(
  "/:id/all-detail",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.KASIR])],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  TransactionControllers.deleteAllProdukDetail,
);

// Membatalkan transaksi
transactionRoute.patch(
  "/:id/cancel",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  TransactionControllers.cancelTransaction,
);

// update uang muka booking
transactionRoute.patch(
  "/:id/update-uang-muka-booking",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  validation<RequestUpdateUangMukaBookingType>(
    TransactionValidation.UPDATE_UANG_MUKA_BOOKING,
  ),
  TransactionControllers.updateUangMukaBooking,
);

export default transactionRoute;
