import { ResponseNotifkasiPengajuanBarangType } from "./notifikasiPengajuanBarang.model";
import { INotifikasiProdukType } from "./notifikasiProduk.model";
import { INotifikasiTempo } from "./notifikasiTempo.model";

export interface INotifikasiGlobalType {
  notifikasiProduk: INotifikasiProdukType[];
  notifikasiTempoOverdue: INotifikasiTempo[];
  notifikasiPengajuanBarang: ResponseNotifkasiPengajuanBarangType[];
}

// response
export interface ResponseNotifikasiGlobalType extends INotifikasiGlobalType {}
