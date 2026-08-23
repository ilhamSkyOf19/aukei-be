"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.validation = void 0;
const zod_1 = require("zod");
const response_type_1 = require("../types/response.type");
const validation = (schema) => {
    return async (req, res, next) => {
        try {
            // cek body
            if (!req.body) {
                return response_type_1.ResponseResult.error(res, 400, "body not found");
            }
            // cek validasi
            const data = schema.parse(req.body);
            // set body
            req.body = data;
            // next
            return next();
        }
        catch (error) {
            // cek error
            if (error instanceof zod_1.ZodError) {
                // cek
                console.log(error);
                const message = error.issues.map((error) => error.message)[0];
                const path = error.issues.map((error) => error.path.join("."))[0];
                return response_type_1.ResponseResult.error(res, 400, message, [path]);
            }
            return response_type_1.ResponseResult.error(res, 500, "Internal server error");
        }
    };
};
exports.validation = validation;
