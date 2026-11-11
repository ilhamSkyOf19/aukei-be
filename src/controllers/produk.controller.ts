import type { NextFunction, Request, Response } from "express";
import {
  RequestCreateProdukType,
  RequestUpdateProdukType,
  RequestUpdateStatusProdukType,
  ResponseGenerateImgHashType,
  ResponseGetModalType,
  ResponsePantauStokWithMetaType,
  ResponseProdukKasirWithMetaType,
  ResponseProdukOptionType,
  ResponseProdukOptionWithMetaType,
  ResponseProdukType,
  ResponseProdukWithMetaType,
  ResponseUpdateHargaPpnProdukType,
} from "../models/produk.model";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import { ProdukServices } from "../services/produk.service";
import { PaginationType } from "../models/pagination.model";
import { FileService } from "../services/file.service";
import { validationFormData } from "../validations/validationFormData.validation";
import { ProdukValidation } from "../validations/produk.validation";
import { AuthRequest } from "../types/request.type";

export class ProdukControllers {
  // Buat produk
  static async create(
    req: Request<{}, {}, RequestCreateProdukType>,
    res: Response<ResponseStructure<ResponseProdukType | null>>,
    next: NextFunction,
  ) {
    try {
      const file = req.file;

      const { hargaBeli, hargaJual, isiPerBox, kategoriId, stokMinimum } =
        req.body;

      const validatedBody = validationFormData<RequestCreateProdukType>(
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

      if (validatedBody.meta.statusCode !== 200 || !validatedBody.data) {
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

      return ResponseResult.success(
        service,
        res,
        201,
        "Produk berhasil dibuat",
      );
    } catch (error) {
      if (req.file) {
        await FileService.deleteFileFromRequest(req.file.path);
      }

      next(error);
    }
  }

  // Perbarui produk
  static async update(
    req: Request<{}, {}, RequestUpdateProdukType>,
    res: Response<
      ResponseStructure<ResponseProdukType | null>,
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

      const validatedBody = validationFormData<RequestUpdateProdukType>(
        ProdukValidation.UPDATE,
        {
          ...req.body,
          ...(hargaModalRataRata !== undefined && {
            hargaModalRataRata: Number(hargaModalRataRata),
          }),
          ...(hargaBeli !== undefined && {
            hargaBeli: Number(hargaBeli),
          }),
          ...(hargaJual !== undefined && {
            hargaJual: Number(hargaJual),
          }),
          ...(isiPerBox !== undefined && {
            isiPerBox: Number(isiPerBox),
          }),
          ...(kategoriId !== undefined && {
            kategoriId: Number(kategoriId),
          }),
          ...(stokMinimum !== undefined && {
            stokMinimum: Number(stokMinimum),
          }),
        },
      );

      if (validatedBody.meta.statusCode !== 200 || !validatedBody.data) {
        return ResponseResult.error(
          res,
          validatedBody.meta.statusCode,
          validatedBody.meta.message,
          validatedBody.meta.customField,
        );
      }

      const { id } = res.locals.validatedParams;

      const findProduk = await ProdukServices.findById({ id });

      if (!findProduk) {
        return ResponseResult.error(res, 404, "Produk tidak ditemukan");
      }

      let filename: string | null = null;

      if (req.file) {
        filename = req.file.filename;

        if (!findProduk.img.includes("default.webp")) {
          const fileOld = findProduk.img.split("/").pop();

          await FileService.deleteFileFromPath("produk", fileOld!);
        }
      }

      const service = await ProdukServices.update(id, {
        ...validatedBody.data,
        ...(filename !== null && { img: filename }),
      });

      return ResponseResult.success(
        service,
        res,
        200,
        "Produk berhasil diperbarui",
      );
    } catch (error) {
      if (req.file) {
        await FileService.deleteFileFromRequest(req.file.path);
      }

      next(error);
    }
  }

  // Ambil seluruh produk
  static async findAll(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseProdukWithMetaType | null>,
      {
        validatedQuery: PaginationType & {
          kategori: number;
        };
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

  // Ambil produk untuk pilihan
  static async findAllForChoose(
    req: AuthRequest,
    res: Response<
      ResponseStructure<ResponseProdukOptionType[] | null>,
      {
        validatedQuery: {
          search: string;
          kategori: number;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      const { search, kategori } = res.locals.validatedQuery;
      const role = req?.data?.role;

      const service = await ProdukServices.findAllForChoose({
        search,
        kategori,
        role: role!,
      });

      return ResponseResult.success<ResponseProdukOptionType[] | null>(
        service,
        res,
      );
    } catch (error) {
      next(error);
    }
  }

  // Ambil produk untuk pilihan dengan pagination
  static async findAllForChooseInfinity(
    req: AuthRequest,
    res: Response<
      ResponseStructure<ResponseProdukOptionWithMetaType | null>,
      {
        validatedQuery: PaginationType & {
          kategori?: number;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      const { search, kategori, limit, page, sort } = res.locals.validatedQuery;

      const role = req?.data?.role;

      const service = await ProdukServices.findAllForChooseInfinity({
        search,
        kategori,
        role: role!,
        limit,
        page,
        sort,
      });

      return ResponseResult.success<ResponseProdukOptionWithMetaType | null>(
        service,
        res,
      );
    } catch (error) {
      next(error);
    }
  }

  // Ambil produk berdasarkan ID
  static async findById(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseProdukType | null>,
      { validatedParams: { id: number } }
    >,
    next: NextFunction,
  ) {
    try {
      const { id } = res.locals.validatedParams;

      const service = await ProdukServices.findById({ id });

      if (!service) {
        return ResponseResult.error(res, 404, "Produk tidak ditemukan");
      }

      return ResponseResult.success(
        service,
        res,
        200,
        "Data produk berhasil dimuat",
      );
    } catch (error) {
      next(error);
    }
  }

  // Perbarui status aktif produk
  static async updateIsActive(
    req: Request<{}, {}, RequestUpdateStatusProdukType>,
    res: Response<
      ResponseStructure<ResponseProdukType | null>,
      { validatedParams: { id: number } }
    >,
    next: NextFunction,
  ) {
    try {
      const { status } = req.body;
      const { id } = res.locals.validatedParams;

      const service = await ProdukServices.updateIsActive({
        id,
        isActive: status,
      });

      if (!service) {
        return ResponseResult.error(res, 404, "Produk tidak ditemukan");
      }

      return ResponseResult.success(
        service,
        res,
        200,
        "Status produk berhasil diperbarui",
      );
    } catch (error) {
      next(error);
    }
  }

  // Hapus produk
  static async delete(
    _req: Request,
    res: Response<ResponseStructure<null>, { validatedParams: { id: number } }>,
    next: NextFunction,
  ) {
    try {
      const { id } = res.locals.validatedParams;

      const checkRelation = await ProdukServices.checkRelation({ id });

      if (checkRelation) {
        return ResponseResult.error(
          res,
          400,
          "Produk tidak dapat dihapus karena masih memiliki data terkait",
          ["existing_relation"],
        );
      }

      const findProduk = await ProdukServices.findById({ id });

      if (!findProduk) {
        return ResponseResult.error(res, 404, "Produk tidak ditemukan");
      }

      const service = await ProdukServices.delete({ id });

      if (!service) {
        return ResponseResult.error(res, 404, "Produk tidak ditemukan");
      }

      if (!findProduk.img.includes("default.webp")) {
        const fileOld = findProduk.img.split("/").pop();

        await FileService.deleteFileFromPath("produk", fileOld!);
      }

      return ResponseResult.success(null, res, 200, "Produk berhasil dihapus");
    } catch (error) {
      next(error);
    }
  }

  // Ambil produk untuk kasir berdasarkan pelanggan
  static async findAllForKasirWithPelanggan(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseProdukKasirWithMetaType | null>,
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

      return ResponseResult.success<ResponseProdukKasirWithMetaType | null>(
        service,
        res,
      );
    } catch (error) {
      next(error);
    }
  }

  // Pantau stok produk
  static async pantauanStok(
    _req: Request,
    res: Response<
      ResponseStructure<ResponsePantauStokWithMetaType | null>,
      {
        validatedQuery: PaginationType & {
          kategori: number;
        };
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

  // Ambil modal harga produk
  static async getModalHarga(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseGetModalType | null>,
      { validatedParams: { id: number } }
    >,
    next: NextFunction,
  ) {
    try {
      const { id } = res.locals.validatedParams;

      const service = await ProdukServices.getModalHarga({
        produkId: id,
      });

      return ResponseResult.success<ResponseGetModalType | null>(service, res);
    } catch (error) {
      next(error);
    }
  }

  // Perbarui harga jual produk
  static async updateHargaJual(
    req: Request<{}, {}, { hargaJual: number }>,
    res: Response<
      ResponseStructure<ResponseProdukType | null>,
      { validatedParams: { id: number } }
    >,
    next: NextFunction,
  ) {
    try {
      const { id } = res.locals.validatedParams;
      const { hargaJual } = req.body;

      const service = await ProdukServices.updateHargaJual(id, hargaJual);

      return ResponseResult.success<ResponseProdukType | null>(service, res);
    } catch (error) {
      next(error);
    }
  }

  // Perbarui harga PPN seluruh produk
  static async updateHargaPpnAllProduk(
    _req: Request,
    res: Response<ResponseStructure<ResponseUpdateHargaPpnProdukType | null>>,
    next: NextFunction,
  ) {
    try {
      const service = await ProdukServices.updateHargaPpnAllProduk();

      return ResponseResult.success<ResponseUpdateHargaPpnProdukType | null>(
        service,
        res,
      );
    } catch (error) {
      next(error);
    }
  }

  // Hapus gambar produk
  static async deleteImage(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseProdukType | null>,
      { validatedParams: { id: number } }
    >,
    next: NextFunction,
  ) {
    try {
      const { id } = res.locals.validatedParams;

      const produk = await ProdukServices.findById({ id });

      if (!produk) {
        return ResponseResult.error(res, 404, "Produk tidak ditemukan");
      }

      const fileOld = produk.img.split("/").pop();

      if (fileOld && fileOld !== "default.webp") {
        await FileService.deleteFileFromPath("produk", fileOld);
      }

      const result = await ProdukServices.update(id, {
        img: "default.webp",
      });

      return ResponseResult.success<ResponseProdukType | null>(
        result,
        res,
        200,
        "Gambar produk berhasil dihapus",
      );
    } catch (error) {
      next(error);
    }
  }

  // Buat hash seluruh gambar produk
  static async generateAllImgHash(
    _req: Request,
    res: Response<ResponseStructure<ResponseGenerateImgHashType | null>>,
    next: NextFunction,
  ) {
    try {
      const service = await ProdukServices.generateAllImgHash();

      return ResponseResult.success<ResponseGenerateImgHashType | null>(
        service,
        res,
      );
    } catch (error) {
      next(error);
    }
  }
}
