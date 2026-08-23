"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SchedulerService = void 0;
const date_fns_1 = require("date-fns");
const prisma_1 = __importDefault(require("../libs/prisma"));
const constant_types_1 = require("../types/constant.types");
class SchedulerService {
    static async updateTempoOverdue() {
        const today = (0, date_fns_1.startOfDay)(new Date());
        return await prisma_1.default.$transaction(async (tx) => {
            // Ambil seluruh installment yang sudah jatuh tempo
            const overdueInstallments = await tx.tempoInstallment.findMany({
                where: {
                    status: constant_types_1.INSTALLMENT_STATUS_TYPE.UNPAID,
                    jatuhTempo: {
                        lt: today,
                    },
                },
                select: {
                    id: true,
                    tempoId: true,
                },
            });
            if (overdueInstallments.length === 0) {
                return {
                    updatedInstallment: 0,
                    updatedTempo: 0,
                    dataTempo: [],
                };
            }
            const installmentIds = overdueInstallments.map((item) => item.id);
            const tempoIds = [
                ...new Set(overdueInstallments.map((item) => item.tempoId)),
            ];
            // Update seluruh installment menjadi OVERDUE
            const installmentResult = await tx.tempoInstallment.updateMany({
                where: {
                    id: {
                        in: installmentIds,
                    },
                },
                data: {
                    status: constant_types_1.INSTALLMENT_STATUS_TYPE.OVERDUE,
                },
            });
            // Update Tempo menjadi OVERDUE jika masih UNPAID
            const tempoResult = await tx.tempo.updateMany({
                where: {
                    id: {
                        in: tempoIds,
                    },
                    status: constant_types_1.TEMPO_STATUS_TYPE.UNPAID,
                },
                data: {
                    status: constant_types_1.TEMPO_STATUS_TYPE.OVERDUE,
                },
            });
            return {
                updatedInstallment: installmentResult.count,
                updatedTempo: tempoResult.count,
                dataTempo: overdueInstallments.map((item) => ({
                    tempoId: item.tempoId,
                    installmentId: item.id,
                })),
            };
        });
    }
}
exports.SchedulerService = SchedulerService;
