"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.TempoPaymentServices = void 0;
const prisma_1 = __importDefault(require("../libs/prisma"));
const tempoPayment_model_1 = require("../models/tempoPayment.model");
const constant_types_1 = require("../types/constant.types");
const installment_service_1 = require("./installment.service");
const notifikasiTempo_service_1 = require("./notifikasiTempo.service");
const tempo_service_1 = require("./tempo.service");
class TempoPaymentServices {
    // create
    static async payment(req) {
        const { installmentId, nominal: nominalRequest, keterangan, metodePembayaran, kasirId, sisaTagihan, diBayar, tempoId, } = req;
        const result = await prisma_1.default.$transaction(async (tx) => {
            const createPayment = await tx.tempoPayment.create({
                data: {
                    kasirId,
                    nominal: nominalRequest,
                    keterangan,
                    tempoInstallmentId: installmentId,
                    tanggalBayar: new Date(),
                    metodePembayaran,
                },
                select: {
                    id: true,
                    nominal: true,
                    keterangan: true,
                    tanggalBayar: true,
                    metodePembayaran: true,
                    tempoInstallmentId: true,
                    createdAt: true,
                    updatedAt: true,
                    kasir: {
                        select: {
                            id: true,
                            nama: true,
                        },
                    },
                },
            });
            // update  paid
            if (Number(createPayment.nominal) === sisaTagihan) {
                await installment_service_1.InstallmentServices.updateStatus({
                    id: installmentId,
                    status: constant_types_1.INSTALLMENT_STATUS_TYPE.PAID,
                    tx,
                });
            }
            else {
                await installment_service_1.InstallmentServices.updateStatus({
                    id: installmentId,
                    status: constant_types_1.INSTALLMENT_STATUS_TYPE.PARTIAL,
                    tx,
                });
            }
            //   update status tempo
            if (diBayar === 0) {
                // delete notifikasi installmenst
                await notifikasiTempo_service_1.NotifikasiTempoServices.deleteByInstallmentId(installmentId, tx);
                // check all paid
                const checkIsAllPaid = await tempo_service_1.TempoServices.checkAllPaymentPaid({
                    id: tempoId,
                    tx,
                });
                // check installmenst overdue
                const checkIsExistOverdue = await tempo_service_1.TempoServices.checkOverdueByTempoId({
                    id: tempoId,
                    tx,
                });
                if (checkIsAllPaid) {
                    // update status
                    await tempo_service_1.TempoServices.updateStatusTempo({
                        id: tempoId,
                        status: constant_types_1.TEMPO_STATUS_TYPE.PAID,
                        tx,
                    });
                }
                else if (checkIsExistOverdue === 0) {
                    // update status
                    await tempo_service_1.TempoServices.updateStatusTempo({
                        id: tempoId,
                        status: constant_types_1.TEMPO_STATUS_TYPE.PARTIAL,
                        tx,
                    });
                }
            }
            return createPayment;
        }, {
            timeout: 10000,
        });
        // check
        if (!result)
            return null;
        const { tempoInstallmentId, nominal, ...resultSlice } = result;
        return (0, tempoPayment_model_1.toResponseTempoPaymentType)({
            ...resultSlice,
            nominal: Number(nominal),
            installmentId: tempoInstallmentId,
            metodePembayaran: result.metodePembayaran,
            kasir: result.kasir,
        });
    }
}
exports.TempoPaymentServices = TempoPaymentServices;
