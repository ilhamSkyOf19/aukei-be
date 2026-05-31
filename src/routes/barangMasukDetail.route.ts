import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware";
import { aclMiddleware } from "../middlewares/acl.middleware";
import { ROLE_INTERNAL_TYPE } from "../types/constant.types";
import { validation } from "../middlewares/validation.middleware";
import { CreateBarangMasukDetailType } from "../models/barangMasukDetail.model";
import { BarangMasukDetailValidation } from "../validations/barangMasukDetail.validation";
import { BarangMasukDetailControllers } from "../controllers/barangMasukDetail.controller";

const barangMasukDetailRoute: Router = Router();

// create
barangMasukDetailRoute.post(
  "/",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  validation<CreateBarangMasukDetailType>(BarangMasukDetailValidation.CREATE),
  BarangMasukDetailControllers.addBarangMasuk,
);

// exp
export default barangMasukDetailRoute;
