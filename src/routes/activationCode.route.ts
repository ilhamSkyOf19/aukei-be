import { Router } from "express";
import {
  RequestActivationCodeType,
  RequestSendEmailType,
} from "../models/activationCode.model";
import { ActivationCodeValidation } from "../validations/activationCode.validation";
import { ActivationCodeController } from "../controllers/activationCode.controller";
import LimiterMiddleware from "../middlewares/limiter.middleware";
import { validation } from "../middlewares/validation.middleware";
import { resetPasswordMiddleware } from "../middlewares/resetPassword.middleware";

const activationCodeRoute: Router = Router();

activationCodeRoute.post(
  "/send-code",
  LimiterMiddleware.activation(),
  validation<RequestSendEmailType>(ActivationCodeValidation.CREATE),
  ActivationCodeController.create,
);

activationCodeRoute.post(
  "/resend-code",
  LimiterMiddleware.activation(),
  validation<RequestSendEmailType>(ActivationCodeValidation.CREATE),
  ActivationCodeController.resend,
);

activationCodeRoute.post(
  "/verify",
  LimiterMiddleware.activation(),
  validation<RequestSendEmailType & RequestActivationCodeType>(
    ActivationCodeValidation.VERIFY,
  ),
  ActivationCodeController.verifyCode,
);

activationCodeRoute.get(
  "/cek-token",
  resetPasswordMiddleware,
  ActivationCodeController.cekToken,
);

export default activationCodeRoute;
