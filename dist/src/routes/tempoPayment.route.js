"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const validation_middleware_1 = require("../middlewares/validation.middleware");
const tempoPayment_validation_1 = require("../validations/tempoPayment.validation");
const tempoPayment_controller_1 = require("../controllers/tempoPayment.controller");
const tempoPaymentRoute = (0, express_1.Router)();
// payment
tempoPaymentRoute.post("/", [auth_middleware_1.authMiddleware], (0, validation_middleware_1.validation)(tempoPayment_validation_1.TempoPaymentValidations.PAYMENT), tempoPayment_controller_1.TempoPaymentControllers.payment);
exports.default = tempoPaymentRoute;
