"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const acl_middleware_1 = require("../middlewares/acl.middleware");
const constant_types_1 = require("../types/constant.types");
const validation_middleware_1 = require("../middlewares/validation.middleware");
const return_validation_1 = require("../validations/return.validation");
const return_controller_1 = require("../controllers/return.controller");
const validationQuery_model_1 = require("../middlewares/validationQuery.model");
const global_validation_1 = require("../validations/global.validation");
const validationParams_middleware_1 = require("../middlewares/validationParams.middleware");
const returnRoute = (0, express_1.Router)();
// pengajuan
returnRoute.post("/pengajuan", [auth_middleware_1.authMiddleware, (0, acl_middleware_1.aclMiddleware)([constant_types_1.ROLE_INTERNAL_TYPE.KASIR])], (0, validation_middleware_1.validation)(return_validation_1.ReturnValidations.PENGAJUAN), return_controller_1.ReturnControllers.pengajuan);
// verifikasi
returnRoute.post("/verifikasi", [auth_middleware_1.authMiddleware, (0, acl_middleware_1.aclMiddleware)([constant_types_1.ROLE_INTERNAL_TYPE.OWNER])], (0, validation_middleware_1.validation)(return_validation_1.ReturnValidations.VERIFIKASI), return_controller_1.ReturnControllers.verifikasi);
returnRoute.post("/cancel-verifikasi", [auth_middleware_1.authMiddleware, (0, acl_middleware_1.aclMiddleware)([constant_types_1.ROLE_INTERNAL_TYPE.OWNER])], (0, validation_middleware_1.validation)(return_validation_1.ReturnValidations.KODE_REFERENSI), return_controller_1.ReturnControllers.cancelVerifikasi);
// find all by transaction id
returnRoute.get("/transaction/:id", [auth_middleware_1.authMiddleware], (0, validationParams_middleware_1.validationParams)(global_validation_1.GlobalValidation.PARAMS_ID), (0, validationQuery_model_1.validationQuery)(return_validation_1.ReturnValidations.QUERY_WITH_STATUS), return_controller_1.ReturnControllers.findAll);
// find by id
returnRoute.get("/:id/return-details", [auth_middleware_1.authMiddleware], (0, validationParams_middleware_1.validationParams)(global_validation_1.GlobalValidation.PARAMS_ID), return_controller_1.ReturnControllers.findAllByReturnTransactionId);
// find by id
returnRoute.get("/:id", [auth_middleware_1.authMiddleware], (0, validationParams_middleware_1.validationParams)(global_validation_1.GlobalValidation.PARAMS_ID), return_controller_1.ReturnControllers.findById);
// delete by id
returnRoute.delete("/:id", [auth_middleware_1.authMiddleware], (0, validationParams_middleware_1.validationParams)(global_validation_1.GlobalValidation.PARAMS_ID), return_controller_1.ReturnControllers.delete);
// update
returnRoute.put("/:id", [auth_middleware_1.authMiddleware], (0, validationParams_middleware_1.validationParams)(global_validation_1.GlobalValidation.PARAMS_ID), (0, validation_middleware_1.validation)(return_validation_1.ReturnValidations.CREATE), return_controller_1.ReturnControllers.update);
// create
returnRoute.post("/", auth_middleware_1.authMiddleware, (0, validation_middleware_1.validation)(return_validation_1.ReturnValidations.CREATE), return_controller_1.ReturnControllers.create);
exports.default = returnRoute;
