import { INSTALLMENT_STATUS_TYPE } from "../types/constant.types";

export interface ITempoInstallmentType {
  id: number;
  tempoId: number;
  cicilanKe: number;
  jatuhTempo: Date;
  nominal: number;
  status: INSTALLMENT_STATUS_TYPE;
  tanggalLunas: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateInstallmentType extends Pick<
  ITempoInstallmentType,
  "cicilanKe" | "jatuhTempo" | "nominal"
> {}
