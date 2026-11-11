import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware";
import { STATUS_INVENTORI_TYPE } from "../types/constant.types";
import { validation } from "../middlewares/validation.middleware";
import {
  RequestCreateBarangMasukDetailType,
  RequestUpdateBarangMasukDetailType,
} from "../models/barangMasukDetail.model";
import { BarangMasukDetailValidation } from "../validations/barangMasukDetail.validation";
import { BarangMasukDetailControllers } from "../controllers/barangMasukDetail.controller";
import { validationParams } from "../middlewares/validationParams.middleware";

const barangMasukDetailRoute: Router = Router();

// CREATE
barangMasukDetailRoute.post(
  "/",
  authMiddleware,
  validation<RequestCreateBarangMasukDetailType>(
    BarangMasukDetailValidation.CREATE,
  ),
  BarangMasukDetailControllers.addBarangMasuk,
);

// UPDATE
barangMasukDetailRoute.patch(
  "/:id/status/:status",
  authMiddleware,
  validationParams<{ id: number; status: Lowercase<STATUS_INVENTORI_TYPE> }>(
    BarangMasukDetailValidation.PARAMS_ID_AND_STATUS,
  ),
  validation<RequestUpdateBarangMasukDetailType>(
    BarangMasukDetailValidation.UPDATE,
  ),
  BarangMasukDetailControllers.updateBarangMasuk,
);

// DELETE
barangMasukDetailRoute.delete(
  "/:id/status/:status",
  authMiddleware,
  validationParams<{ id: number; status: Lowercase<STATUS_INVENTORI_TYPE> }>(
    BarangMasukDetailValidation.PARAMS_ID_AND_STATUS,
  ),
  BarangMasukDetailControllers.deleteBarangMasuk,
);

export default barangMasukDetailRoute;
