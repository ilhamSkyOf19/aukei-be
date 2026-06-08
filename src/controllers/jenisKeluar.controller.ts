import { NextFunction, Request, Response } from "express";
import { ResponseJenisKeluarType } from "../models/jenisKeluar.model";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import { JenisKeluarServices } from "../services/jenisKeluar.service";

export class JenisKeluarControllers {
  // find all
  static async findAll(
    _req: Request,
    res: Response<ResponseStructure<ResponseJenisKeluarType[] | null>>,
    next: NextFunction,
  ) {
    try {
      // call service
      const service = await JenisKeluarServices.findAll();

      // return
      return ResponseResult.success(
        service,
        res,
        200,
        "Success get all jenis keluar",
      );
    } catch (error) {
      next(error);
    }
  }
}
