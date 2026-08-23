"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const notifikasiGlobal_controller_1 = require("../controllers/notifikasiGlobal.controller");
const validationQuery_model_1 = require("../middlewares/validationQuery.model");
const global_validation_1 = require("../validations/global.validation");
const notifikasiGlobalRoute = (0, express_1.Router)();
// find all notifikasi produk
notifikasiGlobalRoute.get("/produk", [auth_middleware_1.authMiddleware], (0, validationQuery_model_1.validationQuery)(global_validation_1.GlobalValidation.QUERY), notifikasiGlobal_controller_1.NotifikasiGlobalControllers.findAllNotifikasiProduk);
// find all ntofikasi tempo
notifikasiGlobalRoute.get("/tempo", [auth_middleware_1.authMiddleware], (0, validationQuery_model_1.validationQuery)(global_validation_1.GlobalValidation.QUERY), notifikasiGlobal_controller_1.NotifikasiGlobalControllers.findAllNotifikasiTempo);
// find all notifikasi pengajuan barang
notifikasiGlobalRoute.get("/notifikasi-pengajuan-barang", auth_middleware_1.authMiddleware, (0, validationQuery_model_1.validationQuery)(global_validation_1.GlobalValidation.QUERY), notifikasiGlobal_controller_1.NotifikasiGlobalControllers.findAllNotifikasiPengajuanBarang);
// find all notifikasi return
notifikasiGlobalRoute.get("/notifikasi-return", auth_middleware_1.authMiddleware, (0, validationQuery_model_1.validationQuery)(global_validation_1.GlobalValidation.QUERY), notifikasiGlobal_controller_1.NotifikasiGlobalControllers.findAllNotifikasiReturn);
// find all
notifikasiGlobalRoute.get("/", [auth_middleware_1.authMiddleware], notifikasiGlobal_controller_1.NotifikasiGlobalControllers.findAll);
// exp
exports.default = notifikasiGlobalRoute;
