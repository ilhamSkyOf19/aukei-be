import { INSTALLMENT_STATUS_TYPE, MetaType } from "../types/constant.types";
import { IPelangganType } from "./pelanggan.model";
import { ITempo } from "./tempo.model";
import { ITempoInstallmentType } from "./tempoInstallment.model";

// response notifikasi overdue
export interface INotifikasiTempo extends Pick<
  ITempoInstallmentType,
  "cicilanKe" | "jatuhTempo" | "nominal" | "status"
> {
  pelanggan: Pick<IPelangganType, "id" | "nama" | "noWa">;
  tempoId: number;
}

export interface PushNotifikasiTempoType {
  tempoId: number;
  installmentId: number;
}

export interface INotifikasiTempoWithMetaType {
  data: INotifikasiTempo[];
  meta: MetaType;
}
