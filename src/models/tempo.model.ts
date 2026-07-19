import { MetaType, TEMPO_STATUS_TYPE } from "../types/constant.types";
import { IPelangganType } from "./pelanggan.model";
import {
  CreateInstallmentType,
  ITempoInstallmentType,
} from "./tempoInstallment.model";
import { ITempoPaymentType } from "./tempoPayment.model";

export interface ITempo {
  id: number;
  transactionId: number;
  totalTagihan: number;
  periode: number;
  jumlahCicilan: number;
  uangMuka?: number | null;
  status: TEMPO_STATUS_TYPE;
  installments: Omit<ITempoInstallmentType, "tempoId">[];
  payments: Omit<ITempoPaymentType, "tempoId">[];
  createdAt: Date;
  updatedAt: Date;
}

// create
export interface CreateTempoType extends Pick<
  ITempo,
  "uangMuka" | "periode" | "jumlahCicilan"
> {}

export interface DataTempoType extends CreateTempoType {
  installments: CreateInstallmentType[];
}

// // create for service
export interface CreateTempoForServiceType extends Pick<
  ITempo,
  "periode" | "totalTagihan" | "transactionId" | "uangMuka" | "jumlahCicilan"
> {
  installments: CreateInstallmentType[];
}

// response tempo
export interface ResponseTempoType extends ITempo {}

// to response
export const toResponseTempo = (tempo: ResponseTempoType): ResponseTempoType =>
  tempo;

export interface DataTempoForResponseType {
  id: number;
  pelanggan: Pick<IPelangganType, "id" | "nama" | "noWa">;
  totalTransaksiTempo: number;
  tagihanBelumLunas: number;
  tagihanLunas: number;
  jatuhTempoTerdekat: Date | undefined;
  status: TEMPO_STATUS_TYPE;
}

// response tempo with pelanggan
export interface ResponseTempoWithPelangganWithMetaType {
  data: DataTempoForResponseType[];
  meta: MetaType;
}

// response statistik
export interface ResponseStatistikTempo {
  totalPelanggan: number;
  totalTagihanBelumSelesai: number;
  totalTagihanSelesai: number;
  totalTransaksiKredit: number;
  totalTagihanJatuhTempo: number;
}
