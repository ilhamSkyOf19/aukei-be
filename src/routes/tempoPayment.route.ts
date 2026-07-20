import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware";
import { validation } from "../middlewares/validation.middleware";
import { CreateTempoPaymentType } from "../models/tempoPayment.model";
import { TempoPaymentValidations } from "../validations/tempoPayment.validation";
import { TempoPaymentControllers } from "../controllers/tempoPayment.controller";

const tempoPaymentRoute: Router = Router();

// payment
tempoPaymentRoute.post(
  "/",
  [authMiddleware],
  validation<CreateTempoPaymentType>(TempoPaymentValidations.PAYMENT),
  TempoPaymentControllers.payment,
);

export default tempoPaymentRoute;
