"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const acl_middleware_1 = require("../middlewares/acl.middleware");
const constant_types_1 = require("../types/constant.types");
const validationQuery_model_1 = require("../middlewares/validationQuery.model");
const global_validation_1 = require("../validations/global.validation");
const pegawai_controller_1 = require("../controllers/pegawai.controller");
const validation_middleware_1 = require("../middlewares/validation.middleware");
const pegawai_validation_1 = require("../validations/pegawai.validation");
const validationParams_middleware_1 = require("../middlewares/validationParams.middleware");
const pegawaiRoute = (0, express_1.Router)();
// find all
pegawaiRoute.get("/", [auth_middleware_1.authMiddleware, (0, acl_middleware_1.aclMiddleware)([constant_types_1.ROLE_INTERNAL_TYPE.OWNER])], (0, validationQuery_model_1.validationQuery)(global_validation_1.GlobalValidation.QUERY), pegawai_controller_1.PegawaiControllers.findAll);
// create
pegawaiRoute.post("/", [auth_middleware_1.authMiddleware, (0, acl_middleware_1.aclMiddleware)([constant_types_1.ROLE_INTERNAL_TYPE.OWNER])], (0, validation_middleware_1.validation)(pegawai_validation_1.PegawaiValidations.CREATE), pegawai_controller_1.PegawaiControllers.create);
// update is active
pegawaiRoute.patch("/:id/active", [auth_middleware_1.authMiddleware, (0, acl_middleware_1.aclMiddleware)([constant_types_1.ROLE_INTERNAL_TYPE.OWNER])], (0, validationParams_middleware_1.validationParams)(global_validation_1.GlobalValidation.PARAMS_ID), (0, validation_middleware_1.validation)(pegawai_validation_1.PegawaiValidations.UPDATE_IS_ACTIVE), pegawai_controller_1.PegawaiControllers.updateIsActive);
// update
pegawaiRoute.patch("/:id", [auth_middleware_1.authMiddleware, (0, acl_middleware_1.aclMiddleware)([constant_types_1.ROLE_INTERNAL_TYPE.OWNER])], (0, validationParams_middleware_1.validationParams)(global_validation_1.GlobalValidation.PARAMS_ID), (0, validation_middleware_1.validation)(pegawai_validation_1.PegawaiValidations.UPDATE), pegawai_controller_1.PegawaiControllers.update);
// delete many
pegawaiRoute.delete("/delete-many", [auth_middleware_1.authMiddleware, (0, acl_middleware_1.aclMiddleware)([constant_types_1.ROLE_INTERNAL_TYPE.OWNER])], (0, validation_middleware_1.validation)(global_validation_1.GlobalValidation.PARAMS_IDS), pegawai_controller_1.PegawaiControllers.deleteMany);
// delete
pegawaiRoute.delete("/:id", [auth_middleware_1.authMiddleware, (0, acl_middleware_1.aclMiddleware)([constant_types_1.ROLE_INTERNAL_TYPE.OWNER])], (0, validationParams_middleware_1.validationParams)(global_validation_1.GlobalValidation.PARAMS_ID), pegawai_controller_1.PegawaiControllers.delete);
// exp
exports.default = pegawaiRoute;
