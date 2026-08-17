export interface IJenisKeluarType {
  id: number;
  nama: string;
  createdAt: Date;
  updatedAt: Date;
}

// response
export interface ResponseJenisKeluarType extends IJenisKeluarType {}

// to response
export const toResponseJenisKeluar = (
  jenisKeluar: ResponseJenisKeluarType,
): ResponseJenisKeluarType => jenisKeluar;
