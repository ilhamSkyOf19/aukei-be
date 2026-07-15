import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware";
import { aclMiddleware } from "../middlewares/acl.middleware";
import { ROLE_INTERNAL_TYPE } from "../types/constant.types";
import { validation } from "../middlewares/validation.middleware";
import {
  CreateBarangMasukForRequestType,
  UpdateBarangMasukForRequestType,
} from "../models/barangMasuk.model";
import { BarangMasukValidation } from "../validations/barangMasuk.validation";
import { BarangMasukControllers } from "../controllers/barangMasuk.controller";
import { validationParams } from "../middlewares/validationParams.middleware";
import { validationQuery } from "../middlewares/validationQuery.model";
import { PaginationType } from "../models/pagination.model";
import { GlobalValidation } from "../validations/global.validation";

const barangMasukRoute: Router = Router();

// create
barangMasukRoute.post(
  "/",
  authMiddleware,
  validation<CreateBarangMasukForRequestType>(BarangMasukValidation.CREATE),
  BarangMasukControllers.create,
);

// update
barangMasukRoute.patch(
  "/:id",
  authMiddleware,
  validation<UpdateBarangMasukForRequestType>(BarangMasukValidation.UPDATE),
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  BarangMasukControllers.update,
);

// find with all
barangMasukRoute.get(
  "/author",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  validationQuery<PaginationType>(GlobalValidation.QUERY_WITH_RANGE_DATE),
  BarangMasukControllers.findAllWithAuthor,
);

// find all by author
barangMasukRoute.get(
  "/by-author",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.KASIR])],
  validationQuery<PaginationType>(GlobalValidation.QUERY_WITH_RANGE_DATE),
  BarangMasukControllers.findAllByAuthor,
);

// find all
barangMasukRoute.get(
  "/",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  validationQuery<PaginationType>(GlobalValidation.QUERY_WITH_RANGE_DATE),
  BarangMasukControllers.findAll,
);

// find by id
barangMasukRoute.get(
  "/:id",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  BarangMasukControllers.findDetail,
);

// posted
barangMasukRoute.put(
  "/:id/posted",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  BarangMasukControllers.posted,
);

// cancel posted
barangMasukRoute.put(
  "/:id/cancel-posted",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  BarangMasukControllers.cancelPosted,
);

// delete many
barangMasukRoute.delete(
  "/delete-many",
  authMiddleware,
  validation<{ ids: number[] }>(GlobalValidation.PARAMS_IDS),
  BarangMasukControllers.deleteMany,
);

// delete
barangMasukRoute.delete(
  "/:id",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  BarangMasukControllers.delete,
);

// exp
export default barangMasukRoute;
