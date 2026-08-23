"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const riwayatPengajuanReturn_controller_1 = require("../controllers/riwayatPengajuanReturn.controller");
const validationQuery_model_1 = require("../middlewares/validationQuery.model");
const global_validation_1 = require("../validations/global.validation");
const validationParams_middleware_1 = require("../middlewares/validationParams.middleware");
const riwayatPengajuanReturnRoute = (0, express_1.Router)();
// find all
riwayatPengajuanReturnRoute.get("/return-transaction/:id", auth_middleware_1.authMiddleware, (0, validationQuery_model_1.validationQuery)(global_validation_1.GlobalValidation.QUERY), (0, validationParams_middleware_1.validationParams)(global_validation_1.GlobalValidation.PARAMS_ID), riwayatPengajuanReturn_controller_1.RiwayatPengajuanReturnControllers.findAll);
// find all for highlight
riwayatPengajuanReturnRoute.get("/highlight", auth_middleware_1.authMiddleware, riwayatPengajuanReturn_controller_1.RiwayatPengajuanReturnControllers.findAllForHighlight);
// export
exports.default = riwayatPengajuanReturnRoute;
