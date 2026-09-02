import { ResponseNotifkasiPengajuanBarangType } from "./notifikasiPengajuanBarang.model";
import { INotifikasiProdukType } from "./notifikasiProduk.model";
import { INotifikasiTempo } from "./notifikasiTempo.model";
import { ResponseRiwayatPengajuanReturnForHighlightType } from "./riwayatPengajuanReturn.model";
import { ResponseRiwayatStockOpnameForNotifikasiType } from "./riwayatStockOpname.model";

interface INotifikasiGlobalType {
  notifikasiProduk: INotifikasiProdukType[];
  notifikasiTempoOverdue: INotifikasiTempo[];
  notifikasiPengajuanBarang: ResponseNotifkasiPengajuanBarangType[];
  notifikasiPengajuanReturBarang: ResponseRiwayatPengajuanReturnForHighlightType[];
  notifikasiPengajuanStockOpname: ResponseRiwayatStockOpnameForNotifikasiType[];
}

// response
export interface ResponseNotifikasiGlobalType extends INotifikasiGlobalType {}
