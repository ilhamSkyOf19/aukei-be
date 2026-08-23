"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.aclMiddleware = void 0;
const response_type_1 = require("../types/response.type");
const penggunaInternal_service_1 = require("../services/penggunaInternal.service");
const aclMiddleware = (allowRoles) => async (req, res, next) => {
    try {
        // get user id
        const data = req.data;
        // check db
        const pengguna = await penggunaInternal_service_1.PenggunaInternalServices.findByIdAndRole({
            id: data?.id,
            role: data?.role,
        });
        // check roles
        if (!pengguna || !allowRoles.includes(pengguna.role)) {
            return response_type_1.ResponseResult.error(res, 403, "Forbidden");
        }
        return next();
    }
    catch (error) {
        // return internal server error
        return response_type_1.ResponseResult.error(res, 500, "Internal server error", [
            "aclMiddleware",
        ]);
    }
};
exports.aclMiddleware = aclMiddleware;
