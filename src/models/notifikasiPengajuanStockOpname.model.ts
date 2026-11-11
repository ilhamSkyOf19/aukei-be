import { MetaType, STATUS_STOCK_OPNAME_TYPE } from "../types/constant.types";
import { IPenggunaInternalType } from "./penggunaInternal.model";

export interface INotifikasiPengajuanStockOpnameType {
  id: number;
  author: Pick<IPenggunaInternalType, "id" | "nama" | "username" | "role">;
  stockOpnameId: number;
  updatedAt: Date;
  keterangan: string;
  status: STATUS_STOCK_OPNAME_TYPE;
}

export type ResponseNotifikasiPengajuanStockOpnameType =
  INotifikasiPengajuanStockOpnameType;

export interface ResponseNotifikasiPengajuanStockOpnameWithMetaType {
  data: ResponseNotifikasiPengajuanStockOpnameType[];
  meta: MetaType;
}

export interface ServicePushNotifikasiPengajuanStockOpnameType {
  stockOpnameId: number;
  authorId: number;
  status: STATUS_STOCK_OPNAME_TYPE;
  keterangan: string;
}
