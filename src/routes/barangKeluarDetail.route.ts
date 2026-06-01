import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware";
import { aclMiddleware } from "../middlewares/acl.middleware";
import {
  ROLE_INTERNAL_TYPE,
  STATUS_INVENTORI_TYPE,
} from "../types/constant.types";
import { validation } from "../middlewares/validation.middleware";
import {
  CreateBarangKeluarDetailType,
  UpdateBarangKeluarDetailType,
} from "../models/barangKeluarDetail.model";
import { BarangKeluarDetailValidation } from "../validations/barangKeluarDetail.validation";
import { BarangKeluarDetailControllers } from "../controllers/barangKeluarDetail.controller";
import { validationParams } from "../middlewares/validationParams.middleware";
import { GlobalValidation } from "../validations/global.validation";

const barangKeluarDetailRoute: Router = Router();

// create
barangKeluarDetailRoute.post(
  "/",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  validation<CreateBarangKeluarDetailType>(BarangKeluarDetailValidation.CREATE),
  BarangKeluarDetailControllers.addBarangKeluar,
);

// update
barangKeluarDetailRoute.patch(
  "/:id/status/:status",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  validationParams<{ id: number; status: STATUS_INVENTORI_TYPE }>(
    BarangKeluarDetailValidation.PARAMS_ID_AND_STATUS,
  ),
  validation<UpdateBarangKeluarDetailType>(BarangKeluarDetailValidation.UPDATE),
  BarangKeluarDetailControllers.updateBarangKeluar,
);

// delete
barangKeluarDetailRoute.delete(
  "/:id/status/:status",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  validationParams<{ id: number; status: STATUS_INVENTORI_TYPE }>(
    BarangKeluarDetailValidation.PARAMS_ID_AND_STATUS,
  ),
  BarangKeluarDetailControllers.deleteBarangKeluar,
);

// exp
export default barangKeluarDetailRoute;
