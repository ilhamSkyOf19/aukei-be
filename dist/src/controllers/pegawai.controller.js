"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PegawaiControllers = void 0;
const response_type_1 = require("../types/response.type");
const pegawai_service_1 = require("../services/pegawai.service");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
class PegawaiControllers {
    static async findAll(_req, res, next) {
        try {
            const { limit, page, search, sort } = res.locals.validatedQuery;
            // call service
            const service = await pegawai_service_1.PegawaiServices.findAll({
                query: {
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
    // create
    static async create(req, res, next) {
        try {
            const { nama, password, role, username } = req.body;
            const hashedPassword = await bcryptjs_1.default.hash(password, 10);
            const service = await pegawai_service_1.PegawaiServices.create({
                nama: nama.trim(),
                username: username.trim(),
                password: hashedPassword,
                role: role,
            });
            return response_type_1.ResponseResult.success(service, res, 201, "success create pegawai");
        }
        catch (error) {
            next(error);
        }
    }
    // update
    static async update(req, res, next) {
        try {
            // get id
            const { id } = res.locals.validatedParams;
            // get body
            const { nama, password, role, username } = req.body;
            // hash password if existing
            let hashedPassword = undefined;
            // check if password is provided
            if (password) {
                hashedPassword = await bcryptjs_1.default.hash(password, 10);
            }
            // call service
            const service = await pegawai_service_1.PegawaiServices.update({
                id,
                req: {
                    ...(nama && { nama }),
                    ...(username && { username }),
                    ...(role && { role }),
                    password: hashedPassword,
                },
            });
            // check service
            if (!service) {
                return response_type_1.ResponseResult.error(res, 400, "Data tidak valid");
            }
            // response
            return response_type_1.ResponseResult.success(service, res);
        }
        catch (error) {
            next(error);
        }
    }
    // update is active
    static async updateIsActive(req, res, next) {
        try {
            // get id
            const id = res.locals.validatedParams.id;
            // get isActive
            const status = req.body.status;
            // get service
            const service = await pegawai_service_1.PegawaiServices.updateIsActive({ id, status });
            // check
            if (!service)
                return response_type_1.ResponseResult.error(res, 400, "data gagal diupdate");
            return response_type_1.ResponseResult.success(service, res);
        }
        catch (error) {
            next(error);
        }
    }
    // delete
    static async delete(req, res, next) {
        try {
            // get id
            const { id } = res.locals.validatedParams;
            // call service
            const service = await pegawai_service_1.PegawaiServices.delete({ id });
            // check service
            if (!service) {
                return response_type_1.ResponseResult.error(res, 400, "Data tidak valid");
            }
            // response
            return response_type_1.ResponseResult.success(null, res);
        }
        catch (error) {
            next(error);
        }
    }
    // delete many
    static async deleteMany(req, res, next) {
        try {
            // get id
            const { ids } = req.body;
            // call service
            const service = await pegawai_service_1.PegawaiServices.deleteMany({ ids });
            // check service
            if (!service) {
                return response_type_1.ResponseResult.error(res, 400, "Data tidak valid");
            }
            // response
            return response_type_1.ResponseResult.success(null, res);
        }
        catch (error) {
            next(error);
        }
    }
}
exports.PegawaiControllers = PegawaiControllers;
