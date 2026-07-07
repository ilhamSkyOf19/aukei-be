import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware";
import { aclMiddleware } from "../middlewares/acl.middleware";
import {
  ROLE_INTERNAL_TYPE,
  STATUS_INVENTORI_TYPE,
} from "../types/constant.types";
import { validation } from "../middlewares/validation.middleware";
import {
  CreateBarangMasukDetailType,
  UpdateBarangMasukDetailType,
} from "../models/barangMasukDetail.model";
import { BarangMasukDetailValidation } from "../validations/barangMasukDetail.validation";
import { BarangMasukDetailControllers } from "../controllers/barangMasukDetail.controller";
import { validationParams } from "../middlewares/validationParams.middleware";

const barangMasukDetailRoute: Router = Router();

// create
barangMasukDetailRoute.post(
  "/",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  validation<CreateBarangMasukDetailType>(BarangMasukDetailValidation.CREATE),
  BarangMasukDetailControllers.addBarangMasuk,
);

// update
barangMasukDetailRoute.patch(
  "/:id/status/:status",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  validationParams<{ id: number; status: Lowercase<STATUS_INVENTORI_TYPE> }>(
    BarangMasukDetailValidation.PARAMS_ID_AND_STATUS,
  ),
  validation<UpdateBarangMasukDetailType>(BarangMasukDetailValidation.UPDATE),
  BarangMasukDetailControllers.updateBarangMasuk,
);

// delete
barangMasukDetailRoute.delete(
  "/:id/status/:status",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  validationParams<{ id: number; status: Lowercase<STATUS_INVENTORI_TYPE> }>(
    BarangMasukDetailValidation.PARAMS_ID_AND_STATUS,
  ),
  BarangMasukDetailControllers.deleteBarangMasuk,
);

// exp
export default barangMasukDetailRoute;
