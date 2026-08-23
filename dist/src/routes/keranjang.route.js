"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const acl_middleware_1 = require("../middlewares/acl.middleware");
const constant_types_1 = require("../types/constant.types");
const validation_middleware_1 = require("../middlewares/validation.middleware");
const validationParams_middleware_1 = require("../middlewares/validationParams.middleware");
const global_validation_1 = require("../validations/global.validation");
const keranjang_controller_1 = require("../controllers/keranjang.controller");
const keranjang_validation_1 = require("../validations/keranjang.validation");
const keranjangRoute = (0, express_1.Router)();
// create for keranjang
keranjangRoute.post("/", [auth_middleware_1.authMiddleware, (0, acl_middleware_1.aclMiddleware)([constant_types_1.ROLE_INTERNAL_TYPE.KASIR])], (0, validation_middleware_1.validation)(keranjang_validation_1.KeranjangValidations.CREATE), keranjang_controller_1.KeranjangControllers.create);
// update for keranjang
keranjangRoute.patch("/:id", [auth_middleware_1.authMiddleware, (0, acl_middleware_1.aclMiddleware)([constant_types_1.ROLE_INTERNAL_TYPE.KASIR])], (0, validationParams_middleware_1.validationParams)(global_validation_1.GlobalValidation.PARAMS_ID), (0, validation_middleware_1.validation)(keranjang_validation_1.KeranjangValidations.UPDATE), keranjang_controller_1.KeranjangControllers.update);
// find for keranjang by id pelanggan
keranjangRoute.get("/pelanggan/:pelangganId", [auth_middleware_1.authMiddleware], (0, validationParams_middleware_1.validationParams)(global_validation_1.GlobalValidation.PARAMS_PELANGGAN_ID), keranjang_controller_1.KeranjangControllers.findByPelangganId);
// delete by id and pelanggan id
keranjangRoute.delete("/:id/pelanggan/:pelangganId", [auth_middleware_1.authMiddleware, (0, acl_middleware_1.aclMiddleware)([constant_types_1.ROLE_INTERNAL_TYPE.KASIR])], (0, validationParams_middleware_1.validationParams)(keranjang_validation_1.KeranjangValidations.PARAMS_ID_AND_PELANGGAN_ID), keranjang_controller_1.KeranjangControllers.deleteByIdAndByPelanggan);
// delete by id and pelanggan id
keranjangRoute.delete("/:id", [auth_middleware_1.authMiddleware, (0, acl_middleware_1.aclMiddleware)([constant_types_1.ROLE_INTERNAL_TYPE.KASIR])], (0, validationParams_middleware_1.validationParams)(global_validation_1.GlobalValidation.PARAMS_ID), keranjang_controller_1.KeranjangControllers.deleteProdukInKeranjang);
// exp
exports.default = keranjangRoute;
