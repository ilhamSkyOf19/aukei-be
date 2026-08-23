"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.errorMiddleware = void 0;
const response_type_1 = require("../types/response.type");
const zod_1 = require("zod");
const client_1 = require("../../generated/prisma/client");
const multer_1 = __importDefault(require("multer"));
const errorMiddleware = (err, _req, res, _next) => {
    console.log(err);
    // prisma error catch
    if (err instanceof client_1.Prisma.PrismaClientKnownRequestError) {
        // switch case
        const modelName = err.meta?.modelName;
        const message = err.message;
        const match = message.match(/constraint:\s*`([^`]+)`/);
        const constraintName = match?.[1] ?? null;
        switch (err.code) {
            case "P2002":
                return response_type_1.ResponseResult.error(res, 409, `unique constraint failed `, [
                    constraintName || modelName,
                ]);
            case "P2025":
                return response_type_1.ResponseResult.error(res, 404, `Record not found`, [modelName]);
            case "P2003":
                return response_type_1.ResponseResult.error(res, 400, `Relationship constraint failed `, [constraintName || modelName]);
            default:
                return response_type_1.ResponseResult.error(res, 500, "Internal server error", [
                    "prisma",
                ]);
        }
    }
    //   zod error catch
    if (err instanceof zod_1.ZodError) {
        return response_type_1.ResponseResult.error(res, 400, err.issues[0]?.message || "Invalid input");
    }
    // error from multer
    // ===============================
    // MULTER ERROR
    // ===============================
    if (err instanceof multer_1.default.MulterError) {
        switch (err.code) {
            case "LIMIT_FILE_SIZE":
                return response_type_1.ResponseResult.error(res, 400, "file terlalu besar");
            case "LIMIT_FILE_COUNT":
                return response_type_1.ResponseResult.error(res, 400, "file terlalu banyak");
            case "MISSING_FIELD_NAME":
                return response_type_1.ResponseResult.error(res, 400, "file tidak ada");
            case "LIMIT_UNEXPECTED_FILE":
                return response_type_1.ResponseResult.error(res, 400, "file tidak sesuai");
            default:
                return response_type_1.ResponseResult.error(res, 500, "Internal server error", [
                    "multer",
                ]);
        }
    }
    // ===============================
    // CUSTOM FILE TYPE ERROR
    // ===============================
    if (err instanceof Error && err.message === "Invalid file type") {
        return response_type_1.ResponseResult.error(res, 400, "Tipe file tidak sesuai, hanya PDF yang diizinkan");
    }
    // error throw
    if (err instanceof response_type_1.AppError) {
        return response_type_1.ResponseResult.error(res, err.statusCode, err.message, err.customField);
    }
    if (err instanceof Error) {
        return response_type_1.ResponseResult.error(res, 400, err.message);
    }
    // generic error catch
    return response_type_1.ResponseResult.error(res, err.statusCode || 500, err.message || "Internal server error");
};
exports.errorMiddleware = errorMiddleware;
