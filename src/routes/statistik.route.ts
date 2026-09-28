import { Router } from "express";
import { TransactionValidation } from "../validations/transaction.validation";
import { StatistikControllers } from "../controllers/statistik.controller";
import { validationQuery } from "../middlewares/validationQuery.model";
import { authMiddleware } from "../middlewares/auth.middleware";
import {
  PAYMENT_METHOD_TYPE,
  TEMPO_STATUS_TYPE,
} from "../types/constant.types";
import { PaginationType } from "../models/pagination.model";
import { ProdukValidation } from "../validations/produk.validation";
import { StatistikValidations } from "../validations/statistik.validation";
import { validationParams } from "../middlewares/validationParams.middleware";
import { GlobalValidation } from "../validations/global.validation";

const statistikRoute: Router = Router();

// ringkasan transaction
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

// statistik with persentase
statistikRoute.get(
  "/statistik",
  [authMiddleware],
  validationQuery<{
    startDate?: string;
    endDate?: string;
  }>(TransactionValidation.QUERY_STATISTIK),
  StatistikControllers.findStatistikWithPersentaseType,
);

// chart omzet
statistikRoute.get(
  "/chart-omzet",
  [authMiddleware],
  validationQuery<{
    startDate?: string;
    endDate?: string;
  }>(TransactionValidation.QUERY_STATISTIK),
  StatistikControllers.chartOmzet,
);

// chart kas masuk
statistikRoute.get(
  "/chart-kas-masuk",
  [authMiddleware],
  validationQuery<{
    startDate?: string;
    endDate?: string;
  }>(TransactionValidation.QUERY_STATISTIK),
  StatistikControllers.chartKasMasuk,
);

// chart kerugian
statistikRoute.get(
  "/chart-kerugian",
  [authMiddleware],
  validationQuery<{
    startDate?: string;
    endDate?: string;
  }>(TransactionValidation.QUERY_STATISTIK),
  StatistikControllers.chartKerugian,
);

statistikRoute.get(
  "/chart-modal",
  [authMiddleware],
  validationQuery<{
    startDate?: string;
    endDate?: string;
  }>(TransactionValidation.QUERY_STATISTIK),
  StatistikControllers.chartModal,
);

statistikRoute.get(
  "/chart-laba",
  [authMiddleware],
  validationQuery<{
    startDate?: string;
    endDate?: string;
  }>(TransactionValidation.QUERY_STATISTIK),
  StatistikControllers.chartLaba,
);

statistikRoute.get(
  "/chart-produk",
  [authMiddleware],
  validationQuery<{
    startDate?: string;
    endDate?: string;
  }>(TransactionValidation.QUERY_STATISTIK),
  StatistikControllers.chartProduk,
);

statistikRoute.get(
  "/chart-barang-rusak",
  [authMiddleware],
  validationQuery<{
    startDate?: string;
    endDate?: string;
  }>(TransactionValidation.QUERY_STATISTIK),
  StatistikControllers.chartBarangRusak,
);

statistikRoute.get(
  "/chart-barang-hilang",
  [authMiddleware],
  validationQuery<{
    startDate?: string;
    endDate?: string;
  }>(TransactionValidation.QUERY_STATISTIK),
  StatistikControllers.chartBarangHilang,
);

statistikRoute.get(
  "/chart-item",
  [authMiddleware],
  validationQuery<{
    startDate?: string;
    endDate?: string;
  }>(TransactionValidation.QUERY_STATISTIK),
  StatistikControllers.chartItem,
);

statistikRoute.get(
  "/chart-metode-pembayaran",
  [authMiddleware],
  validationQuery<{
    startDate?: string;
    endDate?: string;
  }>(TransactionValidation.QUERY_STATISTIK),
  StatistikControllers.chartMetodePembayaran,
);

statistikRoute.get(
  "/top-pelanggan",
  [authMiddleware],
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

statistikRoute.get(
  "/top-produk",
  [authMiddleware],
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

// get kebutuhan barang
statistikRoute.get(
  "/kebutuhan-barang-booking",
  [authMiddleware],
  validationQuery<PaginationType & { kategori?: number }>(
    ProdukValidation.QUERY_WITH_KATEGORI,
  ),
  StatistikControllers.kebutuhanBarangBookingWithMeta,
);

// statistik pantauan stok
statistikRoute.get(
  "/statistik-pantauan-stok",
  [authMiddleware],
  validationQuery<{ kategori?: number }>(ProdukValidation.QUERY_KATEGORI_ID),
  StatistikControllers.statistikPantauanStok,
);

statistikRoute.get(
  "/laporan-sisa",
  [authMiddleware],
  StatistikControllers.statistikStokModal,
);

statistikRoute.get(
  "/laporan-penjualan-produk",
  [authMiddleware],
  validationQuery<{
    sortQty?: "desc" | "asc";
    sortOmzet?: "desc" | "asc";
    sortLaba?: "desc" | "asc";
    startDate?: string;
    endDate?: string;
  }>(StatistikValidations.QUERY_STATISTIK_PENJUALAN_PRODUK),
  StatistikControllers.laporanPenjualanProduk,
);

statistikRoute.get(
  "/laporan-penjualan-produk/kategori/:id",
  [authMiddleware],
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

statistikRoute.get(
  "/stok-modal/kategori/:id",
  [authMiddleware],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  StatistikControllers.statistikStokModalDetailKategori,
);

export default statistikRoute;
