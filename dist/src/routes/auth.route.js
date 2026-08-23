"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const acl_middleware_1 = require("../middlewares/acl.middleware");
const limiter_middleware_1 = __importDefault(require("../middlewares/limiter.middleware"));
const validation_middleware_1 = require("../middlewares/validation.middleware");
const auth_validation_1 = require("../validations/auth.validation");
const auth_controller_1 = require("../controllers/auth.controller");
const constant_types_1 = require("../types/constant.types");
const validationParams_middleware_1 = require("../middlewares/validationParams.middleware");
const authRoute = (0, express_1.Router)();
// // login
authRoute.post("/login", limiter_middleware_1.default.login(), (0, validation_middleware_1.validation)(auth_validation_1.AuthValidations.LOGIN), auth_controller_1.AuthControllers.login);
// register
authRoute.post("/register", [auth_middleware_1.authMiddleware, (0, acl_middleware_1.aclMiddleware)([constant_types_1.ROLE_INTERNAL_TYPE.OWNER])], (0, validation_middleware_1.validation)(auth_validation_1.AuthValidations.CREATE), auth_controller_1.AuthControllers.register);
// me
authRoute.get("/me", auth_middleware_1.authMiddleware, auth_controller_1.AuthControllers.me);
// logout
authRoute.post("/logout", auth_middleware_1.authMiddleware, auth_controller_1.AuthControllers.logout);
// delete account
authRoute.delete("/:id", [auth_middleware_1.authMiddleware, (0, acl_middleware_1.aclMiddleware)([constant_types_1.ROLE_INTERNAL_TYPE.OWNER])], (0, validationParams_middleware_1.validationParams)(auth_validation_1.AuthValidations.PARAMS_ID), auth_controller_1.AuthControllers.delete);
exports.default = authRoute;
