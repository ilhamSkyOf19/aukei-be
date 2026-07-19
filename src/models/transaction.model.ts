import {
  BOOKING_MODE,
  HPP_STATUS,
  MetaType,
  PAYMENT_METHOD_TYPE,
  TEMPO_STATUS_TYPE,
  TRANSACTION_STATUS_TYPE,
} from "../types/constant.types";
import { PaginationType } from "./pagination.model";
import { IPelangganType } from "./pelanggan.model";
import { IPenggunaInternalType } from "./penggunaInternal.model";
import { ResponseRingkasanStatistikType } from "./statistik.model";
import { DataTempoType, ITempo } from "./tempo.model";
import { ITempoInstallmentType } from "./tempoInstallment.model";
import {
  CreateTransactionDetailForServiceType,
  ITransactionDetailType,
} from "./transactionDetail.model";

export interface ITransactionType {
  id: number;
  nomorTransaksi: string | null;
  pelangganId: number;
  kasirId: number | null;
  totalItem: number;
  totalDiskon: number;
  totalBayar: number;
  diBayar: number | null;
  metodePembayaran: PAYMENT_METHOD_TYPE | null;
  details: Omit<ITransactionDetailType, "createdAt" | "updatedAt">[];
  tempo?: number;
  status: TRANSACTION_STATUS_TYPE;
  completedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

// query
export interface QueryRiwayatTransactionType extends PaginationType {
  startDate?: string;
  endDate?: string;
  metodePembayaran?: PAYMENT_METHOD_TYPE;
}

export interface DetailsForCreate extends Pick<
  ITransactionDetailType,
  "diskon" | "hargaJual" | "quantity"
> {
  produkId: number;
  quantityDelivered?: number;
}

// created transaction
export interface CreateTransactionForRequestType extends Pick<
  ITransactionType,
  "metodePembayaran" | "pelangganId"
> {
  status?: Exclude<TRANSACTION_STATUS_TYPE, "COMPLETED" | "CANCELLED" | "CART">;
  id?: number;
  diBayar: number;
  kembalian: number;
  kasirId: number;
  details: DetailsForCreate[];
  tempo?: DataTempoType;
}

// update transaction for request
// export interface UpdateTransactionForRequestType extends Partial<
//   Omit<CreateTransactionForRequestType, "details">
// > {
//   details?: (Pick<
//     ITransactionDetailType,
//     "diskon" | "hargaJual" | "quantity"
//   > & {
//     id?: number;
//     produkId: number;
//   })[];
// }

// created transaction for service
export interface CreateTransactionForServiceType extends Omit<
  ITransactionType,
  | "id"
  | "createdAt"
  | "updatedAt"
  | "details"
  | "status"
  | "completedAt"
  | "diBayar"
  | "tempo"
> {
  id?: number;
  diBayar: number;
  kembalian: number;
  details: CreateTransactionDetailForServiceType[];
  status?: Exclude<TRANSACTION_STATUS_TYPE, "COMPLETED" | "CANCELLED" | "CART">;
  fifoUpdates: {
    batchId: number;
    quantityDelivered: number;
  }[];
  fifoDetails: {
    produkId: number;
    quantityDelivered: number;
    hargaBeli: number;
    subtotalHpp: number;
    detailBarangMasukId: number;
  }[];
}

// update transaction for service
export interface UpdateTransactionForServiceType extends Partial<
  Omit<CreateTransactionForServiceType, "details" | "nomorTransaksi">
> {
  details?: (CreateTransactionDetailForServiceType & { id?: number })[];
}

// response tempo
export interface ResponseFieldTempo extends Pick<
  ITempo,
  "id" | "periode" | "totalTagihan" | "uangMuka" | "jumlahCicilan" | "status"
> {
  installments: Pick<
    ITempoInstallmentType,
    "id" | "cicilanKe" | "jatuhTempo" | "nominal"
  >[];
}

// response
export interface ResponseTransactionType extends Omit<
  ITransactionType,
  "tempo" | "pelangganId" | "kasirId"
> {
  pelanggan: Pick<IPelangganType, "id" | "nama" | "noWa">;
  kasir: Pick<IPenggunaInternalType, "id" | "nama"> | null;
  tempo: ResponseFieldTempo | null;
}

// to response
export const toResponseTransaction = (
  transaction: ResponseTransactionType,
): ResponseTransactionType => transaction;

// response with meta
export interface ResponseTransactionWithMetaType {
  meta: MetaType;
  data: (Omit<ResponseTransactionType, "tempo"> & { tempo: number | null })[];
}

// to response
export const toResponseTransactionWithMeta = (
  transaction: ResponseTransactionWithMetaType,
): ResponseTransactionWithMetaType => transaction;

export interface ResponseRiwayatTransactionType {
  data: (Pick<
    ITransactionType,
    | "id"
    | "nomorTransaksi"
    | "completedAt"
    | "totalItem"
    | "totalBayar"
    | "metodePembayaran"
  > & {
    pelanggan: Pick<IPelangganType, "id" | "nama" | "noWa">;
    kasir: Pick<IPenggunaInternalType, "id" | "nama" | "username"> | null;
    statusTempo?: TEMPO_STATUS_TYPE;
    status?: TRANSACTION_STATUS_TYPE;
  })[];
  meta: MetaType;
}

// response riwayat transaksi pelanggan
export interface ResponseRiwayatTransaksiPelangganType {
  data: {
    pelanggan: {
      id: number;
      nama: string;
      noWa: string;
      isActive: boolean;
    };
    statistik?: Pick<
      ResponseRingkasanStatistikType,
      | "totalTransaksi"
      | "totalOmzet"
      | "totalRataRataTransaksi"
      | "totalPiutangTempo"
      | "totalProdukTerjual"
      | "totalItemTerjual"
    >;
    transaksi?: (Pick<
      ITransactionType,
      | "id"
      | "nomorTransaksi"
      | "completedAt"
      | "totalItem"
      | "totalBayar"
      | "metodePembayaran"
    > & {
      pelanggan: Pick<IPelangganType, "id" | "nama" | "noWa">;
      statusTempo?: TEMPO_STATUS_TYPE;
      status?: TRANSACTION_STATUS_TYPE;
    })[];
  };
  meta?: MetaType;
}
