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
import argon2 from "argon2";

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

      const hashedPassword = await argon2.hash(password.trim(), {
        type: argon2.argon2id,
        hashLength: 64,
      });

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
        hashedPassword = await argon2.hash(password.trim(), {
          type: argon2.argon2id,
          hashLength: 64,
        });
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
      return ResponseResult.success(service, res);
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
