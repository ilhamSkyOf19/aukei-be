import { MetaType, STATUS_STOCK_OPNAME_TYPE } from "../types/constant.types";
import { IPenggunaInternalType } from "./penggunaInternal.model";

export interface IRiwayatStockOpnameType {
  id: number;
  stockOpnameId: number;
  authorId: number;
  status: STATUS_STOCK_OPNAME_TYPE;
  keterangan: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export type ResponseRiwayatStockOpnameType = Omit<
  IRiwayatStockOpnameType,
  "authorId"
> & {
  author: Pick<
    IPenggunaInternalType,
    "id" | "nama" | "username" | "role" | "isActive"
  >;
};

export interface ServiceCreateRiwayatStockOpnameType {
  stockOpnameId: number;
  authorId: number;
  status: STATUS_STOCK_OPNAME_TYPE;
  keterangan?: string | null;
}

export interface ResponseRiwayatStockOpnameWithMetaType {
  data: ResponseRiwayatStockOpnameType[];
  meta: MetaType;
}

export interface ResponseRiwayatStockOpnameForHighlightType {
  id: number;
  stockOpnameId: number;
  kodeReferensi: string;
  status: STATUS_STOCK_OPNAME_TYPE;
  keterangan: string;
  createdAt: Date;
  updatedAt: Date;
  author: Pick<IPenggunaInternalType, "id" | "nama" | "role">;
}

export type ResponseRiwayatStockOpnameForNotifikasiType =
  ResponseRiwayatStockOpnameForHighlightType;

export interface ResponseRiwayatStockOpnameForNotifikasiWithMetaType {
  data: ResponseRiwayatStockOpnameForNotifikasiType[];
  meta: MetaType;
}
