"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.validationParams = void 0;
const zod_1 = require("zod");
const response_type_1 = require("../types/response.type");
const validationParams = (schema) => {
    return async (req, res, next) => {
        try {
            const data = schema.parse(req.params);
            res.locals.validatedParams = data;
            return next();
        }
        catch (error) {
            if (error instanceof zod_1.ZodError) {
                console.log(error);
                const message = error.issues[0]?.message ?? "Validation error";
                const path = error.issues[0]?.path.join(".") ?? "";
                return response_type_1.ResponseResult.error(res, 400, message, [path]);
            }
            return response_type_1.ResponseResult.error(res, 500, "Internal server error");
        }
    };
};
exports.validationParams = validationParams;
