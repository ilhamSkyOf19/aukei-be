"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.authMiddleware = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const response_type_1 = require("../types/response.type");
const env_1 = require("../utils/env/env");
const authMiddleware = (req, res, next) => {
    try {
        // get token from cookie
        const token = req.cookies?.token;
        // cek token
        if (!token)
            return response_type_1.ResponseResult.unauthorized(res, "Unauthorized");
        // get payload
        const payload = jsonwebtoken_1.default.verify(token, env_1.ENV.SECRET_KEY);
        // set request user
        req.data = {
            id: payload.id,
            nama: payload.nama,
            username: payload.username,
            role: payload.role,
        };
        // next
        next();
    }
    catch (error) {
        // error handler
        console.log(error);
        next(error);
    }
};
exports.authMiddleware = authMiddleware;
