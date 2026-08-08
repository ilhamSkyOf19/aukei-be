import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware";
import { RiwayatPengajuanReturnControllers } from "../controllers/riwayatPengajuanReturn.controller";
import { validationQuery } from "../middlewares/validationQuery.model";
import { PaginationType } from "../models/pagination.model";
import { GlobalValidation } from "../validations/global.validation";
import { validationParams } from "../middlewares/validationParams.middleware";

const riwayatPengajuanReturnRoute: Router = Router();

// find all
riwayatPengajuanReturnRoute.get(
  "/return-transaction/:id",
  authMiddleware,
  validationQuery<PaginationType>(GlobalValidation.QUERY),
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  RiwayatPengajuanReturnControllers.findAll,
);

// find all for highlight
riwayatPengajuanReturnRoute.get(
  "/highlight",
  authMiddleware,
  RiwayatPengajuanReturnControllers.findAllForHighlight,
);

// export
export default riwayatPengajuanReturnRoute;
