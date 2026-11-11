import {
  MetaType,
  PAYMENT_METHOD_TYPE,
  TEMPO_STATUS_TYPE,
} from "../types/constant.types";
import { ResponseTransactionPaymentType } from "./paymentTransaction.model";
import { IPelangganType } from "./pelanggan.model";
import {
  RequestCreateTempoInstallmentType,
  ITempoInstallmentType,
  ResponseTempoInstallmentType,
} from "./tempoInstallment.model";

// TEMPO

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

// REQUEST

export type RequestCreateTempoDataType = Pick<
  ITempo,
  "uangMuka" | "periode" | "jumlahCicilan"
> & {
  installments?: RequestCreateTempoInstallmentType[];
};

export interface RequestCreateTempoType extends Pick<
  ITempo,
  "periode" | "transactionId" | "uangMuka" | "jumlahCicilan"
> {
  paymentUangMuka?: {
    metodePaymentUangMuka: PAYMENT_METHOD_TYPE;
    dibayar: number;
    kembalian: number;
  };
  installments: RequestCreateTempoInstallmentType[];
}

// SERVICE

export interface ServiceCreateTempoType extends Pick<
  ITempo,
  "periode" | "totalTagihan" | "transactionId" | "uangMuka" | "jumlahCicilan"
> {
  paymentUangMuka?: {
    metodePaymentUangMuka: PAYMENT_METHOD_TYPE;
    dibayar: number;
    kembalian: number;
  };
  installments: RequestCreateTempoInstallmentType[];
  kasirId: number;
}

export type ServiceCreateNonInstallmentTempoType = Pick<
  ITempo,
  "periode" | "totalTagihan" | "transactionId" | "uangMuka" | "jumlahCicilan"
>;

// RESPONSE

export type ResponseTempoType = ITempo;

export type ResponseNonInstallmentTempoType = Omit<ITempo, "installments">;

export interface ResponseTempoDataType {
  id: number;
  pelanggan: Pick<IPelangganType, "id" | "nama" | "noWa">;
  totalTransaksiTempo: number;
  tagihanBelumLunas: number;
  tagihanLunas: number;
  jatuhTempoTerdekat?: Date;
  status: TEMPO_STATUS_TYPE;
}

export interface ResponseTempoWithPelangganWithMetaType {
  data: ResponseTempoDataType[];
  meta: MetaType;
}

export interface ResponseStatistikTempoType {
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

export interface ResponseTempoWithPelangganDetailWithMetaType {
  data: ResponseTempoWithPelangganDetailType[];
  meta: MetaType;
}

export interface ResponseTempoWithInstallmentType extends Pick<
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
  installments: ResponseTempoInstallmentType[];
  paymentTransactions?: Pick<
    ResponseTransactionPaymentType,
    "metodePembayaran" | "nominal" | "diBayar" | "kembalian"
  >[];
}
