import { JENIS_NOTIFIKASI_PRODUK_TYPE } from "../types/constant.types";

// generate jenis notiikasi produk
export const generateJenisNotifikasiProduk = (params: {
  stokMinimum: number;
  stokCurrent: number;
}): JENIS_NOTIFIKASI_PRODUK_TYPE | null => {
  const { stokCurrent, stokMinimum } = params;

  if (stokCurrent === 0) {
    return JENIS_NOTIFIKASI_PRODUK_TYPE.STOK_EMPTY;
  } else if (stokCurrent < 0) {
    return JENIS_NOTIFIKASI_PRODUK_TYPE.STOK_MINUS;
  } else if (stokCurrent <= stokMinimum) {
    return JENIS_NOTIFIKASI_PRODUK_TYPE.STOK_MINIMUM;
  } else {
    return null;
  }
};

export const PRIORITY_NOTIFIKASI_PRODUK: Record<
  JENIS_NOTIFIKASI_PRODUK_TYPE,
  number
> = {
  STOK_MINUS: 1,
  STOK_EMPTY: 2,
  STOK_MINIMUM: 3,
};
