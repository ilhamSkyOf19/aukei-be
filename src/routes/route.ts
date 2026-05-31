import { Router } from "express";
import LimiterMiddleware from "../middlewares/limiter.middleware";
import authRoute from "./auth.route";
import kategoriProdukRoute from "./kategoriProduk.route";
import produkRoute from "./produk.route";
import pelangganRoute from "./pelanggan.route";

const appRoute: Router = Router();

// global route
// appRoute.use("/", (_req, res) => {
//   res.json({
//     message: "Hello World",
//   });
// });

// middleate limiter
appRoute.use(LimiterMiddleware.apiRegular());

// auth router
appRoute.use("/api/auth", authRoute);

// kategori produk router
appRoute.use("/api/kategori-produk", kategoriProdukRoute);

// produk router
appRoute.use("/api/produk", produkRoute);

// pelanggan router
appRoute.use("/api/pelanggan", pelangganRoute);

export default appRoute;
