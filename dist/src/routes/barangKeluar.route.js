"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const acl_middleware_1 = require("../middlewares/acl.middleware");
const constant_types_1 = require("../types/constant.types");
const validation_middleware_1 = require("../middlewares/validation.middleware");
const barangKeluar_validation_1 = require("../validations/barangKeluar.validation");
const barangKeluar_controller_1 = require("../controllers/barangKeluar.controller");
const validationParams_middleware_1 = require("../middlewares/validationParams.middleware");
const validationQuery_model_1 = require("../middlewares/validationQuery.model");
const global_validation_1 = require("../validations/global.validation");
const barangKeluarRoute = (0, express_1.Router)();
// create
barangKeluarRoute.post("/", auth_middleware_1.authMiddleware, (0, validation_middleware_1.validation)(barangKeluar_validation_1.BarangKeluarValidation.CREATE), barangKeluar_controller_1.BarangKeluarControllers.create);
// update
barangKeluarRoute.patch("/:id", auth_middleware_1.authMiddleware, (0, validation_middleware_1.validation)(barangKeluar_validation_1.BarangKeluarValidation.UPDATE), (0, validationParams_middleware_1.validationParams)(global_validation_1.GlobalValidation.PARAMS_ID), barangKeluar_controller_1.BarangKeluarControllers.update);
// find all
barangKeluarRoute.get("/author", [auth_middleware_1.authMiddleware, (0, acl_middleware_1.aclMiddleware)([constant_types_1.ROLE_INTERNAL_TYPE.OWNER])], (0, validationQuery_model_1.validationQuery)(global_validation_1.GlobalValidation.QUERY_WITH_RANGE_DATE), barangKeluar_controller_1.BarangKeluarControllers.findAllWithAuthor);
// find all by author
barangKeluarRoute.get("/by-author", [auth_middleware_1.authMiddleware, (0, acl_middleware_1.aclMiddleware)([constant_types_1.ROLE_INTERNAL_TYPE.KASIR])], (0, validationQuery_model_1.validationQuery)(global_validation_1.GlobalValidation.QUERY_WITH_RANGE_DATE), barangKeluar_controller_1.BarangKeluarControllers.findAllByAuthor);
// find all
barangKeluarRoute.get("/", [auth_middleware_1.authMiddleware, (0, acl_middleware_1.aclMiddleware)([constant_types_1.ROLE_INTERNAL_TYPE.OWNER])], (0, validationQuery_model_1.validationQuery)(global_validation_1.GlobalValidation.QUERY_WITH_RANGE_DATE), barangKeluar_controller_1.BarangKeluarControllers.findAll);
// find by id
barangKeluarRoute.get("/:id", auth_middleware_1.authMiddleware, (0, validationParams_middleware_1.validationParams)(global_validation_1.GlobalValidation.PARAMS_ID), barangKeluar_controller_1.BarangKeluarControllers.findDetail);
// posted
barangKeluarRoute.put("/:id/posted", [auth_middleware_1.authMiddleware, (0, acl_middleware_1.aclMiddleware)([constant_types_1.ROLE_INTERNAL_TYPE.OWNER])], (0, validationParams_middleware_1.validationParams)(global_validation_1.GlobalValidation.PARAMS_ID), barangKeluar_controller_1.BarangKeluarControllers.posted);
// cancel posted
barangKeluarRoute.put("/:id/cancel-posted", [auth_middleware_1.authMiddleware, (0, acl_middleware_1.aclMiddleware)([constant_types_1.ROLE_INTERNAL_TYPE.OWNER])], (0, validationParams_middleware_1.validationParams)(global_validation_1.GlobalValidation.PARAMS_ID), barangKeluar_controller_1.BarangKeluarControllers.cancelPosted);
// delete many
barangKeluarRoute.delete("/delete-many", auth_middleware_1.authMiddleware, (0, validation_middleware_1.validation)(global_validation_1.GlobalValidation.PARAMS_IDS), barangKeluar_controller_1.BarangKeluarControllers.deleteMany);
// delete
barangKeluarRoute.delete("/:id", auth_middleware_1.authMiddleware, (0, validationParams_middleware_1.validationParams)(global_validation_1.GlobalValidation.PARAMS_ID), barangKeluar_controller_1.BarangKeluarControllers.delete);
// exp
exports.default = barangKeluarRoute;
