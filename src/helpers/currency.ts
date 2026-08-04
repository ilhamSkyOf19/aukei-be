/**
 * Format angka menjadi format ribuan ala Rupiah, contoh: 6750000 -> "6,750,000".
 * Sengaja tidak menambahkan prefix "Rp" di sini karena di beberapa tempat pada
 * struk (contoh gambar referensi) angka ditulis polos tanpa "Rp".
 * Prefix "Rp" ditambahkan manual di view saat memang dibutuhkan (mis. Grand Total).
 */
export function formatAngka(value: number): string {
  return new Intl.NumberFormat("en-US").format(Math.round(value));
}

export function formatRupiah(value: number): string {
  return `Rp ${formatAngka(value)}`;
}
