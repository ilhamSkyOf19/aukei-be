# Sprint 1

- [✅] Membuat service api pelanggan
- [✅] Membuat field baru is active untuk produk, jadi jika delete maka isActive nya false
- [✅] Membuat field img ke produk
- [✅] Membuat service api barang masuk
- [✅] Membuat Service api barang keluar

- [✅] Membuat fitur notifikasi untuk peringatan stok minimum barang
- [✅] Membuat fitur notifikasi untuk peringatan stok habis
- [✅] Membuat filter range date barang masuk
- [✅] Membuat filter range date barang keluar

# Sprint 2

- [✅] Membuat notifikasi produk
- [✅] Membuat REST API Full data pelanggan

- [ ] Membuat Rest api full transaksi
  - [✅] Service Create
  - [✅] Service Update
  - [✅] Service Completed
  - [✅] Service Find All
  - [✅] Pembayaran Tempo - Urgent

  - [✅] Membuat service Chart

  - [✅] Memperbaiki schema dari barang masuk, stok sisa jangan di isi sebelum di posted !

  - [✅] Membuat API Only Riwayat Transaksi no statistik
    - [✅] Filter berdasarkan pelanggan
    - [✅] Filter Range Date
    - [✅] Filter Sort
    - [✅] Filter Search
    - [✅] Pagination
    - [✅] Metode Pembayaran

## Minggu

- [✅] membuat field is active untuk pegawai
- [✅] membuat field is active untuk produkg
- [✅] membuat service daftar pengajuan barang masuk oleh kasir
- [✅] membuat service daftar pengajuan barang keluar oleh kasir
- [✅] menyesuaikan service ajukan barang masuk oleh kasir
- [✅] menyesuaikan service ajukan pengajuan barang keluar oleh kasir

- [✅] Membuat service booking transaksi

- [✅] Membuat service tempo detail by pelanggan

- [✅] Membuat service daftar installmenst

- [✅] Membuat service bayar installmenst
  - [✅] Buat kondisi ketika installment terakhir sudah di bayarkan maka update status tempo nya menjadi PAID

- [✅] Membuat service BOOKING
  - [✅] update data produk
  - [✅] Perbaiki service keranjang !
  - [✅] Perbaiki saat booking jangan minus stok nya
  - [✅] Tambahkan response tersedia stok saat ini
  - [✅] Ada bug saat membuat transaksi booking , sub total nya tidak compare dengan total harga - diskon
  - [✅] Pada Pembayaran tempo payment sertakan kasir yang menangani nya

  - [✅] Buat statistik kebutuhan booking atau kebutuhan barang

- [✅] update pembayaran booking -> agar dapat complated

- [✅] Membuat service untuk update trasanaksi booking
  - [✅] Update Harga Dan Diskon

- [✅] Daftar total produk terjual

- [✅] Daftar total pelanggan transaksi

- [✅] cek di service pengeluaran barang jika ada miss terkait push notifikasi stok minim atau habis

- [✅] Membuat service push notifikasi jika ada tagihan yang overdue atau terlambat dan hampir jatuh tempo

- [✅] Buat service notifikasi pengajuan barang

- [✅] Buat fitur struk
- [✅] Struk transaksi
- [✅] Struk tempo

- Fitur retur barang

- [✅] Selesaikan pengerjaan service return
  - [✅] Menyesuaikan response nya
  - [✅] Membuat service pengajuan
  - [✅] Membuat service push riwayat return pengajuan
  - [✅] Buat push riwayat return saat verifikasi
  - [✅] Buat service find all riwayat by role
  - [✅] Membuat cancel verify
  - [✅] Testing Ulang + Testing Status Rejected
  - [✅] Melengkapi data database di tabel return agar tidak null (jika tidak di butuhkan hapus saja)
  - [✅] Lengkapi validasi
  - [✅] Ada perubahan di custom total refund , sekarang custom nya ada di return transaction bukan di setiap detail nya, bersihkan data di db -> migrate -> generate -> sesuaikan service nya -> testing ulang
  - [✅] Buat service daftar retur barang berdasarkan role nya
  - [❗] Buat service update

  - [ ] Integrasi FE
  - [ ] Testing + FE

- [ ] Struk surat jalan

- [ ] Sesuaikan throw new Error di service agar menggunakan custom error -> AppError -> contoh di service barang keluar

- [ ] Sesuaikan lagi statistik nya

- [ ] Buat UI booking

- [ ] Membuat service retur barang !

- [ ] Service Delete Produk

- [ ] Membuat service find produk non active

- [✅] Keranjang Transaksi
- [ ] Membuat api service delete produk di dalam details pada keranjang
