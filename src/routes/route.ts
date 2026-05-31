import { Router } from "express";
import LimiterMiddleware from "../middlewares/limiter.middleware";
import authRoute from "./auth.route";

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

export default appRoute;
