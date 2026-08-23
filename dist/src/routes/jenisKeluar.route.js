"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const jenisKeluar_controller_1 = require("../controllers/jenisKeluar.controller");
const acl_middleware_1 = require("../middlewares/acl.middleware");
const constant_types_1 = require("../types/constant.types");
const validation_middleware_1 = require("../middlewares/validation.middleware");
const jenisKeluar_validation_1 = require("../validations/jenisKeluar.validation");
const validationParams_middleware_1 = require("../middlewares/validationParams.middleware");
const global_validation_1 = require("../validations/global.validation");
const jenisKeluarRoute = (0, express_1.Router)();
// find by id
jenisKeluarRoute.get("/:id", auth_middleware_1.authMiddleware, (0, validationParams_middleware_1.validationParams)(global_validation_1.GlobalValidation.PARAMS_ID), jenisKeluar_controller_1.JenisKeluarControllers.findById);
// find all
jenisKeluarRoute.get("/", auth_middleware_1.authMiddleware, jenisKeluar_controller_1.JenisKeluarControllers.findAll);
// create
jenisKeluarRoute.post("/", [auth_middleware_1.authMiddleware, (0, acl_middleware_1.aclMiddleware)([constant_types_1.ROLE_INTERNAL_TYPE.OWNER])], (0, validation_middleware_1.validation)(jenisKeluar_validation_1.JenisKeluarValidation.CREATE), jenisKeluar_controller_1.JenisKeluarControllers.create);
// update
jenisKeluarRoute.patch("/:id", [auth_middleware_1.authMiddleware, (0, acl_middleware_1.aclMiddleware)([constant_types_1.ROLE_INTERNAL_TYPE.OWNER])], (0, validationParams_middleware_1.validationParams)(global_validation_1.GlobalValidation.PARAMS_ID), (0, validation_middleware_1.validation)(jenisKeluar_validation_1.JenisKeluarValidation.CREATE), jenisKeluar_controller_1.JenisKeluarControllers.update);
// delete
jenisKeluarRoute.delete("/:id", [auth_middleware_1.authMiddleware, (0, acl_middleware_1.aclMiddleware)([constant_types_1.ROLE_INTERNAL_TYPE.OWNER])], (0, validationParams_middleware_1.validationParams)(global_validation_1.GlobalValidation.PARAMS_ID), jenisKeluar_controller_1.JenisKeluarControllers.delete);
exports.default = jenisKeluarRoute;
