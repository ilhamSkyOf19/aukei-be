import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware";
import { SyncControllers } from "../controllers/sync.controller";

const syncRoute: Router = Router();

// get produk
syncRoute.get("/produk", authMiddleware, SyncControllers.getProduk);

// get pelanggan
syncRoute.get("/pelanggan", authMiddleware, SyncControllers.getPelanggan);

export default syncRoute;
