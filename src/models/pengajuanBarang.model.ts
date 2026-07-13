import { StatusInventori } from "../../generated/prisma/enums";
import { MetaType, STATUS_INVENTORI_TYPE } from "../types/constant.types";
import { IPenggunaInternalType } from "./penggunaInternal.model";

export interface ResponsePengajuanBarangType {
  id: number;
  keterangan: string;
  author: Pick<IPenggunaInternalType, "id" | "nama" | "username" | "role">;
  barangMasukId?: number | null;
  barangKeluarId?: number | null;
  status: STATUS_INVENTORI_TYPE;
  createdAt: Date;
  updatedAt: Date;
}

export const toResponsePengajuanBarangType = (
  barang: ResponsePengajuanBarangType,
): ResponsePengajuanBarangType => barang;

export interface ResponsePengajuanBarangWithMetaType {
  data: Omit<
    ResponsePengajuanBarangType,
    "author" | "barangMasukId" | "barangKeluarId"
  >[];
  meta: MetaType;
}
