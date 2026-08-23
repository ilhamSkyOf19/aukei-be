"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.validationQuery = void 0;
const zod_1 = require("zod");
const response_type_1 = require("../types/response.type");
const validationQuery = (schema) => {
    return async (req, res, next) => {
        try {
            // cek validasi
            const data = schema.parse(req.query);
            // set body
            res.locals.validatedQuery = data;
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
exports.validationQuery = validationQuery;
