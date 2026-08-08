import { ResponseNotifkasiPengajuanBarangType } from "./notifikasiPengajuanBarang.model";
import { INotifikasiProdukType } from "./notifikasiProduk.model";
import { INotifikasiTempo } from "./notifikasiTempo.model";
import { ResponseRiwayatPengajuanReturnForHighlightType } from "./riwayatPengajuanReturn.model";

export interface INotifikasiGlobalType {
  notifikasiProduk: INotifikasiProdukType[];
  notifikasiTempoOverdue: INotifikasiTempo[];
  notifikasiPengajuanBarang: ResponseNotifkasiPengajuanBarangType[];
  notifikasiPengajuanReturBarang: ResponseRiwayatPengajuanReturnForHighlightType[];
}

// response
export interface ResponseNotifikasiGlobalType extends INotifikasiGlobalType {}
