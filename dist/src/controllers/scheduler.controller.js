"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SchedulerControllers = void 0;
const scheduler_service_1 = require("../services/scheduler.service");
const response_type_1 = require("../types/response.type");
const notifikasiTempo_service_1 = require("../services/notifikasiTempo.service");
const constant_types_1 = require("../types/constant.types");
class SchedulerControllers {
    static async updateTempoOverdue(_req, res) {
        try {
            const result = await scheduler_service_1.SchedulerService.updateTempoOverdue();
            // push notifikasi
            await notifikasiTempo_service_1.NotifikasiTempoServices.pushNotifikasiTempo(result.dataTempo.map((item) => ({
                installmentId: item.installmentId,
                tempoId: item.tempoId,
                status: constant_types_1.INSTALLMENT_STATUS_TYPE.OVERDUE,
            })));
            return response_type_1.ResponseResult.success(result, res, 200, "Scheduler updated tempo successfully");
        }
        catch (error) {
            console.error("SchedulerControllers.updateTempoOverdue", error);
            return response_type_1.ResponseResult.error(res, 500, "Internal server error");
        }
    }
}
exports.SchedulerControllers = SchedulerControllers;
