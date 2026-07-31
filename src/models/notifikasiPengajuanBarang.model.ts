import { MetaType, STATUS_INVENTORI_TYPE } from "../types/constant.types";
import { ResponsePengajuanBarangType } from "./pengajuanBarang.model";

export interface ResponseNotifkasiPengajuanBarangType extends Pick<
  ResponsePengajuanBarangType,
  | "author"
  | "barangKeluarId"
  | "barangMasukId"
  | "updatedAt"
  | "keterangan"
  | "status"
  | "id"
> {}

export interface ResponseNotifikasiPengajuanBarangWithMetaType {
  data: ResponseNotifkasiPengajuanBarangType[];
  meta: MetaType;
}

// push notifikasi
export interface PushNotifikasiPengajuanBarangType {
  barangMasukId?: number;
  barangKeluarId?: number;
  authorId: number;
  status: STATUS_INVENTORI_TYPE;
  keterangan: string;
}
