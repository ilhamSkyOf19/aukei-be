"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_rate_limit_1 = __importDefault(require("express-rate-limit"));
const response_type_1 = require("../types/response.type");
class LimiterMiddleware {
    // login
    static login() {
        return (0, express_rate_limit_1.default)({
            windowMs: 15 * 60 * 1000, // 15 minutes
            max: 10,
            skipSuccessfulRequests: true,
            standardHeaders: true,
            legacyHeaders: false,
            handler: (req, res) => {
                const resetTime = req.rateLimit?.resetTime;
                if (resetTime) {
                    const minutesLeft = Math.ceil((resetTime.getTime() - Date.now()) / 60000);
                    return response_type_1.ResponseResult.error(res, 429, `Terlalu banyak percobaan login. Silakan coba lagi dalam ${minutesLeft} menit.`);
                }
                // Fallback jika resetTime tidak ada
                return response_type_1.ResponseResult.error(res, 429, "Terlalu banyak percobaan login. Silakan coba lagi dalam 15 menit.");
            },
        });
    }
    // api standart
    static apiRegular() {
        return (0, express_rate_limit_1.default)({
            windowMs: 60 * 60 * 1000, // 1 hour
            max: 2000,
            standardHeaders: true,
            legacyHeaders: false,
            handler: (_req, res) => {
                return response_type_1.ResponseResult.error(res, 429, "Akses ditolak. Terlalu banyak permintaan.");
            },
        });
    }
}
exports.default = LimiterMiddleware;
