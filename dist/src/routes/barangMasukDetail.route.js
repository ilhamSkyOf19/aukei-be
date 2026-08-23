"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const validation_middleware_1 = require("../middlewares/validation.middleware");
const barangMasukDetail_validation_1 = require("../validations/barangMasukDetail.validation");
const barangMasukDetail_controller_1 = require("../controllers/barangMasukDetail.controller");
const validationParams_middleware_1 = require("../middlewares/validationParams.middleware");
const barangMasukDetailRoute = (0, express_1.Router)();
// create
barangMasukDetailRoute.post("/", auth_middleware_1.authMiddleware, (0, validation_middleware_1.validation)(barangMasukDetail_validation_1.BarangMasukDetailValidation.CREATE), barangMasukDetail_controller_1.BarangMasukDetailControllers.addBarangMasuk);
// update
barangMasukDetailRoute.patch("/:id/status/:status", auth_middleware_1.authMiddleware, (0, validationParams_middleware_1.validationParams)(barangMasukDetail_validation_1.BarangMasukDetailValidation.PARAMS_ID_AND_STATUS), (0, validation_middleware_1.validation)(barangMasukDetail_validation_1.BarangMasukDetailValidation.UPDATE), barangMasukDetail_controller_1.BarangMasukDetailControllers.updateBarangMasuk);
// delete
barangMasukDetailRoute.delete("/:id/status/:status", auth_middleware_1.authMiddleware, (0, validationParams_middleware_1.validationParams)(barangMasukDetail_validation_1.BarangMasukDetailValidation.PARAMS_ID_AND_STATUS), barangMasukDetail_controller_1.BarangMasukDetailControllers.deleteBarangMasuk);
// exp
exports.default = barangMasukDetailRoute;
