import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware";
import { validation } from "../middlewares/validation.middleware";
import { RequestCreateTempoPaymentType } from "../models/tempoPayment.model";
import { TempoPaymentValidations } from "../validations/tempoPayment.validation";
import { TempoPaymentControllers } from "../controllers/tempoPayment.controller";

const tempoPaymentRoute: Router = Router();

// Pembayaran tempo
tempoPaymentRoute.post(
  "/",
  authMiddleware,
  validation<RequestCreateTempoPaymentType>(TempoPaymentValidations.PAYMENT),
  TempoPaymentControllers.payment,
);

export default tempoPaymentRoute;
