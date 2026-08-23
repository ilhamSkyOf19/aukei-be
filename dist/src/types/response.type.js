"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppError = exports.ResponseResult = void 0;
// response
class ResponseResult {
    // response type success
    static success(data, res, statusCode, message) {
        return res.status(statusCode || 200).json({
            meta: {
                statusCode: statusCode || 200,
                message: message || "success",
            },
            data: data,
        });
    }
    static successNoContent(res, message) {
        return res.status(204).json({
            meta: {
                statusCode: 204,
                message: message || "success",
            },
            data: null,
        });
    }
    // error
    static error(res, statusCode, message, customField) {
        return res.status(statusCode || 500).json({
            meta: {
                statusCode: statusCode || 500,
                message: message || "error",
                customField: customField,
            },
            data: null,
        });
    }
    // not found
    static notFound(res, message) {
        return res.status(404).json({
            meta: {
                statusCode: 404,
                message: message || "Resource not found",
            },
            data: null,
        });
    }
    // authentication error
    static unauthorized(res, message) {
        return res.status(401).json({
            meta: {
                statusCode: 401,
                message: message || "Unauthorized",
            },
            data: null,
        });
    }
    // forbidden error
    static forbidden(res, message) {
        return res.status(403).json({
            meta: {
                statusCode: 403,
                message: message || "Forbidden",
            },
            data: null,
        });
    }
}
exports.ResponseResult = ResponseResult;
// app error custom throw error
class AppError extends Error {
    constructor(message, statusCode = 400, customField) {
        super(message);
        this.name = "AppError";
        this.statusCode = statusCode;
        this.customField = customField;
    }
}
exports.AppError = AppError;
