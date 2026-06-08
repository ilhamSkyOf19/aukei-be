import prisma from "../libs/prisma";
import {
  ResponseJenisKeluarType,
  toResponseJenisKeluar,
} from "../models/jenisKeluar.model";

export class JenisKeluarServices {
  // find all
  static async findAll(): Promise<ResponseJenisKeluarType[] | null> {
    // call db
    const result = await prisma.jenisKeluar.findMany({
      select: {
        id: true,
        nama: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return result.map((item) => toResponseJenisKeluar(item));
  }
}
