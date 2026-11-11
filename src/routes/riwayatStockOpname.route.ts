import { Router } from "express";

import { authMiddleware } from "../middlewares/auth.middleware";

import { RiwayatStockOpnameControllers } from "../controllers/riwayatStockOpname.controller";

const riwayatStockOpnameRoute: Router = Router();

// Mendapatkan riwayat stock opname untuk highlight
riwayatStockOpnameRoute.get(
  "/highlight",
  authMiddleware,
  RiwayatStockOpnameControllers.findAllForHighlight,
);

export default riwayatStockOpnameRoute;
