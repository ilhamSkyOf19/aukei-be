import { Router, Request, Response } from "express";
import { paginate } from "../helpers/paginate";
import { InvoiceControllers } from "../controllers/invoice.controller";
import { validationParams } from "../middlewares/validationParams.middleware";
import { GlobalValidation } from "../validations/global.validation";

const invoiceRoute: Router = Router();

invoiceRoute.get(
  "/print/:id",
  validationParams<{ id: number }>(GlobalValidation.PARAMS_ID),
  InvoiceControllers.print,
);

export default invoiceRoute;
