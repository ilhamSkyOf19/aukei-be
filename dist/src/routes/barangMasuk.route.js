"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const acl_middleware_1 = require("../middlewares/acl.middleware");
const constant_types_1 = require("../types/constant.types");
const validation_middleware_1 = require("../middlewares/validation.middleware");
const barangMasuk_validation_1 = require("../validations/barangMasuk.validation");
const barangMasuk_controller_1 = require("../controllers/barangMasuk.controller");
const validationParams_middleware_1 = require("../middlewares/validationParams.middleware");
const validationQuery_model_1 = require("../middlewares/validationQuery.model");
const global_validation_1 = require("../validations/global.validation");
const barangMasukRoute = (0, express_1.Router)();
// create
barangMasukRoute.post("/", auth_middleware_1.authMiddleware, (0, validation_middleware_1.validation)(barangMasuk_validation_1.BarangMasukValidation.CREATE), barangMasuk_controller_1.BarangMasukControllers.create);
// update
barangMasukRoute.patch("/:id", auth_middleware_1.authMiddleware, (0, validation_middleware_1.validation)(barangMasuk_validation_1.BarangMasukValidation.UPDATE), (0, validationParams_middleware_1.validationParams)(global_validation_1.GlobalValidation.PARAMS_ID), barangMasuk_controller_1.BarangMasukControllers.update);
// find with all
barangMasukRoute.get("/author", [auth_middleware_1.authMiddleware, (0, acl_middleware_1.aclMiddleware)([constant_types_1.ROLE_INTERNAL_TYPE.OWNER])], (0, validationQuery_model_1.validationQuery)(global_validation_1.GlobalValidation.QUERY_WITH_RANGE_DATE), barangMasuk_controller_1.BarangMasukControllers.findAllWithAuthor);
// find all by author
barangMasukRoute.get("/by-author", [auth_middleware_1.authMiddleware, (0, acl_middleware_1.aclMiddleware)([constant_types_1.ROLE_INTERNAL_TYPE.KASIR])], (0, validationQuery_model_1.validationQuery)(global_validation_1.GlobalValidation.QUERY_WITH_RANGE_DATE), barangMasuk_controller_1.BarangMasukControllers.findAllByAuthor);
// find all
barangMasukRoute.get("/", [auth_middleware_1.authMiddleware, (0, acl_middleware_1.aclMiddleware)([constant_types_1.ROLE_INTERNAL_TYPE.OWNER])], (0, validationQuery_model_1.validationQuery)(global_validation_1.GlobalValidation.QUERY_WITH_RANGE_DATE), barangMasuk_controller_1.BarangMasukControllers.findAll);
// find by id
barangMasukRoute.get("/:id", auth_middleware_1.authMiddleware, (0, validationParams_middleware_1.validationParams)(global_validation_1.GlobalValidation.PARAMS_ID), barangMasuk_controller_1.BarangMasukControllers.findDetail);
// posted
barangMasukRoute.put("/:id/posted", [auth_middleware_1.authMiddleware, (0, acl_middleware_1.aclMiddleware)([constant_types_1.ROLE_INTERNAL_TYPE.OWNER])], (0, validationParams_middleware_1.validationParams)(global_validation_1.GlobalValidation.PARAMS_ID), barangMasuk_controller_1.BarangMasukControllers.posted);
// cancel posted
barangMasukRoute.put("/:id/cancel-posted", [auth_middleware_1.authMiddleware, (0, acl_middleware_1.aclMiddleware)([constant_types_1.ROLE_INTERNAL_TYPE.OWNER])], (0, validationParams_middleware_1.validationParams)(global_validation_1.GlobalValidation.PARAMS_ID), barangMasuk_controller_1.BarangMasukControllers.cancelPosted);
// delete many
barangMasukRoute.delete("/delete-many", auth_middleware_1.authMiddleware, (0, validation_middleware_1.validation)(global_validation_1.GlobalValidation.PARAMS_IDS), barangMasuk_controller_1.BarangMasukControllers.deleteMany);
// delete
barangMasukRoute.delete("/:id", auth_middleware_1.authMiddleware, (0, validationParams_middleware_1.validationParams)(global_validation_1.GlobalValidation.PARAMS_ID), barangMasuk_controller_1.BarangMasukControllers.delete);
// exp
exports.default = barangMasukRoute;
