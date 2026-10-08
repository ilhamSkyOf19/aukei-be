import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware";
import { STATUS_INVENTORI_TYPE } from "../types/constant.types";
import { validation } from "../middlewares/validation.middleware";
import {
  CreateBarangMasukDetailType,
  UpdateBarangMasukDetailType,
} from "../models/barangMasukDetail.model";
import { BarangMasukDetailValidation } from "../validations/barangMasukDetail.validation";
import { BarangMasukDetailControllers } from "../controllers/barangMasukDetail.controller";
import { validationParams } from "../middlewares/validationParams.middleware";

const barangMasukDetailRoute: Router = Router();

barangMasukDetailRoute.post(
  "/",
  authMiddleware,
  validation<CreateBarangMasukDetailType>(BarangMasukDetailValidation.CREATE),
  BarangMasukDetailControllers.addBarangMasuk,
);

barangMasukDetailRoute.patch(
  "/:id/status/:status",
  authMiddleware,
  validationParams<{ id: number; status: Lowercase<STATUS_INVENTORI_TYPE> }>(
    BarangMasukDetailValidation.PARAMS_ID_AND_STATUS,
  ),
  validation<UpdateBarangMasukDetailType>(BarangMasukDetailValidation.UPDATE),
  BarangMasukDetailControllers.updateBarangMasuk,
);

barangMasukDetailRoute.delete(
  "/:id/status/:status",
  authMiddleware,
  validationParams<{ id: number; status: Lowercase<STATUS_INVENTORI_TYPE> }>(
    BarangMasukDetailValidation.PARAMS_ID_AND_STATUS,
  ),
  BarangMasukDetailControllers.deleteBarangMasuk,
);

export default barangMasukDetailRoute;
