import { Prisma } from "../../generated/prisma/client";
import prisma from "../libs/prisma";
import { PaginationType } from "../models/pagination.model";
import {
  CreatePegawaiForServiceType,
  ResponsePegawaiType,
  ResponsePegawaiWithPaginationType,
  toResponsePegawaiType,
  UpdatePegawaiForServiceType,
} from "../models/pegawai.model";
import { ROLE_INTERNAL_TYPE } from "../types/constant.types";

export class PegawaiServices {
  private static readonly select = {
    id: true,
    nama: true,
    username: true,
    role: true,
    isActive: true,
  };
  // find all
  static async findAll(params: {
    query: PaginationType;
  }): Promise<ResponsePegawaiWithPaginationType | null> {
    // get query
    const {
      query: { limit = 8, page = 1, search, sort },
    } = params;

    // get current page
    const currentPage = page < 1 ? 1 : page;

    // conditional
    const conditional: Prisma.PenggunaInternalWhereInput = {
      role: ROLE_INTERNAL_TYPE.KASIR,
      nama: {
        contains: search,
      },
    };

    // get total data
    const totalData = await prisma.penggunaInternal.count({
      where: conditional,
    });

    // get total page
    const totalPage = Math.ceil(totalData / limit);

    // get data
    const result = await prisma.penggunaInternal.findMany({
      where: conditional,
      select: this.select,
      skip: (currentPage - 1) * limit,
      take: limit,
      orderBy: {
        createdAt: sort ? (sort as Prisma.SortOrder) : "asc",
      },
    });

    return {
      data: result.map((item) =>
        toResponsePegawaiType({
          ...item,
          role: item.role as Exclude<ROLE_INTERNAL_TYPE, "OWNER">,
        }),
      ),
      meta: {
        totalData,
        totalPage,
        currentPage,
        limit,
      },
    };
  }

  //   create
  static async create(
    req: CreatePegawaiForServiceType,
  ): Promise<ResponsePegawaiType | null> {
    // get req
    const { nama, password, role, username } = req;

    // call db
    const result = await prisma.penggunaInternal.create({
      data: {
        nama,
        password,
        role,
        username,
      },
      select: this.select,
    });

    return toResponsePegawaiType({
      ...result,
      role: result.role as Exclude<ROLE_INTERNAL_TYPE, "OWNER">,
    });
  }

  // update
  static async update(params: {
    id: number;
    req: UpdatePegawaiForServiceType;
  }): Promise<ResponsePegawaiType | null> {
    // get params
    const { id, req } = params;

    // call db
    const result = await prisma.penggunaInternal.update({
      where: {
        id,
      },
      data: {
        ...req,
      },
      select: this.select,
    });

    // check result
    if (!result) {
      return null;
    }

    return toResponsePegawaiType({
      ...result,
      role: result.role as Exclude<ROLE_INTERNAL_TYPE, "OWNER">,
    });
  }

  // update is active
  static async updateIsActive(params: {
    id: number;
    status: boolean;
  }): Promise<ResponsePegawaiType | null> {
    // params
    const { id, status } = params;

    // call prisma
    const result = await prisma.penggunaInternal.update({
      where: {
        id,
        role: ROLE_INTERNAL_TYPE.KASIR,
      },
      data: {
        isActive: status,
      },
      select: this.select,
    });

    if (!result) return null;

    return toResponsePegawaiType({
      ...result,
      role: result.role as ROLE_INTERNAL_TYPE.KASIR,
    });
  }

  // delete
  static async delete(params: { id: number }): Promise<boolean> {
    // call db
    const result = await prisma.penggunaInternal.deleteMany({
      where: {
        id: params.id,
      },
    });

    return result.count > 0 ? true : false;
  }

  // delete many
  static async deleteMany(params: { ids: number[] }): Promise<boolean> {
    // call db
    const result = await prisma.penggunaInternal.deleteMany({
      where: {
        id: {
          in: params.ids,
        },
      },
    });

    return result.count > 0 ? true : false;
  }
}
