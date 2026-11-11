import { Router } from "express";

import { authMiddleware } from "../middlewares/auth.middleware";
import { validationParams } from "../middlewares/validationParams.middleware";
import { validationQuery } from "../middlewares/validationQuery.model";

import {
  PAYMENT_METHOD_TYPE,
  TEMPO_STATUS_TYPE,
} from "../types/constant.types";

import { PaginationType } from "../models/pagination.model";

import { TransactionValidation } from "../validations/transaction.validation";
import { ProdukValidation } from "../validations/produk.validation";
import { StatistikValidations } from "../validations/statistik.validation";
import { GlobalValidation } from "../validations/global.validation";

import { StatistikControllers } from "../controllers/statistik.controller";

const statistikRoute: Router = Router();

// Ringkasan transaksi
statistikRoute.get(
  "/ringkasan",
  authMiddleware,
  validationQuery<{
    startDate?: string;
    endDate?: string;
    metodePembayaran?: Lowercase<PAYMENT_METHOD_TYPE>;
    statusTempo?: Lowercase<TEMPO_STATUS_TYPE>;
  }>(TransactionValidation.QUERY_RINGKASAN),
  StatistikControllers.ringkasanTransaction,
);

// Statistik dengan persentase
statistikRoute.get(
  "/statistik",
  authMiddleware,
  validationQuery<{
    startDate?: string;
    endDate?: string;
  }>(TransactionValidation.QUERY_STATISTIK),
  StatistikControllers.findStatistikWithPersentaseType,
);

// Chart omzet
statistikRoute.get(
  "/chart-omzet",
  authMiddleware,
  validationQuery<{
    startDate?: string;
    endDate?: string;
  }>(TransactionValidation.QUERY_STATISTIK),
  StatistikControllers.chartOmzet,
);

// Chart kas masuk
statistikRoute.get(
  "/chart-kas-masuk",
  authMiddleware,
  validationQuery<{
    startDate?: string;
    endDate?: string;
  }>(TransactionValidation.QUERY_STATISTIK),
  StatistikControllers.chartKasMasuk,
);

// Chart kerugian
statistikRoute.get(
  "/chart-kerugian",
  authMiddleware,
  validationQuery<{
    startDate?: string;
    endDate?: string;
  }>(TransactionValidation.QUERY_STATISTIK),
  StatistikControllers.chartKerugian,
);

// Chart modal
statistikRoute.get(
  "/chart-modal",
  authMiddleware,
  validationQuery<{
    startDate?: string;
    endDate?: string;
  }>(TransactionValidation.QUERY_STATISTIK),
  StatistikControllers.chartModal,
);

// Chart laba
statistikRoute.get(
  "/chart-laba",
  authMiddleware,
  validationQuery<{
    startDate?: string;
    endDate?: string;
  }>(TransactionValidation.QUERY_STATISTIK),
  StatistikControllers.chartLaba,
);

// Chart produk
statistikRoute.get(
  "/chart-produk",
  authMiddleware,
  validationQuery<{
    startDate?: string;
    endDate?: string;
  }>(TransactionValidation.QUERY_STATISTIK),
  StatistikControllers.chartProduk,
);

// Chart barang rusak
statistikRoute.get(
  "/chart-barang-rusak",
  authMiddleware,
  validationQuery<{
    startDate?: string;
    endDate?: string;
  }>(TransactionValidation.QUERY_STATISTIK),
  StatistikControllers.chartBarangRusak,
);

// Chart barang hilang
statistikRoute.get(
  "/chart-barang-hilang",
  authMiddleware,
  validationQuery<{
    startDate?: string;
    endDate?: string;
  }>(TransactionValidation.QUERY_STATISTIK),
  StatistikControllers.chartBarangHilang,
);

// Chart item
statistikRoute.get(
  "/chart-item",
  authMiddleware,
  validationQuery<{
    startDate?: string;
    endDate?: string;
  }>(TransactionValidation.QUERY_STATISTIK),
  StatistikControllers.chartItem,
);

// Chart metode pembayaran
statistikRoute.get(
  "/chart-metode-pembayaran",
  authMiddleware,
  validationQuery<{
    startDate?: string;
    endDate?: string;
  }>(TransactionValidation.QUERY_STATISTIK),
  StatistikControllers.chartMetodePembayaran,
);

// Statistik top pelanggan
statistikRoute.get(
  "/top-pelanggan",
  authMiddleware,
  validationQuery<
    Pick<PaginationType, "page" | "limit" | "search"> & {
      startDate?: string;
      endDate?: string;
      kategori?: number;
      sortTotalTransaksi?: "desc" | "asc";
      sortTotalNilaiTransaksi?: "desc" | "asc";
    }
  >(StatistikValidations.QUERY_STATISTIK_TOP_PELANGGAN),
  StatistikControllers.statistikTopPelanggan,
);

// Statistik top produk
statistikRoute.get(
  "/top-produk",
  authMiddleware,
  validationQuery<
    Pick<PaginationType, "page" | "limit" | "search"> & {
      startDate?: string;
      endDate?: string;
      kategori?: number;
      sortQty?: "desc" | "asc";
      sortOmzet?: "desc" | "asc";
    }
  >(StatistikValidations.QUERY_STATISTIK_TOP_PRODUK),
  StatistikControllers.statistikTopProduk,
);

// Kebutuhan barang booking
statistikRoute.get(
  "/kebutuhan-barang-booking",
  authMiddleware,
  validationQuery<PaginationType & { kategori?: number }>(
    ProdukValidation.QUERY_WITH_KATEGORI,
  ),
  StatistikControllers.kebutuhanBarangBookingWithMeta,
);

// Statistik pantauan stok
statistikRoute.get(
  "/statistik-pantauan-stok",
  authMiddleware,
  validationQuery<{ kategori?: number }>(ProdukValidation.QUERY_KATEGORI_ID),
  StatistikControllers.statistikPantauanStok,
);

// Laporan sisa stok dan modal
statistikRoute.get(
  "/laporan-sisa",
  authMiddleware,
  StatistikControllers.statistikStokModal,
);

// Laporan penjualan produk
statistikRoute.get(
  "/laporan-penjualan-produk",
  authMiddleware,
  validationQuery<{
    sortQty?: "desc" | "asc";
    sortOmzet?: "desc" | "asc";
    sortLaba?: "desc" | "asc";
    startDate?: string;
    endDate?: string;
  }>(StatistikValidations.QUERY_STATISTIK_PENJUALAN_PRODUK),
  StatistikControllers.laporanPenjualanProduk,
);

// Laporan penjualan produk berdasarkan kategori
statistikRoute.get(
  "/laporan-penjualan-produk/kategori/:id",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  validationQuery<{
    sortQty?: "desc" | "asc";
    sortOmzet?: "desc" | "asc";
    sortLaba?: "desc" | "asc";
    startDate?: string;
    endDate?: string;
  }>(StatistikValidations.QUERY_STATISTIK_PENJUALAN_PRODUK),
  StatistikControllers.laporanPenjualanProdukByKategori,
);

// Statistik stok dan modal berdasarkan kategori
statistikRoute.get(
  "/stok-modal/kategori/:id",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  StatistikControllers.statistikStokModalDetailKategori,
);

export default statistikRoute;
