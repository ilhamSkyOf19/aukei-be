import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware";
import { NotifikasiGlobalControllers } from "../controllers/notifikasiGlobal.controller";
import { validationQuery } from "../middlewares/validationQuery.model";
import { PaginationType } from "../models/pagination.model";
import { GlobalValidation } from "../validations/global.validation";
import { RiwayatStockOpnameControllers } from "../controllers/riwayatStockOpname.controller";

const notifikasiGlobalRoute: Router = Router();

// find all notifikasi produk
notifikasiGlobalRoute.get(
  "/produk",
  [authMiddleware],
  validationQuery<PaginationType>(GlobalValidation.QUERY),
  NotifikasiGlobalControllers.findAllNotifikasiProduk,
);

// find all ntofikasi tempo
notifikasiGlobalRoute.get(
  "/tempo",
  [authMiddleware],
  validationQuery<PaginationType>(GlobalValidation.QUERY),
  NotifikasiGlobalControllers.findAllNotifikasiTempo,
);

// find all notifikasi pengajuan barang
notifikasiGlobalRoute.get(
  "/notifikasi-pengajuan-barang",
  authMiddleware,
  validationQuery<PaginationType>(GlobalValidation.QUERY),
  NotifikasiGlobalControllers.findAllNotifikasiPengajuanBarang,
);

// find all notifikasi return
notifikasiGlobalRoute.get(
  "/notifikasi-return",
  authMiddleware,
  validationQuery<PaginationType>(GlobalValidation.QUERY),
  NotifikasiGlobalControllers.findAllNotifikasiReturn,
);

// find all notifikasi return
notifikasiGlobalRoute.get(
  "/notifikasi-stock-opname",
  authMiddleware,
  validationQuery<PaginationType>(GlobalValidation.QUERY),
  RiwayatStockOpnameControllers.findAllForNotifikasi,
);

// find all notifikasi return
notifikasiGlobalRoute.get(
  "/notifikasi-return",
  authMiddleware,
  validationQuery<PaginationType>(GlobalValidation.QUERY),
  NotifikasiGlobalControllers.findAllNotifikasiReturn,
);

// find all
notifikasiGlobalRoute.get(
  "/",
  [authMiddleware],
  NotifikasiGlobalControllers.findAll,
);

// exp
export default notifikasiGlobalRoute;
