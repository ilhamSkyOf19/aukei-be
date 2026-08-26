import {
  MetaType,
  PAYMENT_METHOD_TYPE,
  TEMPO_STATUS_TYPE,
} from "../types/constant.types";
import { ResponseTransactionPaymentType } from "./paymentTransaction.model";
import { IPelangganType } from "./pelanggan.model";
import {
  CreateInstallmentType,
  ITempoInstallmentType,
  ResponseInstallmentType,
} from "./tempoInstallment.model";

export interface ITempo {
  id: number;
  transactionId: number;
  totalTagihan: number;
  periode: number;
  jumlahCicilan: number;
  uangMuka?: number | null;
  status: TEMPO_STATUS_TYPE;
  installments: Omit<ITempoInstallmentType, "tempoId">[];
  createdAt: Date;
  updatedAt: Date;
}

// create
interface CreateTempoType extends Pick<
  ITempo,
  "uangMuka" | "periode" | "jumlahCicilan"
> {}

export interface DataTempoType extends CreateTempoType {
  installments?: CreateInstallmentType[];
}

// // create for service

export interface CreateTempoForServiceType extends Pick<
  ITempo,
  "periode" | "totalTagihan" | "transactionId" | "uangMuka" | "jumlahCicilan"
> {
  paymentUangMuka?: {
    metodePaymentUangMuka: PAYMENT_METHOD_TYPE;
    dibayar: number;
    kembalian: number;
  };
  installments: CreateInstallmentType[];
  kasirId: number;
}

// create for service
export interface CreateTempoForRequestType extends Pick<
  ITempo,
  "periode" | "transactionId" | "uangMuka" | "jumlahCicilan"
> {
  paymentUangMuka?: {
    metodePaymentUangMuka: PAYMENT_METHOD_TYPE;
    dibayar: number;
    kembalian: number;
  };
  installments: CreateInstallmentType[];
}

export interface CreateTempoNonWithInstallmentForServiceType extends Pick<
  ITempo,
  "periode" | "totalTagihan" | "transactionId" | "uangMuka" | "jumlahCicilan"
> {}

// response tempo
export interface ResponseTempoType extends ITempo {}

// to response
export const toResponseTempo = (tempo: ResponseTempoType): ResponseTempoType =>
  tempo;

export interface ResponseNonInstallmentTempoType extends Omit<
  ITempo,
  "installments"
> {}

export interface DataTempoForResponseType {
  id: number;
  pelanggan: Pick<IPelangganType, "id" | "nama" | "noWa">;
  totalTransaksiTempo: number;
  tagihanBelumLunas: number;
  tagihanLunas: number;
  jatuhTempoTerdekat?: Date;
  status: TEMPO_STATUS_TYPE;
}

// response tempo with pelanggan
export interface ResponseTempoWithPelangganWithMetaType {
  data: DataTempoForResponseType[];
  meta: MetaType;
}

// response statistik
export interface ResponseStatistikTempo {
  pelanggan?: Pick<IPelangganType, "id" | "nama" | "noWa" | "isActive">;
  totalPelanggan: number;
  totalTagihanBelumSelesai: number;
  totalTagihanSelesai: number;
  totalTransaksiKredit: number;
  totalTagihanJatuhTempo: number;
}

export interface ResponseTempoWithPelangganDetailType {
  id: number;
  nomorTransaksi: string | null;
  tanggalTransaksi: Date;
  metodePembayaran: PAYMENT_METHOD_TYPE;
  totalTagihan: number;
  tenor: number;
  periode: number;
  jumlahCicilan: number;
  sisaCicilanBelumSelesai: number;
  tagihanBelumLunas: number;
  tagihanLunas: number;
  jatuhTempoTerdekat?: Date;
  status: TEMPO_STATUS_TYPE;
}

// tempo detail
export interface ResponseTempoWithPelangganDetailWithMetaType {
  data: ResponseTempoWithPelangganDetailType[];
  meta: MetaType;
}

// response
export interface ResponseTempoWithInstallment extends Pick<
  ITempo,
  "uangMuka" | "jumlahCicilan" | "periode"
> {
  transactionId: number;
  nomorTransaksi?: string | null;
  tanggalTransaksi: Date;
  pelanggan: Pick<IPelangganType, "id" | "nama" | "noWa" | "isActive">;
  statusTempo: TEMPO_STATUS_TYPE;
  sisaCicilanBelumSelesai: number;
  diskon: number;
  totalTagihan: number;
  sisaTagihan: number;
  totalTagihanLunas: number;
  installments: ResponseInstallmentType[];
  paymentTransactions?: Pick<
    ResponseTransactionPaymentType,
    "metodePembayaran" | "nominal" | "diBayar" | "kembalian"
  >[];
}
