import { MetaType } from "../types/constant.types";

export interface IPelangganType {
  id: number;
  nama: string;
  noWa: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreatePelangganType extends Pick<IPelangganType, "nama"> {
  noWa?: string;
}

export interface UpdatePelangganType extends Partial<CreatePelangganType> {}

export interface ResponsePelangganType extends IPelangganType {}

export const toResponsePelanggan = (
  pelanggan: ResponsePelangganType,
): ResponsePelangganType => pelanggan;

export interface ResponsePelangganWithMetaType {
  data: Array<ResponsePelangganType & { label: "lama" | "baru" }>;
  meta: MetaType;
}

interface ResponsePelangganForKeranjangType extends Pick<
  IPelangganType,
  "id" | "nama" | "noWa"
> {
  keranjangId: number;
  totalItem: number;
  updatedAtCart: Date;
}

export interface ResponsePelangganForKeranjangWithMetaType {
  data: ResponsePelangganForKeranjangType[];
  meta: MetaType;
}

export const toResponsePelangganForKeranjang = (
  pelanggan: ResponsePelangganForKeranjangType,
): ResponsePelangganForKeranjangType => ({
  ...pelanggan,
});

export interface ResponsePelangganWithRiwayatAndMetaType {
  data: (IPelangganType & {
    label: "lama" | "baru";
    totalTransaction?: number;
    booking?: number;
    kredit?: {
      berjalan: number;
      selesai: number;
      terlambat: number;
    };
  })[];
  meta: MetaType;
}
