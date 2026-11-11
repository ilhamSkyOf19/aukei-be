import { MetaType, STATUS_STOCK_OPNAME_TYPE } from "../types/constant.types";
import { IPenggunaInternalType } from "./penggunaInternal.model";

export interface IPengajuanStockOpnameType {
  id: number;
  kodeReferensi: string;
  tanggalOpname: Date;
  status: STATUS_STOCK_OPNAME_TYPE;
  verifiedAt: Date | null;
  alasanReject: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ResponsePengajuanStockOpnameType extends IPengajuanStockOpnameType {
  countDetailStockOpname: number;
  adminOpname: Pick<
    IPenggunaInternalType,
    "id" | "nama" | "username" | "role" | "isActive"
  >;
  verifiedBy: Pick<
    IPenggunaInternalType,
    "id" | "nama" | "username" | "role" | "isActive"
  > | null;
}

export interface ResponsePengajuanStockOpnameWithMetaType {
  data: ResponsePengajuanStockOpnameType[];
  meta: MetaType;
}
