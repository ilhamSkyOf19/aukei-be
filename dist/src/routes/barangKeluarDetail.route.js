"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const validation_middleware_1 = require("../middlewares/validation.middleware");
const barangKeluarDetail_validation_1 = require("../validations/barangKeluarDetail.validation");
const barangKeluarDetail_controller_1 = require("../controllers/barangKeluarDetail.controller");
const validationParams_middleware_1 = require("../middlewares/validationParams.middleware");
const barangKeluarDetailRoute = (0, express_1.Router)();
// create
barangKeluarDetailRoute.post("/", auth_middleware_1.authMiddleware, (0, validation_middleware_1.validation)(barangKeluarDetail_validation_1.BarangKeluarDetailValidation.CREATE), barangKeluarDetail_controller_1.BarangKeluarDetailControllers.addBarangKeluar);
// update
barangKeluarDetailRoute.patch("/:id/status/:status", auth_middleware_1.authMiddleware, (0, validationParams_middleware_1.validationParams)(barangKeluarDetail_validation_1.BarangKeluarDetailValidation.PARAMS_ID_AND_STATUS), (0, validation_middleware_1.validation)(barangKeluarDetail_validation_1.BarangKeluarDetailValidation.UPDATE), barangKeluarDetail_controller_1.BarangKeluarDetailControllers.updateBarangKeluar);
// delete
barangKeluarDetailRoute.delete("/:id/status/:status", auth_middleware_1.authMiddleware, (0, validationParams_middleware_1.validationParams)(barangKeluarDetail_validation_1.BarangKeluarDetailValidation.PARAMS_ID_AND_STATUS), barangKeluarDetail_controller_1.BarangKeluarDetailControllers.deleteBarangKeluar);
// exp
exports.default = barangKeluarDetailRoute;
