-- Rapiklan: pengaman tambahan. Jalankan sekali di Supabase > SQL Editor, setelah schema.sql.

-- Produk yang sudah tayang atau dibatalkan tidak boleh diubah lagi.
create function tolak_ubah_produk_selesai() returns trigger
language plpgsql set search_path = public as $$
begin
  if old.status in ('tayang', 'dibatalkan') then
    raise exception 'Produk yang sudah diputuskan tidak boleh diubah.';
  end if;
  return new;
end $$;
create trigger produk_selesai_tetap before update on produk
  for each row execute function tolak_ubah_produk_selesai();

-- Izin edar harus null, atau punya jenis yang dikenal dan nomor yang terisi.
alter table produk add constraint izin_edar_lengkap check (
  coalesce(jsonb_typeof(kemasan->'izin_edar'), 'null') = 'null'
  or (
    coalesce(kemasan->'izin_edar'->>'jenis', '') in ('MD', 'ML', 'P-IRT')
    and btrim(coalesce(kemasan->'izin_edar'->>'nomor', '')) <> ''
  )
);

revoke execute on function tolak_ubah_produk_selesai() from public, anon, authenticated;
