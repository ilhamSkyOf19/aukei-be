import { Router } from "express";
import { TransactionValidation } from "../validations/transaction.validation";
import { StatistikControllers } from "../controllers/statistik.controller";
import { validationQuery } from "../middlewares/validationQuery.model";
import { authMiddleware } from "../middlewares/auth.middleware";
import { validationParams } from "../middlewares/validationParams.middleware";
import { GlobalValidation } from "../validations/global.validation";
import {
  PAYMENT_METHOD_TYPE,
  TEMPO_STATUS_TYPE,
} from "../types/constant.types";

const statistikRoute: Router = Router();

// ringkasan transaction
statistikRoute.get(
  "/ringkasan",
  [authMiddleware],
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
  validationQuery<{
    startDate?: string;
    endDate?: string;
  }>(TransactionValidation.QUERY_STATISTIK),
  StatistikControllers.statistikTopPelanggan,
);

statistikRoute.get(
  "/top-produk",
  [authMiddleware],
  validationQuery<{
    startDate?: string;
    endDate?: string;
  }>(TransactionValidation.QUERY_STATISTIK),
  StatistikControllers.statistikTopProduk,
);

export default statistikRoute;
