import prisma from "../libs/prisma";
import {
  RequestCreatePeriodeShadowType,
  ResponsePeriodeShadowType,
  RequestUpdatePeriodeShadowType,
} from "../models/periodeShadow.model";
import { AppError } from "../types/response.type";

export class PeriodeShadowServices {
  static async findAll(): Promise<Array<
    ResponsePeriodeShadowType & {
      lastGenerate?: Date | null;
    }
  > | null> {
    const data = await prisma.periodeShadow.findMany({
      orderBy: {
        tahun: "desc",
      },
      select: {
        id: true,
        tahun: true,
        nilai: true,
        lastGenerate: true,
      },
    });

    return data;
  }

  static async findById({
    id,
  }: {
    id: number;
  }): Promise<ResponsePeriodeShadowType | null> {
    const data = await prisma.periodeShadow.findUnique({
      where: {
        id,
      },
      select: {
        id: true,
        tahun: true,
        nilai: true,
      },
    });

    if (!data) {
      throw new AppError("Periode shadow tidak ditemukan", 404);
    }

    return data;
  }

  static async create({
    data,
  }: {
    data: RequestCreatePeriodeShadowType;
  }): Promise<ResponsePeriodeShadowType | null> {
    const existing = await prisma.periodeShadow.findUnique({
      where: {
        tahun: data.tahun,
      },
      select: {
        id: true,
      },
    });

    if (existing) {
      throw new AppError(
        `Periode shadow untuk tahun ${data.tahun} sudah ada`,
        409,
      );
    }

    const result = await prisma.periodeShadow.create({
      data: {
        tahun: data.tahun,
        nilai: data.nilai,
      },
      select: {
        id: true,
        tahun: true,
        nilai: true,
      },
    });

    return result;
  }

  static async update({
    id,
    data,
  }: {
    id: number;
    data: RequestUpdatePeriodeShadowType;
  }): Promise<ResponsePeriodeShadowType | null> {
    const existing = await prisma.periodeShadow.findUnique({
      where: {
        id,
      },
      select: {
        id: true,
        tahun: true,
        nilai: true,
      },
    });

    if (!existing) {
      throw new AppError("Periode shadow tidak ditemukan", 404);
    }

    if (data.tahun !== undefined && data.tahun !== existing.tahun) {
      const duplicate = await prisma.periodeShadow.findUnique({
        where: {
          tahun: data.tahun,
        },
        select: {
          id: true,
        },
      });

      if (duplicate && duplicate.id !== id) {
        throw new AppError(
          `Periode shadow untuk tahun ${data.tahun} sudah ada`,
          409,
        );
      }
    }

    const result = await prisma.periodeShadow.update({
      where: {
        id,
      },
      data: {
        ...(data.tahun !== undefined && {
          tahun: data.tahun,
        }),

        ...(data.nilai !== undefined && {
          nilai: data.nilai,
        }),
      },
      select: {
        id: true,
        tahun: true,
        nilai: true,
      },
    });

    return result;
  }

  static async delete({ id }: { id: number }): Promise<void> {
    const existing = await prisma.periodeShadow.findUnique({
      where: {
        id,
      },
      select: {
        id: true,
      },
    });

    if (!existing) {
      throw new AppError("Periode shadow tidak ditemukan", 404);
    }

    await prisma.periodeShadow.delete({
      where: {
        id,
      },
    });
  }

  // ============================================================
  // UPDATE LAST GENERATE
  // ============================================================
  static async updateLastGenerate(params: {
    tahun: number;
  }): Promise<{ lastGenerate: Date | null }> {
    const lastGenerate = await prisma.periodeShadow.update({
      where: {
        tahun: params.tahun,
      },
      data: {
        lastGenerate: new Date(),
      },
      select: {
        lastGenerate: true,
      },
    });
    return { lastGenerate: lastGenerate?.lastGenerate };
  }
}
