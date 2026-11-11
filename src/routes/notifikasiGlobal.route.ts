import { Router } from "express";
import { NotifikasiGlobalControllers } from "../controllers/notifikasiGlobal.controller";
import { RiwayatStockOpnameControllers } from "../controllers/riwayatStockOpname.controller";
import { authMiddleware } from "../middlewares/auth.middleware";
import { validationQuery } from "../middlewares/validationQuery.model";
import { PaginationType } from "../models/pagination.model";
import { GlobalValidation } from "../validations/global.validation";

const notifikasiGlobalRoute: Router = Router();

// FIND ALL NOTIFIKASI PRODUK
notifikasiGlobalRoute.get(
  "/produk",
  authMiddleware,
  validationQuery<PaginationType>(GlobalValidation.QUERY),
  NotifikasiGlobalControllers.findAllNotifikasiProduk,
);

// FIND ALL NOTIFIKASI TEMPO
notifikasiGlobalRoute.get(
  "/tempo",
  authMiddleware,
  validationQuery<PaginationType>(GlobalValidation.QUERY),
  NotifikasiGlobalControllers.findAllNotifikasiTempo,
);

// FIND ALL NOTIFIKASI PENGAJUAN BARANG
notifikasiGlobalRoute.get(
  "/notifikasi-pengajuan-barang",
  authMiddleware,
  validationQuery<PaginationType>(GlobalValidation.QUERY),
  NotifikasiGlobalControllers.findAllNotifikasiPengajuanBarang,
);

// FIND ALL NOTIFIKASI RETURN
notifikasiGlobalRoute.get(
  "/notifikasi-return",
  authMiddleware,
  validationQuery<PaginationType>(GlobalValidation.QUERY),
  NotifikasiGlobalControllers.findAllNotifikasiReturn,
);

// FIND ALL NOTIFIKASI STOCK OPNAME
notifikasiGlobalRoute.get(
  "/notifikasi-stock-opname",
  authMiddleware,
  validationQuery<PaginationType>(GlobalValidation.QUERY),
  RiwayatStockOpnameControllers.findAllForNotifikasi,
);

// FIND ALL NOTIFIKASI GLOBAL
notifikasiGlobalRoute.get(
  "/",
  authMiddleware,
  NotifikasiGlobalControllers.findAll,
);

export default notifikasiGlobalRoute;
