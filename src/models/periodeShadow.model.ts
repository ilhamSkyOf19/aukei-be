export interface IPeriodeShadowType {
  id: number;
  tahun: number;
  nilai: number;
  createdAt?: Date;
  updatedAt?: Date;
}

export type RequestCreatePeriodeShadowType = Pick<
  IPeriodeShadowType,
  "tahun" | "nilai"
>;

export type RequestUpdatePeriodeShadowType =
  Partial<RequestCreatePeriodeShadowType>;

export type ResponsePeriodeShadowType = IPeriodeShadowType;
