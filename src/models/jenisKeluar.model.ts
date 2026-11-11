export interface IJenisKeluarType {
  id: number;
  nama: string;
  createdAt: Date;
  updatedAt: Date;
}

export type RequestCreateJenisKeluarType = Pick<IJenisKeluarType, "nama">;

export type RequestUpdateJenisKeluarType =
  Partial<RequestCreateJenisKeluarType>;

export type ResponseJenisKeluarType = IJenisKeluarType;
