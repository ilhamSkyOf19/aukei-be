"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RiwayatPengajuanReturnControllers = void 0;
const response_type_1 = require("../types/response.type");
const riwayatPengajuanReturn_service_1 = require("../services/riwayatPengajuanReturn.service");
class RiwayatPengajuanReturnControllers {
    // find all
    static async findAll(_req, res, next) {
        try {
            // service
            const service = await riwayatPengajuanReturn_service_1.RiwayatPengajuanReturnServices.findAll({
                returnTransactionId: res.locals.validatedParams.id,
                query: res.locals.validatedQuery,
            });
            // return
            return response_type_1.ResponseResult.success(service, res);
        }
        catch (error) {
            next(error);
        }
    }
    // find all highlight
    static async findAllForHighlight(req, res, next) {
        try {
            // get role
            const role = req?.data?.role;
            // service
            const service = await riwayatPengajuanReturn_service_1.RiwayatPengajuanReturnServices.findAllForHighlight({
                role: role,
            });
            // return
            return response_type_1.ResponseResult.success(service, res);
        }
        catch (error) {
            next(error);
        }
    }
}
exports.RiwayatPengajuanReturnControllers = RiwayatPengajuanReturnControllers;
