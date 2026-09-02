import { MetaType, STATUS_STOCK_OPNAME_TYPE } from "../types/constant.types";
import { IPenggunaInternalType } from "./penggunaInternal.model";

// ==================================================
// RESPONSE NOTIFIKASI PENGAJUAN STOCK OPNAME
// ==================================================

export interface ResponseNotifikasiPengajuanStockOpnameType {
  id: number;

  author: Pick<IPenggunaInternalType, "id" | "nama" | "username" | "role">;

  stockOpnameId: number;

  updatedAt: Date;

  keterangan: string;

  status: STATUS_STOCK_OPNAME_TYPE;
}

// ==================================================
// RESPONSE WITH META
// ==================================================

export interface ResponseNotifikasiPengajuanStockOpnameWithMetaType {
  data: ResponseNotifikasiPengajuanStockOpnameType[];

  meta: MetaType;
}

// ==================================================
// PUSH NOTIFIKASI
// ==================================================

export interface PushNotifikasiPengajuanStockOpnameType {
  stockOpnameId: number;

  authorId: number;

  status: STATUS_STOCK_OPNAME_TYPE;

  keterangan: string;
}
