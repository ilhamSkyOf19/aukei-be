import { MetaType } from "../types/constant.types";
import { IPelangganType } from "./pelanggan.model";
import { ITempoInstallmentType } from "./tempoInstallment.model";

export type INotifikasiTempo = Pick<
  ITempoInstallmentType,
  "cicilanKe" | "jatuhTempo" | "nominal" | "status"
> & {
  pelanggan: Pick<IPelangganType, "id" | "nama" | "noWa">;
  tempoId: number;
};

export interface ServicePushNotifikasiTempoType {
  tempoId: number;
  installmentId: number;
}

export interface ResponseNotifikasiTempoWithMetaType {
  data: INotifikasiTempo[];
  meta: MetaType;
}
