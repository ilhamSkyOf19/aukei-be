"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthControllers = void 0;
const response_type_1 = require("../types/response.type");
const penggunaInternal_service_1 = require("../services/penggunaInternal.service");
const jwt_1 = require("../utils/jwt");
const constant_types_1 = require("../types/constant.types");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
class AuthControllers {
    // register
    static async register(req, res, next) {
        try {
            const { nama, password, role, username } = req.body;
            const hashedPassword = await bcryptjs_1.default.hash(password, 10);
            const service = await penggunaInternal_service_1.PenggunaInternalServices.create({
                nama: nama.trim(),
                username: username.trim(),
                password: hashedPassword,
                role: role,
            });
            return response_type_1.ResponseResult.success(service, res, 201, "success register user");
        }
        catch (error) {
            next(error);
        }
    }
    // login
    static async login(req, res, next) {
        try {
            const { identifier, password: rawPassword } = req.body;
            const service = await penggunaInternal_service_1.PenggunaInternalServices.findByIdentifier({
                identifier: identifier.trim(),
            });
            if (!service)
                return response_type_1.ResponseResult.error(res, 400, "Data tidak valid");
            const isMatch = await bcryptjs_1.default.compare(rawPassword.trim(), service.password);
            if (!isMatch)
                return response_type_1.ResponseResult.error(res, 400, "Data tidak valid");
            const { password, ...payload } = service;
            const token = (0, jwt_1.generateAccessToken)(payload);
            res.cookie("token", token, {
                httpOnly: true,
                secure: process.env.NODE_ENV === "production",
                sameSite: "strict",
                maxAge: constant_types_1.COOKIE_MAX_AGE,
                path: "/api",
            });
            return response_type_1.ResponseResult.success(payload, res, 200, "success login user");
        }
        catch (error) {
            next(error);
        }
    }
    //   auth me
    static async me(req, res, next) {
        try {
            const data = req.data;
            if (!data)
                return response_type_1.ResponseResult.unauthorized(res, "Token not found");
            const service = await penggunaInternal_service_1.PenggunaInternalServices.findByIdAndRole({
                id: data.id,
                role: data.role,
            });
            if (!service)
                return response_type_1.ResponseResult.unauthorized(res, "Token not found");
            return response_type_1.ResponseResult.success(service, res, 200, "success login user");
        }
        catch (error) {
            next(error);
        }
    }
    // logout
    static async logout(req, res, next) {
        try {
            res.clearCookie("token", {
                path: "/api",
            });
            return response_type_1.ResponseResult.success(null, res, 200, "success logout user");
        }
        catch (error) {
            next(error);
        }
    }
    // delete
    static async delete(req, res, next) {
        try {
            // get id from params
            const { id } = res.locals.validatedParams;
            const findPengguna = await penggunaInternal_service_1.PenggunaInternalServices.findById(id);
            if (!findPengguna)
                return response_type_1.ResponseResult.error(res, 404, "User not found");
            // check if user is owner
            if (findPengguna.role === constant_types_1.ROLE_INTERNAL_TYPE.OWNER)
                return response_type_1.ResponseResult.forbidden(res, "Forbidden");
            await penggunaInternal_service_1.PenggunaInternalServices.delete(findPengguna.id);
            return response_type_1.ResponseResult.success(null, res, 200, "success delete user");
        }
        catch (error) {
            next(error);
        }
    }
}
exports.AuthControllers = AuthControllers;
