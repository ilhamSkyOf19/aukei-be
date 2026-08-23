"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const produk_controller_1 = require("../controllers/produk.controller");
const validationParams_middleware_1 = require("../middlewares/validationParams.middleware");
const produk_validation_1 = require("../validations/produk.validation");
const acl_middleware_1 = require("../middlewares/acl.middleware");
const validation_middleware_1 = require("../middlewares/validation.middleware");
const constant_types_1 = require("../types/constant.types");
const validationQuery_model_1 = require("../middlewares/validationQuery.model");
const global_validation_1 = require("../validations/global.validation");
const file_service_1 = require("../services/file.service");
const produkRoute = (0, express_1.Router)();
// upload
// inisialisasi file service
const upload = file_service_1.FileService.upload({
    pathname: "produk",
    name: "produk",
    allowMimeTypes: ["image/jpeg", "image/jpg", "image/png", "image/webp"],
});
// find all
produkRoute.get("/pantauan-stok", auth_middleware_1.authMiddleware, (0, validationQuery_model_1.validationQuery)(produk_validation_1.ProdukValidation.QUERY_WITH_KATEGORI), produk_controller_1.ProdukControllers.pantauanStok);
// get modal harga
produkRoute.get("/:id/harga-modal", auth_middleware_1.authMiddleware, (0, validationParams_middleware_1.validationParams)(global_validation_1.GlobalValidation.PARAMS_ID), produk_controller_1.ProdukControllers.getModalHarga);
// find all
produkRoute.get("/", auth_middleware_1.authMiddleware, (0, validationQuery_model_1.validationQuery)(produk_validation_1.ProdukValidation.QUERY_WITH_KATEGORI), produk_controller_1.ProdukControllers.findAll);
// find all for choose
produkRoute.get("/for-choose", auth_middleware_1.authMiddleware, (0, validationQuery_model_1.validationQuery)(produk_validation_1.ProdukValidation.QUERY_SEARCH), produk_controller_1.ProdukControllers.findAllForChoose);
// find by pelanggan
produkRoute.get("/for-kasir", auth_middleware_1.authMiddleware, (0, validationQuery_model_1.validationQuery)(produk_validation_1.ProdukValidation.QUERY_FOR_KASIR), produk_controller_1.ProdukControllers.findAllForKasirWithPelanggan);
produkRoute.get("/:id", auth_middleware_1.authMiddleware, (0, validationParams_middleware_1.validationParams)(global_validation_1.GlobalValidation.PARAMS_ID), produk_controller_1.ProdukControllers.findById);
produkRoute.post("/", [auth_middleware_1.authMiddleware, (0, acl_middleware_1.aclMiddleware)([constant_types_1.ROLE_INTERNAL_TYPE.OWNER])], upload.single("img"), produk_controller_1.ProdukControllers.create);
// update harga jual
produkRoute.patch("/:id/harga-jual", [auth_middleware_1.authMiddleware, (0, acl_middleware_1.aclMiddleware)([constant_types_1.ROLE_INTERNAL_TYPE.OWNER])], (0, validationParams_middleware_1.validationParams)(global_validation_1.GlobalValidation.PARAMS_ID), (0, validation_middleware_1.validation)(produk_validation_1.ProdukValidation.UPDATE_HARGA_JUAL), produk_controller_1.ProdukControllers.updateHargaJual);
// update is active
produkRoute.patch("/:id/active", [auth_middleware_1.authMiddleware, (0, acl_middleware_1.aclMiddleware)([constant_types_1.ROLE_INTERNAL_TYPE.OWNER])], (0, validation_middleware_1.validation)(produk_validation_1.ProdukValidation.UPDATE_STATUS), (0, validationParams_middleware_1.validationParams)(global_validation_1.GlobalValidation.PARAMS_ID), produk_controller_1.ProdukControllers.updateIsActive);
produkRoute.patch("/:id", [auth_middleware_1.authMiddleware, (0, acl_middleware_1.aclMiddleware)([constant_types_1.ROLE_INTERNAL_TYPE.OWNER])], (0, validationParams_middleware_1.validationParams)(global_validation_1.GlobalValidation.PARAMS_ID), upload.single("img"), produk_controller_1.ProdukControllers.update);
produkRoute.delete("/:id", [auth_middleware_1.authMiddleware, (0, acl_middleware_1.aclMiddleware)([constant_types_1.ROLE_INTERNAL_TYPE.OWNER])], (0, validationParams_middleware_1.validationParams)(global_validation_1.GlobalValidation.PARAMS_ID), produk_controller_1.ProdukControllers.delete);
exports.default = produkRoute;
