import { Router } from "express";

import { authMiddleware } from "../middlewares/auth.middleware";
import { aclMiddleware } from "../middlewares/acl.middleware";
import { validation } from "../middlewares/validation.middleware";
import { validationParams } from "../middlewares/validationParams.middleware";

import { ROLE_INTERNAL_TYPE } from "../types/constant.types";

import {
  RequestCreateShadowFeatureType,
  RequestUpdateShadowFeatureStatusType,
} from "../models/shadowFeature.model";

import { ShadowFeatureControllers } from "../controllers/shadowFeature.controller";

import { ShadowFeatureValidation } from "../validations/shadowFeature.validation";
import { GlobalValidation } from "../validations/global.validation";

const shadowFeatureRoute: Router = Router();

// Membuat shadow feature
shadowFeatureRoute.post(
  "/",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  validation<RequestCreateShadowFeatureType>(ShadowFeatureValidation.CREATE),
  ShadowFeatureControllers.create,
);

// Memperbarui status aktif shadow feature
shadowFeatureRoute.patch(
  "/:id/is-active",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  validation<RequestUpdateShadowFeatureStatusType>(
    ShadowFeatureValidation.UPDATE_IS_ACTIVE,
  ),
  ShadowFeatureControllers.updateIsActive,
);

// Memperbarui visibilitas navigasi
shadowFeatureRoute.patch(
  "/:id/show-navigation",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  validation<{ showNavigation: boolean }>(
    ShadowFeatureValidation.UPDATE_SHOW_NAVIGATION,
  ),
  ShadowFeatureControllers.updateShowNavigation,
);

// Mendapatkan shadow feature yang aktif
shadowFeatureRoute.get(
  "/is-active",
  authMiddleware,
  ShadowFeatureControllers.findActive,
);

// Mendapatkan shadow feature untuk pilihan
shadowFeatureRoute.get(
  "/for-choose",
  authMiddleware,
  ShadowFeatureControllers.findForChoose,
);

export default shadowFeatureRoute;
