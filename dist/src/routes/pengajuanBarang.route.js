"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const acl_middleware_1 = require("../middlewares/acl.middleware");
const constant_types_1 = require("../types/constant.types");
const validation_middleware_1 = require("../middlewares/validation.middleware");
const pengajuanBarang_validation_1 = require("../validations/pengajuanBarang.validation");
const pengajuanBarang_controller_1 = require("../controllers/pengajuanBarang.controller");
const validationQuery_model_1 = require("../middlewares/validationQuery.model");
const pengajuanBarangRoute = (0, express_1.Router)();
// verifikasi
pengajuanBarangRoute.post("/verifikasi", [auth_middleware_1.authMiddleware, (0, acl_middleware_1.aclMiddleware)([constant_types_1.ROLE_INTERNAL_TYPE.OWNER])], (0, validation_middleware_1.validation)(pengajuanBarang_validation_1.PengajuanBarangValidations.VERIFIKASI), pengajuanBarang_controller_1.PengajuanBarangControllers.verifikasi);
// cancel
pengajuanBarangRoute.post("/cancel-verifikasi", [auth_middleware_1.authMiddleware, (0, acl_middleware_1.aclMiddleware)([constant_types_1.ROLE_INTERNAL_TYPE.OWNER])], (0, validation_middleware_1.validation)(pengajuanBarang_validation_1.PengajuanBarangValidations.CANCEL), pengajuanBarang_controller_1.PengajuanBarangControllers.cancelVerifikasi);
// pengajuan
pengajuanBarangRoute.post("/", [auth_middleware_1.authMiddleware, (0, acl_middleware_1.aclMiddleware)([constant_types_1.ROLE_INTERNAL_TYPE.KASIR])], (0, validation_middleware_1.validation)(pengajuanBarang_validation_1.PengajuanBarangValidations.PENGAJUAN), pengajuanBarang_controller_1.PengajuanBarangControllers.pengajuan);
// get riwayat pengajuan
pengajuanBarangRoute.get("/", auth_middleware_1.authMiddleware, (0, validationQuery_model_1.validationQuery)(pengajuanBarang_validation_1.PengajuanBarangValidations.QUERY_RIWAYAT), pengajuanBarang_controller_1.PengajuanBarangControllers.findAll);
exports.default = pengajuanBarangRoute;
