import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware";
import { aclMiddleware } from "../middlewares/acl.middleware";
import { ROLE_INTERNAL_TYPE } from "../types/constant.types";
import { validation } from "../middlewares/validation.middleware";
import {
  CreateBarangKeluarForRequestType,
  UpdateBarangKeluarForRequestType,
} from "../models/barangKeluar.model";
import { BarangKeluarValidation } from "../validations/barangKeluar.validation";
import { BarangKeluarControllers } from "../controllers/barangKeluar.controller";
import { validationParams } from "../middlewares/validationParams.middleware";
import { validationQuery } from "../middlewares/validationQuery.model";
import { PaginationType } from "../models/pagination.model";
import { GlobalValidation } from "../validations/global.validation";

const barangKeluarRoute: Router = Router();

// create
barangKeluarRoute.post(
  "/",
  authMiddleware,
  validation<CreateBarangKeluarForRequestType>(BarangKeluarValidation.CREATE),
  BarangKeluarControllers.create,
);

// update
barangKeluarRoute.patch(
  "/:id",
  authMiddleware,
  validation<UpdateBarangKeluarForRequestType>(BarangKeluarValidation.UPDATE),
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  BarangKeluarControllers.update,
);

// find all
barangKeluarRoute.get(
  "/author",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  validationQuery<PaginationType>(GlobalValidation.QUERY_WITH_RANGE_DATE),
  BarangKeluarControllers.findAllWithAuthor,
);

// find all by author
barangKeluarRoute.get(
  "/by-author",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.KASIR])],
  validationQuery<PaginationType>(GlobalValidation.QUERY_WITH_RANGE_DATE),
  BarangKeluarControllers.findAllByAuthor,
);

// find all
barangKeluarRoute.get(
  "/",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  validationQuery<PaginationType>(GlobalValidation.QUERY_WITH_RANGE_DATE),
  BarangKeluarControllers.findAll,
);

// find by id
barangKeluarRoute.get(
  "/:id",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  BarangKeluarControllers.findDetail,
);

// posted
barangKeluarRoute.put(
  "/:id/posted",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  BarangKeluarControllers.posted,
);

// cancel posted
barangKeluarRoute.put(
  "/:id/cancel-posted",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  BarangKeluarControllers.cancelPosted,
);

// delete many
barangKeluarRoute.delete(
  "/delete-many",
  authMiddleware,
  validation<{ ids: number[] }>(GlobalValidation.PARAMS_IDS),
  BarangKeluarControllers.deleteMany,
);

// delete
barangKeluarRoute.delete(
  "/:id",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  BarangKeluarControllers.delete,
);

// exp
export default barangKeluarRoute;
