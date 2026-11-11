import { MetaType } from "../types/constant.types";

export interface IPelangganType {
  id: number;
  nama: string;
  noWa: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export type RequestCreatePelangganType = Pick<IPelangganType, "nama"> & {
  noWa?: string;
};

export type RequestUpdatePelangganType = Partial<RequestCreatePelangganType>;

export type ResponsePelangganType = IPelangganType;

export interface ResponsePelangganWithMetaType {
  data: Array<ResponsePelangganType & { label: "lama" | "baru" }>;
  meta: MetaType;
}

export type ResponsePelangganKeranjangType = Pick<
  IPelangganType,
  "id" | "nama" | "noWa"
> & {
  keranjangId: number;
  totalItem: number;
  updatedAtCart: Date;
};

export interface ResponsePelangganKeranjangWithMetaType {
  data: ResponsePelangganKeranjangType[];
  meta: MetaType;
}

export interface ResponsePelangganWithRiwayatAndMetaType {
  data: Array<
    IPelangganType & {
      label: "lama" | "baru";
      totalTransaction?: number;
      booking?: number;
      kredit?: {
        berjalan: number;
        selesai: number;
        terlambat: number;
      };
    }
  >;
  meta: MetaType;
}
