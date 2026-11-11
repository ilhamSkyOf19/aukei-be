import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware";
import { STATUS_INVENTORI_TYPE } from "../types/constant.types";
import { validation } from "../middlewares/validation.middleware";
import {
  RequestCreateBarangKeluarDetailType,
  RequestUpdateBarangKeluarDetailType,
} from "../models/barangKeluarDetail.model";
import { BarangKeluarDetailValidation } from "../validations/barangKeluarDetail.validation";
import { BarangKeluarDetailControllers } from "../controllers/barangKeluarDetail.controller";
import { validationParams } from "../middlewares/validationParams.middleware";

const barangKeluarDetailRoute: Router = Router();

// CREATE
barangKeluarDetailRoute.post(
  "/",
  authMiddleware,
  validation<RequestCreateBarangKeluarDetailType>(
    BarangKeluarDetailValidation.CREATE,
  ),
  BarangKeluarDetailControllers.addBarangKeluar,
);

// UPDATE
barangKeluarDetailRoute.patch(
  "/:id/status/:status",
  authMiddleware,
  validationParams<{ id: number; status: STATUS_INVENTORI_TYPE }>(
    BarangKeluarDetailValidation.PARAMS_ID_AND_STATUS,
  ),
  validation<RequestUpdateBarangKeluarDetailType>(
    BarangKeluarDetailValidation.UPDATE,
  ),
  BarangKeluarDetailControllers.updateBarangKeluar,
);

// DELETE
barangKeluarDetailRoute.delete(
  "/:id/status/:status",
  authMiddleware,
  validationParams<{ id: number; status: STATUS_INVENTORI_TYPE }>(
    BarangKeluarDetailValidation.PARAMS_ID_AND_STATUS,
  ),
  BarangKeluarDetailControllers.deleteBarangKeluar,
);

export default barangKeluarDetailRoute;
