import { NextFunction, Request, Response } from "express";
import {
  CreateProdukType,
  ProdukResponseType,
  ResponseGetModalType,
  ResponsePantauStokWithMetaType,
  ResponseProdukForChooseType,
  ResponseProdukForChooseWithMetaType,
  ResponseProdukForKasirWithMetaType,
  ResponseProdukWithMetaType,
  ResponseUpdateHargaPpnType,
  UpdateProdukType,
  UpdateStatusType,
} from "../models/produk.model";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import { ProdukServices } from "../services/produk.service";
import { PaginationType } from "../models/pagination.model";
import { FileService } from "../services/file.service";
import { validationFormData } from "../validations/validationFormData.validation";
import { ProdukValidation } from "../validations/produk.validation";
import { AuthRequest } from "../types/request.type";

export class ProdukControllers {
  static async create(
    req: Request<{}, {}, CreateProdukType>,
    res: Response<ResponseStructure<ProdukResponseType | null>>,
    next: NextFunction,
  ) {
    try {
      const file = req.file;

      const { hargaBeli, hargaJual, isiPerBox, kategoriId, stokMinimum } =
        req.body;

      // validation form data
      const validatedBody = validationFormData<CreateProdukType>(
        ProdukValidation.CREATE,
        {
          ...req.body,
          hargaBeli: Number(hargaBeli),
          hargaJual: Number(hargaJual),
          isiPerBox: Number(isiPerBox),
          kategoriId: Number(kategoriId),
          stokMinimum: Number(stokMinimum),
        },
      );

      // check validation
      // check body
      if (validatedBody.meta.statusCode !== 200 || !validatedBody.data) {
        // return
        return ResponseResult.error(
          res,
          validatedBody.meta.statusCode,
          validatedBody.meta.message,
          validatedBody.meta.customField,
        );
      }

      const service = await ProdukServices.create({
        kategoriId: validatedBody.data.kategoriId,
        nama: validatedBody.data.nama,
        kode: validatedBody.data.kode,
        hargaBeli: validatedBody.data.hargaBeli,
        hargaJual: validatedBody.data.hargaJual,
        isiPerBox: validatedBody.data.isiPerBox,
        stokMinimum: validatedBody.data.stokMinimum,
        img: file?.filename ?? "default.webp",
      });

      return ResponseResult.success(service, res, 201, "success create produk");
    } catch (error) {
      // delete form form request
      if (req.file) await FileService.deleteFileFromRequest(req.file.path);
      next(error);
    }
  }

  // tambahkan img pada update

  static async update(
    req: Request<{}, {}, UpdateProdukType>,
    res: Response<
      ResponseStructure<ProdukResponseType | null>,
      { validatedParams: { id: number } }
    >,
    next: NextFunction,
  ) {
    try {
      const {
        hargaBeli,
        hargaJual,
        isiPerBox,
        kategoriId,
        stokMinimum,
        hargaModalRataRata,
      } = req.body;

      // validation form data
      const validatedBody = validationFormData<UpdateProdukType>(
        ProdukValidation.UPDATE,
        {
          ...req.body,
          ...(hargaModalRataRata && {
            hargaModalRataRata: Number(hargaModalRataRata),
          }),
          ...(hargaBeli && { hargaBeli: Number(hargaBeli) }),
          ...(hargaJual && { hargaJual: Number(hargaJual) }),
          ...(isiPerBox && { isiPerBox: Number(isiPerBox) }),
          ...(kategoriId && { kategoriId: Number(kategoriId) }),
          ...(stokMinimum && { stokMinimum: Number(stokMinimum) }),
        },
      );

      // check validation
      if (validatedBody.meta.statusCode !== 200 || !validatedBody.data) {
        // return
        return ResponseResult.error(
          res,
          validatedBody.meta.statusCode,
          validatedBody.meta.message,
          validatedBody.meta.customField,
        );
      }

      const { id } = res.locals.validatedParams;

      // find produk by id
      const findProduk = await ProdukServices.findById({ id });

      // check
      if (!findProduk) {
        return ResponseResult.error(res, 404, "produk tidak ditemukan");
      }

      // filename
      let filename: string | null = null;

      // check file req
      if (req.file) {
        filename = req.file.filename;

        if (!findProduk.img.includes("default.webp")) {
          const fileOld = findProduk.img.split("/").pop();
          // delete file old
          await FileService.deleteFileFromPath("produk", fileOld!);
        }
      }

      // service
      const service = await ProdukServices.update(id, {
        ...validatedBody.data,
        ...(filename !== null && { img: filename }),
      });

      return ResponseResult.success(service, res, 200, "success update produk");
    } catch (error) {
      // delete form form request
      if (req.file) await FileService.deleteFileFromRequest(req.file.path);
      next(error);
    }
  }

  static async findAll(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseProdukWithMetaType | null>,
      {
        validatedQuery: PaginationType & { kategori: number };
      }
    >,
    next: NextFunction,
  ) {
    try {
      const { page, limit, search, sort, kategori } = res.locals.validatedQuery;

      const service = await ProdukServices.findAll({
        page,
        limit,
        search,
        sort,
        kategori,
      });

      return ResponseResult.success<ResponseProdukWithMetaType | null>(
        service,
        res,
      );
    } catch (error) {
      next(error);
    }
  }

  // find all for choose
  static async findAllForChoose(
    req: AuthRequest,
    res: Response<
      ResponseStructure<ResponseProdukForChooseType[] | null>,
      {
        validatedQuery: { search: string; kategori: number };
      }
    >,
    next: NextFunction,
  ) {
    try {
      const { search, kategori } = res.locals.validatedQuery;

      // get role
      const role = req?.data?.role;

      const service = await ProdukServices.findAllForChoose({
        search,
        kategori,
        role: role!,
      });

      return ResponseResult.success<ResponseProdukForChooseType[] | null>(
        service,
        res,
      );
    } catch (error) {
      next(error);
    }
  }

  static async findAllForChooseInfinity(
    req: AuthRequest,
    res: Response<
      ResponseStructure<ResponseProdukForChooseWithMetaType | null>,
      {
        validatedQuery: PaginationType & { kategori?: number };
      }
    >,
    next: NextFunction,
  ) {
    try {
      const { search, kategori, limit, page, sort } = res.locals.validatedQuery;

      // get role
      const role = req?.data?.role;

      const service = await ProdukServices.findAllForChooseInfinity({
        search,
        kategori,
        role: role!,
        limit,
        page,
        sort,
      });

      return ResponseResult.success<ResponseProdukForChooseWithMetaType | null>(
        service,
        res,
      );
    } catch (error) {
      next(error);
    }
  }

  static async findById(
    _req: Request,
    res: Response<
      ResponseStructure<ProdukResponseType | null>,
      { validatedParams: { id: number } }
    >,
    next: NextFunction,
  ) {
    try {
      // get id from validated params
      const { id } = res.locals.validatedParams;

      const service = await ProdukServices.findById({ id });

      if (!service)
        return ResponseResult.error(res, 404, "produk tidak ditemukan");

      return ResponseResult.success(service, res, 200, "success get produk");
    } catch (error) {
      next(error);
    }
  }

  // update is active
  static async updateIsActive(
    req: Request<{}, {}, UpdateStatusType>,
    res: Response<
      ResponseStructure<ProdukResponseType | null>,
      { validatedParams: { id: number } }
    >,
    next: NextFunction,
  ) {
    try {
      // get body
      const { status } = req.body;

      // get id from validated params
      const { id } = res.locals.validatedParams;

      const service = await ProdukServices.updateIsActive({
        id,
        isActive: status,
      });

      if (!service)
        return ResponseResult.error(res, 404, "produk tidak ditemukan");

      return ResponseResult.success(service, res, 200, "success update produk");
    } catch (error) {
      next(error);
    }
  }

  // delete
  static async delete(
    _req: Request,
    res: Response<ResponseStructure<null>, { validatedParams: { id: number } }>,
    next: NextFunction,
  ) {
    try {
      // get id from validated params
      const { id } = res.locals.validatedParams;

      // check
      const checkRelation = await ProdukServices.checkRelation({ id });

      if (checkRelation)
        return ResponseResult.error(
          res,
          400,
          "Produk tidak dapat dihapus karena memiliki relation",
          ["existing_relation"],
        );

      // find by id
      const findProduk = await ProdukServices.findById({ id });

      if (!findProduk)
        return ResponseResult.error(res, 404, "produk tidak ditemukan");

      const service = await ProdukServices.delete({
        id,
      });

      if (!service)
        return ResponseResult.error(res, 404, "produk tidak ditemukan");

      // check image
      if (!findProduk.img.includes("default.webp")) {
        const fileOld = findProduk.img.split("/").pop();
        // delete file
        await FileService.deleteFileFromPath("produk", fileOld!);
      }

      return ResponseResult.success(null, res, 200, "success delete produk");
    } catch (error) {
      next(error);
    }
  }

  // find all for kasir with pelanggan id
  static async findAllForKasirWithPelanggan(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseProdukForKasirWithMetaType | null>,
      {
        validatedQuery: {
          page?: number;
          search?: string;
          kategori?: number;
          pelangganId?: number;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      const { page, search, kategori, pelangganId } = res.locals.validatedQuery;

      const service = await ProdukServices.findAllForKasirWithPelanggan({
        pelangganId,
        page,
        search,
        kategori,
      });

      return ResponseResult.success<ResponseProdukForKasirWithMetaType | null>(
        service,
        res,
      );
    } catch (error) {
      next(error);
    }
  }

  // pantauan stok

  static async pantauanStok(
    _req: Request,
    res: Response<
      ResponseStructure<ResponsePantauStokWithMetaType | null>,
      {
        validatedQuery: PaginationType & { kategori: number };
      }
    >,
    next: NextFunction,
  ) {
    try {
      const { page, limit, search, sort, kategori } = res.locals.validatedQuery;

      const service = await ProdukServices.pantauanStok({
        page,
        limit,
        search,
        sort,
        kategori,
      });

      return ResponseResult.success<ResponsePantauStokWithMetaType | null>(
        service,
        res,
      );
    } catch (error) {
      next(error);
    }
  }

  // get modal
  static async getModalHarga(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseGetModalType | null>,
      { validatedParams: { id: number } }
    >,
    next: NextFunction,
  ) {
    try {
      // get id
      const { id } = res.locals.validatedParams;

      // call service
      const service = await ProdukServices.getModalHarga({ produkId: id });

      // return
      return ResponseResult.success<ResponseGetModalType | null>(service, res);
    } catch (error) {
      next(error);
    }
  }

  // update harga jual
  static async updateHargaJual(
    req: Request<{}, {}, { hargaJual: number }>,
    res: Response<
      ResponseStructure<ProdukResponseType | null>,
      { validatedParams: { id: number } }
    >,
    next: NextFunction,
  ) {
    try {
      // get id
      const { id } = res.locals.validatedParams;

      // get harga jual
      const hargaJual = req.body.hargaJual;

      // call service
      const service = await ProdukServices.updateHargaJual(id, hargaJual);

      // return
      return ResponseResult.success<ProdukResponseType | null>(service, res);
    } catch (error) {
      next(error);
    }
  }

  static async updateHargaPpnAllProduk(
    _req: Request,
    res: Response<ResponseStructure<ResponseUpdateHargaPpnType | null>>,
    next: NextFunction,
  ) {
    try {
      const service = await ProdukServices.updateHargaPpnAllProduk();

      return ResponseResult.success<ResponseUpdateHargaPpnType | null>(
        service,
        res,
      );
    } catch (error) {
      next(error);
    }
  }

  static async deleteImage(
    _req: Request,
    res: Response<
      ResponseStructure<ProdukResponseType | null>,
      { validatedParams: { id: number } }
    >,
    next: NextFunction,
  ) {
    const id = res.locals.validatedParams.id;

    const produk = await ProdukServices.findById({ id });

    if (!produk) {
      return ResponseResult.error(res, 404, "produk tidak ditemukan");
    }

    const fileOld = produk.img.split("/").pop();

    // Jika sudah menggunakan default image,
    // tidak perlu menghapus file apa pun.

    if (fileOld && fileOld !== "default.webp") {
      await FileService.deleteFileFromPath("produk", fileOld);
    }

    const result = await ProdukServices.update(id, {
      img: "default.webp",
    });

    return ResponseResult.success<ProdukResponseType | null>(result, res);
  }
}
