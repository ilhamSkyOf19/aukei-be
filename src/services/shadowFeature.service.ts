import prisma from "../libs/prisma";
import {
  RequestCreateShadowFeatureType,
  ResponseShadowFeatureType,
  RequestUpdateShadowFeatureStatusType,
} from "../models/shadowFeature.model";

export class ShadowFeatureServices {
  // create
  static async create(
    req: RequestCreateShadowFeatureType,
  ): Promise<ResponseShadowFeatureType | null> {
    // get req
    const { nama } = req;

    // create
    const result = await prisma.shadowFeature.create({
      data: {
        nama: nama ?? "Cluster",
      },
      select: {
        id: true,
        nama: true,
        isActive: true,
        activatedAt: true,
        deactivatedAt: true,
        createdAt: true,
        updatedAt: true,
        isShowNavigation: true,
      },
    });

    // return
    return {
      id: result.id,
      nama: result.nama,
      isActive: result.isActive,
      activedAt: result.activatedAt,
      deactivedAt: result.deactivatedAt,
      createdAt: result.createdAt,
      updatedAt: result.updatedAt,
      showNavigation: result.isShowNavigation,
    };
  }

  // update is active
  static async updateIsActive(params: {
    id: number;
    req: RequestUpdateShadowFeatureStatusType;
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
        isActive: true,
        activatedAt: true,
        deactivatedAt: true,
        createdAt: true,
        updatedAt: true,
        isShowNavigation: true,
      },
    });

    // return
    return {
      id: result.id,
      nama: result.nama,
      isActive: result.isActive,
      activedAt: result.activatedAt,
      deactivedAt: result.deactivatedAt,
      createdAt: result.createdAt,
      updatedAt: result.updatedAt,
      showNavigation: result.isShowNavigation,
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
        isActive: true,
        activatedAt: true,
        deactivatedAt: true,
        isShowNavigation: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!result) return null;

    return {
      id: result.id,
      nama: result.nama,
      isActive: result.isActive,
      activedAt: result.activatedAt,
      deactivedAt: result.deactivatedAt,
      createdAt: result.createdAt,
      updatedAt: result.updatedAt,
      showNavigation: result.isShowNavigation,
    };
  }

  // find for choose
  static async forChoose(): Promise<ResponseShadowFeatureType[] | null> {
    const result = await prisma.shadowFeature.findMany({
      select: {
        id: true,
        nama: true,
        isActive: true,
        activatedAt: true,
        deactivatedAt: true,
        isShowNavigation: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return result.map((item) => ({
      id: item.id,
      nama: item.nama,
      isActive: item.isActive,
      activedAt: item.activatedAt,
      deactivedAt: item.deactivatedAt,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
      showNavigation: item.isShowNavigation,
    }));
  }

  // update show navigation
  static async updateShowNavigation(params: {
    id: number;
    req: {
      showNavigation: boolean;
    };
  }): Promise<ResponseShadowFeatureType | null> {
    const result = await prisma.shadowFeature.update({
      where: {
        id: params.id,
      },
      data: {
        isShowNavigation: params.req.showNavigation,
      },
      select: {
        id: true,
        nama: true,
        isActive: true,
        activatedAt: true,
        deactivatedAt: true,
        createdAt: true,
        updatedAt: true,
        isShowNavigation: true,
      },
    });

    return {
      id: result.id,
      nama: result.nama,
      isActive: result.isActive,
      activedAt: result.activatedAt,
      deactivedAt: result.deactivatedAt,
      createdAt: result.createdAt,
      updatedAt: result.updatedAt,
      showNavigation: result.isShowNavigation,
    };
  }
}
