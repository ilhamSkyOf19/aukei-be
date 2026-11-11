import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware";
import { aclMiddleware } from "../middlewares/acl.middleware";
import LimiterMiddleware from "../middlewares/limiter.middleware";
import { validation } from "../middlewares/validation.middleware";
import {
  RequestLoginPenggunaInternalType,
  RequestRegisterPenggunaInternalType,
  RequestUpdateDataPenggunaType,
} from "../models/penggunaInternal.model";
import { AuthValidations } from "../validations/auth.validation";
import { AuthControllers } from "../controllers/auth.controller";
import { ROLE_INTERNAL_TYPE } from "../types/constant.types";
import { validationParams } from "../middlewares/validationParams.middleware";
import { GlobalValidation } from "../validations/global.validation";
import { resetPasswordMiddleware } from "../middlewares/resetPassword.middleware";

const authRoute: Router = Router();

authRoute.get("/me", authMiddleware, AuthControllers.me);

authRoute.post(
  "/login",
  LimiterMiddleware.login(),
  validation<RequestLoginPenggunaInternalType>(AuthValidations.LOGIN),
  AuthControllers.login,
);

authRoute.post("/refresh", LimiterMiddleware.login(), AuthControllers.refresh);

authRoute.post(
  "/register",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  validation<RequestRegisterPenggunaInternalType>(AuthValidations.CREATE),
  AuthControllers.register,
);

authRoute.post("/logout", authMiddleware, AuthControllers.logout);

authRoute.patch(
  "/password",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  validation<{ password: string }>(AuthValidations.UPDATE_PASSWORD),
  AuthControllers.updatePassword,
);

authRoute.patch(
  "/reset-password",
  resetPasswordMiddleware,
  validation<{ password: string }>(AuthValidations.UPDATE_PASSWORD),
  AuthControllers.updatePassword,
);

authRoute.patch(
  "/data-pengguna",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  validation<
    Partial<Pick<RequestUpdateDataPenggunaType, "email" | "nama" | "username">>
  >(AuthValidations.UPDATE_DATA_PENGGUNA),
  AuthControllers.updateDataPengguna,
);

authRoute.delete(
  "/:id",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  AuthControllers.delete,
);

export default authRoute;
