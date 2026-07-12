import { NextFunction, Request, Response } from "express";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import {
  CreatePegawaiForRequestType,
  ResponsePegawaiType,
  ResponsePegawaiWithPaginationType,
  UpdatePegawaiForRequestType,
} from "../models/pegawai.model";
import { PaginationType } from "../models/pagination.model";
import { validateHeaderName } from "node:http";
import { PegawaiServices } from "../services/pegawai.service";
import bcrypt from "bcryptjs";

export class PegawaiControllers {
  static async findAll(
    _req: Request,
    res: Response<
      ResponseStructure<ResponsePegawaiWithPaginationType | null>,
      { validatedQuery: PaginationType }
    >,
    next: NextFunction,
  ) {
    try {
      const { limit, page, search, sort } = res.locals.validatedQuery;

      // call service
      const service = await PegawaiServices.findAll({
        query: {
          limit,
          page,
          search,
          sort,
        },
      });

      return ResponseResult.success(service, res);
    } catch (error) {
      next(error);
    }
  }

  // create
  static async create(
    req: Request<{}, {}, CreatePegawaiForRequestType>,
    res: Response<ResponseStructure<ResponsePegawaiType | null>>,
    next: NextFunction,
  ) {
    try {
      const { nama, password, role, username } = req.body;

      const hashedPassword = await bcrypt.hash(password, 10);

      const service = await PegawaiServices.create({
        nama: nama.trim(),
        username: username.trim(),
        password: hashedPassword,
        role: role,
      });

      return ResponseResult.success<ResponsePegawaiType | null>(
        service,
        res,
        201,
        "success create pegawai",
      );
    } catch (error) {
      next(error);
    }
  }

  // update
  static async update(
    req: Request<{}, {}, UpdatePegawaiForRequestType>,
    res: Response<
      ResponseStructure<ResponsePegawaiType | null>,
      { validatedParams: { id: number } }
    >,
    next: NextFunction,
  ) {
    try {
      // get id
      const { id } = res.locals.validatedParams;

      // get body
      const { nama, password, role, username } = req.body;

      // hash password if existing
      let hashedPassword: string | undefined = undefined;

      // check if password is provided
      if (password) {
        hashedPassword = await bcrypt.hash(password, 10);
      }

      // call service
      const service = await PegawaiServices.update({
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
        return ResponseResult.error(res, 400, "Data tidak valid");
      }

      // response
      return ResponseResult.success<ResponsePegawaiType | null>(service, res);
    } catch (error) {
      next(error);
    }
  }

  // update is active
  static async updateIsActive(
    req: Request<{}, {}, { status: boolean }>,
    res: Response<
      ResponseStructure<ResponsePegawaiType | null>,
      { validatedParams: { id: number } }
    >,
    next: NextFunction,
  ) {
    try {
      // get id
      const id = res.locals.validatedParams.id;

      // get isActive
      const status = req.body.status;

      // get service
      const service = await PegawaiServices.updateIsActive({ id, status });

      // check
      if (!service)
        return ResponseResult.error(res, 400, "data gagal diupdate");

      return ResponseResult.success<ResponsePegawaiType | null>(service, res);
    } catch (error) {
      next(error);
    }
  }

  // delete
  static async delete(
    req: Request,
    res: Response<ResponseStructure<null>, { validatedParams: { id: number } }>,
    next: NextFunction,
  ) {
    try {
      // get id
      const { id } = res.locals.validatedParams;

      // call service
      const service = await PegawaiServices.delete({ id });

      // check service
      if (!service) {
        return ResponseResult.error(res, 400, "Data tidak valid");
      }

      // response
      return ResponseResult.success(null, res);
    } catch (error) {
      next(error);
    }
  }

  // delete many
  static async deleteMany(
    req: Request<{}, {}, { ids: number[] }>,
    res: Response<ResponseStructure<null>>,
    next: NextFunction,
  ) {
    try {
      // get id
      const { ids } = req.body;

      // call service
      const service = await PegawaiServices.deleteMany({ ids });

      // check service
      if (!service) {
        return ResponseResult.error(res, 400, "Data tidak valid");
      }

      // response
      return ResponseResult.success(null, res);
    } catch (error) {
      next(error);
    }
  }
}
