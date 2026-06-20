import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware";
import { aclMiddleware } from "../middlewares/acl.middleware";
import LimiterMiddleware from "../middlewares/limiter.middleware";
import { validation } from "../middlewares/validation.middleware";
import {
  LoginPenggunaInternalType,
  RegisterPenggunaInternalType,
} from "../models/penggunaInternal.model";
import { AuthValidations } from "../validations/auth.validation";
import { AuthControllers } from "../controllers/auth.controller";
import { ROLE_INTERNAL_TYPE } from "../types/constant.types";
import { validationParams } from "../middlewares/validationParams.middleware";

const authRoute: Router = Router();

// // login
authRoute.post(
  "/login",
  LimiterMiddleware.login(),
  validation<LoginPenggunaInternalType>(AuthValidations.LOGIN),
  AuthControllers.login,
);

// register
// authRoute.post(
//   "/register",
//   [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
//   validation<RegisterPenggunaInternalType>(AuthValidations.CREATE),
//   AuthControllers.register,
// );

// me
authRoute.get("/me", authMiddleware, AuthControllers.me);

// logout
authRoute.post("/logout", authMiddleware, AuthControllers.logout);

// delete account
authRoute.delete(
  "/:id",
  [authMiddleware, aclMiddleware([ROLE_INTERNAL_TYPE.OWNER])],
  validationParams<{ id: number }>(AuthValidations.PARAMS_ID),
  AuthControllers.delete,
);

export default authRoute;
