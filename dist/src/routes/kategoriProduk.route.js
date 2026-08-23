"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const acl_middleware_1 = require("../middlewares/acl.middleware");
const validation_middleware_1 = require("../middlewares/validation.middleware");
const validationParams_middleware_1 = require("../middlewares/validationParams.middleware");
const constant_types_1 = require("../types/constant.types");
const kategoriProduk_controller_1 = require("../controllers/kategoriProduk.controller");
const kategoriProduk_validation_1 = require("../validations/kategoriProduk.validation");
const validationQuery_model_1 = require("../middlewares/validationQuery.model");
const global_validation_1 = require("../validations/global.validation");
const kategoriProdukRoute = (0, express_1.Router)();
// find all
kategoriProdukRoute.get("/", auth_middleware_1.authMiddleware, (0, validationQuery_model_1.validationQuery)(global_validation_1.GlobalValidation.QUERY), kategoriProduk_controller_1.KategoriProdukController.findAll);
// find all for choose
kategoriProdukRoute.get("/for-choose", auth_middleware_1.authMiddleware, kategoriProduk_controller_1.KategoriProdukController.forChoose);
// find by id
kategoriProdukRoute.get("/:id", auth_middleware_1.authMiddleware, (0, validationParams_middleware_1.validationParams)(kategoriProduk_validation_1.KategoriProdukValidations.PARAMS_ID), kategoriProduk_controller_1.KategoriProdukController.findById);
// create
kategoriProdukRoute.post("/", [auth_middleware_1.authMiddleware, (0, acl_middleware_1.aclMiddleware)([constant_types_1.ROLE_INTERNAL_TYPE.OWNER])], (0, validation_middleware_1.validation)(kategoriProduk_validation_1.KategoriProdukValidations.CREATE), kategoriProduk_controller_1.KategoriProdukController.create);
// update
kategoriProdukRoute.patch("/:id", [auth_middleware_1.authMiddleware, (0, acl_middleware_1.aclMiddleware)([constant_types_1.ROLE_INTERNAL_TYPE.OWNER])], (0, validationParams_middleware_1.validationParams)(kategoriProduk_validation_1.KategoriProdukValidations.PARAMS_ID), (0, validation_middleware_1.validation)(kategoriProduk_validation_1.KategoriProdukValidations.UPDATE), kategoriProduk_controller_1.KategoriProdukController.update);
// delete
kategoriProdukRoute.delete("/:id", [auth_middleware_1.authMiddleware, (0, acl_middleware_1.aclMiddleware)([constant_types_1.ROLE_INTERNAL_TYPE.OWNER])], (0, validationParams_middleware_1.validationParams)(kategoriProduk_validation_1.KategoriProdukValidations.PARAMS_ID), kategoriProduk_controller_1.KategoriProdukController.delete);
exports.default = kategoriProdukRoute;
