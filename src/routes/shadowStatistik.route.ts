import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware";
import { ShadowStatistikControllers } from "../controllers/shadowStatistik.controller";
import { validationParams } from "../middlewares/validationParams.middleware";
import { GlobalValidation } from "../validations/global.validation";
import { validationQuery } from "../middlewares/validationQuery.model";
import { TransactionValidation } from "../validations/transaction.validation";
import { PaginationType } from "../models/pagination.model";
import { StatistikValidations } from "../validations/statistik.validation";

const shadowStatistikRoute: Router = Router();

// statistik
shadowStatistikRoute.get(
  "/tempo/shadow/:id",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  ShadowStatistikControllers.tempoStatistik,
);

// statistik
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

// =====================================================
// CHART OMZET SHADOW
// =====================================================

shadowStatistikRoute.get(
  "/chart-omzet/shadow/:id",
  [authMiddleware],

  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),

  validationQuery<{
    startDate?: string;
    endDate?: string;
  }>(TransactionValidation.QUERY_STATISTIK),

  ShadowStatistikControllers.chartShadowOmzet,
);
// =====================================================
// CHART KAS MASUK SHADOW
// =====================================================

shadowStatistikRoute.get(
  "/chart-kas-masuk/shadow/:id",
  [authMiddleware],

  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),

  validationQuery<{
    startDate?: string;
    endDate?: string;
  }>(TransactionValidation.QUERY_STATISTIK),

  ShadowStatistikControllers.chartKasMasuk,
);

// =====================================================
// CHART MODAL SHADOW
// =====================================================

shadowStatistikRoute.get(
  "/chart-modal/shadow/:id",
  [authMiddleware],

  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),

  validationQuery<{
    startDate?: string;
    endDate?: string;
  }>(TransactionValidation.QUERY_STATISTIK),

  ShadowStatistikControllers.chartModal,
);

// =====================================================
// CHART LABA SHADOW
// =====================================================

shadowStatistikRoute.get(
  "/chart-laba/shadow/:id",
  [authMiddleware],

  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),

  validationQuery<{
    startDate?: string;
    endDate?: string;
  }>(TransactionValidation.QUERY_STATISTIK),

  ShadowStatistikControllers.chartLaba,
);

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

shadowStatistikRoute.get(
  "/laporan-penjualan-produk/shadow/:id",
  [authMiddleware],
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

shadowStatistikRoute.get(
  "/laporan-penjualan-produk/kategori/:kategoriId/shadow/:shadowId",
  [authMiddleware],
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
