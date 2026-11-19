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
import { GlobalValidation } from "../validations/global.validation";
import { PaginationType } from "../models/pagination.model";
import { validationQuery } from "../middlewares/validationQuery.model";

const barangMasukDetailRoute: Router = Router();

// FIND DAFTAR BARANG MASUK BY ID
barangMasukDetailRoute.get(
  "/barang-masuk/:id",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  validationQuery<PaginationType>(GlobalValidation.QUERY),
  BarangMasukDetailControllers.findByBarangMasukId,
);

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
