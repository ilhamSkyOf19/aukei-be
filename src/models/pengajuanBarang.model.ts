import { StatusInventori } from "../../generated/prisma/enums";
import { IPenggunaInternalType } from "./penggunaInternal.model";

export interface ResponsePengajuanBarangType {
  id: number;
  keterangan: string;
  author: Pick<IPenggunaInternalType, "id" | "nama" | "username" | "role">;
  barangMasukId?: number | null;
  barangKeluarId?: number | null;
  status: StatusInventori;
  createdAt: Date;
  updatedAt: Date;
}

export const toResponsePengajuanBarangType = (
  barang: ResponsePengajuanBarangType,
): ResponsePengajuanBarangType => barang;
