import { MetaType, STATUS_INVENTORI_TYPE } from "../types/constant.types";
import { ResponsePengajuanBarangType } from "./pengajuanBarang.model";

export type ResponseNotifikasiPengajuanBarangType = Pick<
  ResponsePengajuanBarangType,
  | "author"
  | "barangKeluarId"
  | "barangMasukId"
  | "updatedAt"
  | "keterangan"
  | "status"
  | "id"
>;

export interface ResponseNotifikasiPengajuanBarangWithMetaType {
  data: ResponseNotifikasiPengajuanBarangType[];
  meta: MetaType;
}

export interface ServicePushNotifikasiPengajuanBarangType {
  barangMasukId?: number;
  barangKeluarId?: number;
  authorId: number;
  status: STATUS_INVENTORI_TYPE;
  keterangan: string;
}
