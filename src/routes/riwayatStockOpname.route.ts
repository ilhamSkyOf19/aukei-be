import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware";
import { RiwayatStockOpnameControllers } from "../controllers/riwayatStockOpname.controller";

const riwayatStockOpnameRoute: Router = Router();

riwayatStockOpnameRoute.get(
  "/highlight",
  authMiddleware,
  RiwayatStockOpnameControllers.findAllForHighlight,
);

// export
export default riwayatStockOpnameRoute;
