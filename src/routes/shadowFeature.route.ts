import { Router } from "express";

import { authMiddleware } from "../middlewares/auth.middleware";

import { aclMiddleware } from "../middlewares/acl.middleware";

import { ROLE_INTERNAL_TYPE } from "../types/constant.types";

import { validation } from "../middlewares/validation.middleware";

import {
  CreateShadowFeatureType,
  UpdateIsActiveShadowFeatureType,
} from "../models/shadowFeature.model";
import { ShadowFeatureControllers } from "../controllers/shadowFeature.controller";
import { ShadowFeatureValidation } from "../validations/shadowFeature.validation";
import { validationParams } from "../middlewares/validationParams.middleware";
import { GlobalValidation } from "../validations/global.validation";

const shadowFeatureRoute: Router = Router();

shadowFeatureRoute.post(
  "/",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],

  validation<CreateShadowFeatureType>(ShadowFeatureValidation.CREATE),

  ShadowFeatureControllers.create,
);

// update
shadowFeatureRoute.patch(
  "/:id/is-active",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  validation<UpdateIsActiveShadowFeatureType>(
    ShadowFeatureValidation.UPDATE_IS_ACTIVE,
  ),
  ShadowFeatureControllers.updateIsActive,
);

// update show navigation
shadowFeatureRoute.patch(
  "/:id/show-navigation",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  validation<{ showNavigation: boolean }>(
    ShadowFeatureValidation.UPDATE_SHOW_NAVIGATION,
  ),
  ShadowFeatureControllers.updateShowNavigation,
);

// find
shadowFeatureRoute.get(
  "/is-active",
  authMiddleware,
  ShadowFeatureControllers.findActive,
);

// find for choose
shadowFeatureRoute.get(
  "/for-choose",
  authMiddleware,
  ShadowFeatureControllers.findForChoose,
);

export default shadowFeatureRoute;
