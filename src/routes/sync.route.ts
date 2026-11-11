import { Router } from "express";

import { authMiddleware } from "../middlewares/auth.middleware";
import { validation } from "../middlewares/validation.middleware";

import { SyncControllers } from "../controllers/sync.controller";

import { RequestSyncProdukType } from "../models/sync.model";

import { SyncValidations } from "../validations/sync.validation";

const syncRoute: Router = Router();

// Sinkronisasi produk
syncRoute.post(
  "/produk",
  authMiddleware,
  validation<RequestSyncProdukType>(SyncValidations.SYNC_PRODUK),
  SyncControllers.getProduk,
);

// Mendapatkan data pelanggan
syncRoute.get("/pelanggan", authMiddleware, SyncControllers.getPelanggan);

// Download gambar produk
syncRoute.get(
  "/image/:filename",
  authMiddleware,
  SyncControllers.getProdukImage,
);

export default syncRoute;
