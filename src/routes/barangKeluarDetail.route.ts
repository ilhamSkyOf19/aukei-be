import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware";
import { aclMiddleware } from "../middlewares/acl.middleware";
import { ROLE_INTERNAL_TYPE } from "../types/constant.types";
import { validation } from "../middlewares/validation.middleware";
import { CreateBarangKeluarDetailType } from "../models/barangKeluarDetail.model";
import { BarangKeluarDetailValidation } from "../validations/barangKeluarDetail.validation";
import { BarangKeluarDetailControllers } from "../controllers/barangKeluarDetail.controller";

const barangKeluarDetailRoute: Router = Router();

// create
barangKeluarDetailRoute.post(
  "/",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  validation<CreateBarangKeluarDetailType>(BarangKeluarDetailValidation.CREATE),
  BarangKeluarDetailControllers.addBarangKeluar,
);

// exp
export default barangKeluarDetailRoute;
