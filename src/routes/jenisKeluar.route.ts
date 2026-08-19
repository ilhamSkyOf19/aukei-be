import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware";
import { JenisKeluarControllers } from "../controllers/jenisKeluar.controller";
import { aclMiddleware } from "../middlewares/acl.middleware";
import { ROLE_INTERNAL_TYPE } from "../types/constant.types";
import { validation } from "../middlewares/validation.middleware";
import { CreateJenisKeluarType } from "../models/jenisKeluar.model";
import { JenisKeluarValidation } from "../validations/jenisKeluar.validation";
import { validationParams } from "../middlewares/validationParams.middleware";
import { GlobalValidation } from "../validations/global.validation";

const jenisKeluarRoute: Router = Router();

// find by id
jenisKeluarRoute.get(
  "/:id",
  authMiddleware,
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  JenisKeluarControllers.findById,
);

// find all
jenisKeluarRoute.get("/", authMiddleware, JenisKeluarControllers.findAll);

// create
jenisKeluarRoute.post(
  "/",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  validation<CreateJenisKeluarType>(JenisKeluarValidation.CREATE),
  JenisKeluarControllers.create,
);

// update
jenisKeluarRoute.patch(
  "/:id",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  validation<CreateJenisKeluarType>(JenisKeluarValidation.CREATE),
  JenisKeluarControllers.update,
);

// delete
jenisKeluarRoute.delete(
  "/:id",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  JenisKeluarControllers.delete,
);

export default jenisKeluarRoute;
