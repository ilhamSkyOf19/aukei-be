import { Router } from "express";

import { authMiddleware } from "../middlewares/auth.middleware";
import { validationParams } from "../middlewares/validationParams.middleware";
import { validationQuery } from "../middlewares/validationQuery.model";

import { ShadowStatistikControllers } from "../controllers/shadowStatistik.controller";

import { PaginationType } from "../models/pagination.model";

import { GlobalValidation } from "../validations/global.validation";
import { TransactionValidation } from "../validations/transaction.validation";
import { StatistikValidations } from "../validations/statistik.validation";

const shadowStatistikRoute: Router = Router();

// Statistik tempo shadow
shadowStatistikRoute.get(
  "/tempo/shadow/:id",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  ShadowStatistikControllers.tempoStatistik,
);

// Statistik shadow dengan persentase
shadowStatistikRoute.get(
  "/statistik/shadow/:id",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  validationQuery<{
    startDate?: string;
    endDate?: string;
  }>(TransactionValidation.QUERY_STATISTIK),
  ShadowStatistikControllers.findShadowStatistikWithPersentaseType,
);

// Chart omzet shadow
shadowStatistikRoute.get(
  "/chart-omzet/shadow/:id",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  validationQuery<{
    startDate?: string;
    endDate?: string;
  }>(TransactionValidation.QUERY_STATISTIK),
  ShadowStatistikControllers.chartShadowOmzet,
);

// Chart kas masuk shadow
shadowStatistikRoute.get(
  "/chart-kas-masuk/shadow/:id",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  validationQuery<{
    startDate?: string;
    endDate?: string;
  }>(TransactionValidation.QUERY_STATISTIK),
  ShadowStatistikControllers.chartKasMasuk,
);

// Chart modal shadow
shadowStatistikRoute.get(
  "/chart-modal/shadow/:id",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  validationQuery<{
    startDate?: string;
    endDate?: string;
  }>(TransactionValidation.QUERY_STATISTIK),
  ShadowStatistikControllers.chartModal,
);

// Chart laba shadow
shadowStatistikRoute.get(
  "/chart-laba/shadow/:id",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  validationQuery<{
    startDate?: string;
    endDate?: string;
  }>(TransactionValidation.QUERY_STATISTIK),
  ShadowStatistikControllers.chartLaba,
);

// Statistik top pelanggan shadow
shadowStatistikRoute.get(
  "/top-pelanggan/shadow/:id",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  validationQuery<
    Pick<PaginationType, "page" | "limit" | "search"> & {
      startDate?: string;
      endDate?: string;
      kategori?: number;
      sortTotalTransaksi?: "desc" | "asc";
      sortTotalNilaiTransaksi?: "desc" | "asc";
    }
  >(StatistikValidations.QUERY_STATISTIK_TOP_PELANGGAN),
  ShadowStatistikControllers.statistikTopPelanggan,
);

// Statistik top produk shadow
shadowStatistikRoute.get(
  "/top-produk/shadow/:id",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  validationQuery<
    Pick<PaginationType, "page" | "limit" | "search"> & {
      startDate?: string;
      endDate?: string;
      kategori?: number;
      sortQty?: "desc" | "asc";
      sortOmzet?: "desc" | "asc";
    }
  >(StatistikValidations.QUERY_STATISTIK_TOP_PRODUK),
  ShadowStatistikControllers.statistikTopProduk,
);

// Laporan penjualan produk shadow
shadowStatistikRoute.get(
  "/laporan-penjualan-produk/shadow/:id",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  validationQuery<{
    sortQty?: "desc" | "asc";
    sortOmzet?: "desc" | "asc";
    sortLaba?: "desc" | "asc";
    startDate?: string;
    endDate?: string;
  }>(StatistikValidations.QUERY_STATISTIK_PENJUALAN_PRODUK),
  ShadowStatistikControllers.laporanPenjualanProduk,
);

// Laporan penjualan produk berdasarkan kategori shadow
shadowStatistikRoute.get(
  "/laporan-penjualan-produk/kategori/:kategoriId/shadow/:shadowId",
  authMiddleware,
  validationParams<{ kategoriId: number; shadowId: number }>(
    GlobalValidation.PARAMS_KATEGORI_ID_AND_SHADOW_ID,
  ),
  validationQuery<{
    sortQty?: "desc" | "asc";
    sortOmzet?: "desc" | "asc";
    sortLaba?: "desc" | "asc";
    startDate?: string;
    endDate?: string;
  }>(StatistikValidations.QUERY_STATISTIK_PENJUALAN_PRODUK),
  ShadowStatistikControllers.laporanPenjualanProdukByKategori,
);

export default shadowStatistikRoute;
