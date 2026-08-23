"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TempoControllers = void 0;
const response_type_1 = require("../types/response.type");
const tempo_service_1 = require("../services/tempo.service");
const pelanggan_service_1 = require("../services/pelanggan.service");
const installment_service_1 = require("../services/installment.service");
class TempoControllers {
    // find tempo with pelanggan
    static async findAll(_req, res, next) {
        try {
            // get query
            const { status, limit, page, search, sort } = res.locals.validatedQuery;
            // call service
            const service = await tempo_service_1.TempoServices.findWithPelanggan({
                ...(status && { status: status.toUpperCase() }),
                limit,
                page,
                search,
                sort,
            });
            return response_type_1.ResponseResult.success(service, res);
        }
        catch (error) {
            next(error);
        }
    }
    static async findAllByPelanggan(_req, res, next) {
        try {
            // get query
            const { status, limit, page, search, sort } = res.locals.validatedQuery;
            // get params
            const { pelangganId } = res.locals.validatedParams;
            // chekc pelanggan
            const findPelanggan = await pelanggan_service_1.PelangganServices.findById(pelangganId);
            if (!findPelanggan)
                return response_type_1.ResponseResult.error(res, 400, "pelanggan tidak ditemukan");
            // call service
            const service = await tempo_service_1.TempoServices.findByPelangganId({
                pelangganId: findPelanggan.id,
                query: {
                    ...(status && {
                        status: status.toUpperCase(),
                    }),
                    limit,
                    page,
                    search,
                    sort,
                },
            });
            return response_type_1.ResponseResult.success(service, res);
        }
        catch (error) {
            next(error);
        }
    }
    // statsitik
    static async statistik(_req, res, next) {
        try {
            const service = await tempo_service_1.TempoServices.statistik({});
            return response_type_1.ResponseResult.success(service, res);
        }
        catch (error) {
            next(error);
        }
    }
    // statsitik pelanggan
    static async statistikDetailPelanggan(_req, res, next) {
        try {
            // get params
            const { pelangganId } = res.locals.validatedParams;
            // find pelanggan
            const findPelanggan = await pelanggan_service_1.PelangganServices.findById(pelangganId);
            // check
            if (!findPelanggan)
                return response_type_1.ResponseResult.error(res, 400, "pelanggan tidak ditemukan");
            const service = await tempo_service_1.TempoServices.statistik({ pelangganId });
            if (!service)
                return response_type_1.ResponseResult.error(res, 400, "Pelanggan tidak ditemukan");
            return response_type_1.ResponseResult.success({
                ...service,
                pelanggan: {
                    id: findPelanggan.id,
                    nama: findPelanggan.nama,
                    noWa: findPelanggan.noWa,
                    isActive: findPelanggan.isActive,
                },
            }, res);
        }
        catch (error) {
            next(error);
        }
    }
    // find tempo with installmenst by tempo id
    static async findWithInstallmentsByTempoId(_req, res, next) {
        try {
            // get id from params
            const { id: tempoId } = res.locals.validatedParams;
            const service = await tempo_service_1.TempoServices.findWithInstallmentsByTempoId({
                tempoId,
            });
            return response_type_1.ResponseResult.success(service, res);
        }
        catch (error) {
            next(error);
        }
    }
    // find history payment installment
    static async findHistoryPaymentInstallmentByTempoId(_req, res, next) {
        try {
            // get id
            const { id: tempoId } = res.locals.validatedParams;
            // get query
            const { cicilanKe, limit, page, sort } = res.locals.validatedQuery;
            // call service
            const service = await installment_service_1.InstallmentServices.historyPayment({
                tempoId: tempoId,
                query: {
                    cicilanKe,
                    limit,
                    page,
                    sort,
                },
            });
            return response_type_1.ResponseResult.success(service, res);
        }
        catch (error) {
            next(error);
        }
    }
}
exports.TempoControllers = TempoControllers;
