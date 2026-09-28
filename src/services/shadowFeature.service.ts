import prisma from "../libs/prisma";
import {
  CreateShadowFeatureType,
  ResponseShadowFeatureType,
  UpdateIsActiveShadowFeatureType,
} from "../models/shadowFeature.model";

export class ShadowFeatureServices {
  // create
  static async create(
    req: CreateShadowFeatureType,
  ): Promise<ResponseShadowFeatureType | null> {
    // get req
    const { nama, nilai } = req;

    // create
    const result = await prisma.shadowFeature.create({
      data: {
        nama,
        nilai,
      },
      select: {
        id: true,
        nama: true,
        nilai: true,
        isActive: true,
        activatedAt: true,
        deactivatedAt: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    // return
    return {
      id: result.id,
      nama: result.nama,
      nilai: Number(result.nilai),
      isActive: result.isActive,
      activedAt: result.activatedAt,
      deactivedAt: result.deactivatedAt,
      createdAt: result.createdAt,
      updatedAt: result.updatedAt,
    };
  }

  // update is active
  static async updateIsActive(params: {
    id: number;
    req: UpdateIsActiveShadowFeatureType;
  }): Promise<ResponseShadowFeatureType | null> {
    // get req
    const {
      req: { activedAt, deactivedAt },
      id,
    } = params;

    // create
    const result = await prisma.shadowFeature.update({
      where: {
        id,
      },
      data: {
        ...(activedAt && {
          isActive: true,
          activatedAt: new Date(),
          deactivatedAt: null,
        }),
        ...(deactivedAt && {
          isActive: false,
          deactivatedAt: new Date(),
          activatedAt: null,
        }),
      },
      select: {
        id: true,
        nama: true,
        nilai: true,
        isActive: true,
        activatedAt: true,
        deactivatedAt: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    // return
    return {
      id: result.id,
      nama: result.nama,
      nilai: Number(result.nilai),
      isActive: result.isActive,
      activedAt: result.activatedAt,
      deactivedAt: result.deactivatedAt,
      createdAt: result.createdAt,
      updatedAt: result.updatedAt,
    };
  }

  //   find active
  static async findActive(): Promise<ResponseShadowFeatureType | null> {
    const result = await prisma.shadowFeature.findFirst({
      where: {
        isActive: true,
      },
      select: {
        id: true,
        nama: true,
        nilai: true,
        isActive: true,
        activatedAt: true,
        deactivatedAt: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!result) return null;

    return {
      id: result.id,
      nama: result.nama,
      nilai: Number(result.nilai),
      isActive: result.isActive,
      activedAt: result.activatedAt,
      deactivedAt: result.deactivatedAt,
      createdAt: result.createdAt,
      updatedAt: result.updatedAt,
    };
  }

  // find for choose
  static async forChoose(): Promise<ResponseShadowFeatureType[] | null> {
    const result = await prisma.shadowFeature.findMany({
      select: {
        id: true,
        nama: true,
        nilai: true,
        isActive: true,
        activatedAt: true,
        deactivatedAt: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return result.map((item) => ({
      id: item.id,
      nama: item.nama,
      nilai: Number(item.nilai),
      isActive: item.isActive,
      activedAt: item.activatedAt,
      deactivedAt: item.deactivatedAt,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
    }));
  }
}
