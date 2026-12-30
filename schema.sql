-- SiapTayang: struktur database, mengikuti lib/data.ts
-- Jalankan sekali di Supabase > SQL Editor pada proyek yang masih kosong.
-- Isi 12 aturan tetap di lib/aturan/aturan.json, supaya tidak ada dua salinan.

create table produk (
  kunci            uuid primary key default gen_random_uuid(),  -- hanya untuk server
  sesi_id          uuid not null,  -- ID pengunjung dari cookie
  id               text not null,  -- id di data.ts, misalnya demo-1
  status           text not null default 'baru' check (status in
                     ('baru', 'diperiksa', 'perlu_jawaban', 'siap_ditinjau', 'gagal', 'tayang', 'dibatalkan')),
  putaran          int not null default 0 check (putaran >= 0),
  foto             text[] not null default '{}',
  iklan_judul      text not null,
  iklan_deskripsi  text not null,
  kemasan          jsonb not null default '{}',  -- bentuknya sama dengan tipe Kemasan
  jumlah_langkah   int not null default 0,       -- sejak pemeriksaan terakhir dimulai
  dikunci_sampai   timestamptz,                  -- terisi saat satu langkah sedang berjalan
  dibuat_pada      timestamptz not null default now(),
  unique (sesi_id, id)
);

create table draf (
  produk_kunci   uuid not null references produk on delete cascade,
  versi          int not null check (versi >= 1),
  judul          text not null,
  deskripsi      text not null,
  sisa_temuan    text[] not null default '{}',
  kata_baru      text[] not null default '{}',
  sudah_diperiksa boolean not null default false,
  dibuat_pada    timestamptz not null default now(),
  primary key (produk_kunci, versi)
);

create table temuan (
  produk_kunci    uuid not null references produk on delete cascade,
  id              text not null,
  aturan_no       int not null check (aturan_no between 1 and 12),
  lokasi          text not null check (lokasi in ('judul', 'deskripsi', 'kemasan')),
  kutipan         text,
  pembanding      text,
  alasan          text not null,
  status          text not null check (status in ('berisiko', 'perlu_dicek')),
  tindakan        text not null check (tindakan in ('hapus', 'minta_bukti', 'lengkapi', 'cocokkan')),
  saran           text not null,
  diperiksa_oleh  text not null,
  primary key (produk_kunci, id),
  check (aturan_no = 11 or coalesce(kutipan, '') <> '')
);

create table pertanyaan (
  produk_kunci  uuid not null references produk on delete cascade,
  id            text not null,
  teks          text not null,
  jenis         text not null check (jenis in ('foto', 'pilihan')),
  pilihan       text[],
  jawaban       text,
  primary key (produk_kunci, id)
);

create table keputusan (
  produk_kunci         uuid primary key references produk on delete cascade,
  pilihan              text not null check (pilihan in ('setuju', 'batal')),
  versi_draf           int not null,
  kata_baru_diperiksa  boolean not null default false,
  waktu                timestamptz not null default now()
);

create table langkah (
  produk_kunci  uuid not null references produk on delete cascade,
  urutan        int not null check (urutan >= 1),
  tool          text not null check (tool in
                  ('baca_kemasan', 'cek_label', 'cari_aturan', 'cek_iklan',
                   'tanya_penjual', 'simpan_draf', 'ajukan_tayang')),
  ringkasan     text not null,
  status        text not null check (status in ('berhasil', 'gagal', 'menunggu')),
  primary key (produk_kunci, urutan)
);

-- Teks draf tidak boleh berubah. Perubahan penjual harus menjadi versi baru.
create function tolak_ubah_draf() returns trigger language plpgsql set search_path = public as $$
begin
  if (new.produk_kunci, new.versi, new.judul, new.deskripsi)
     is distinct from (old.produk_kunci, old.versi, old.judul, old.deskripsi) then
    raise exception 'Teks draf tidak boleh diubah. Buat versi baru.';
  end if;
  if old.sudah_diperiksa then
    raise exception 'Draf yang sudah diperiksa tidak boleh diubah.';
  end if;
  return new;
end $$;
create trigger draf_tetap before update on draf
  for each row execute function tolak_ubah_draf();

-- Gerbang tayang: berlaku walaupun kode server salah.
create function cek_boleh_tayang() returns trigger language plpgsql set search_path = public as $$
declare
  d draf;
  k keputusan;
  kolom text;
begin
  if new.status <> 'tayang' then return new; end if;
  if tg_op = 'UPDATE' and old.status = 'tayang' then return new; end if;
  if tg_op = 'INSERT' or old.status <> 'siap_ditinjau' then
    raise exception 'Produk belum siap ditinjau.';
  end if;
  select * into d from draf where produk_kunci = new.kunci order by versi desc limit 1;
  if not found or not d.sudah_diperiksa then
    raise exception 'Draf terbaru belum diperiksa.';
  end if;
  select * into k from keputusan where produk_kunci = new.kunci;
  if not found or k.pilihan <> 'setuju' or k.versi_draf <> d.versi then
    raise exception 'Versi draf terbaru belum disetujui penjual.';
  end if;
  if cardinality(d.kata_baru) > 0 and not k.kata_baru_diperiksa then
    raise exception 'Kata baru belum diperiksa penjual.';
  end if;
  if new.kemasan->>'dikonfirmasi_penjual' is distinct from 'true' then
    raise exception 'Isi kemasan belum dikonfirmasi penjual.';
  end if;
  foreach kolom in array array['nama_produk', 'daftar_bahan', 'berat_bersih', 'produsen',
                               'produksi', 'kedaluwarsa', 'izin_edar'] loop
    if coalesce(new.kemasan->>kolom, '') in ('', '[]') then
      raise exception 'Keterangan wajib belum lengkap: %', kolom;
    end if;
  end loop;
  return new;
end $$;
create trigger gerbang_tayang before insert or update on produk
  for each row execute function cek_boleh_tayang();

-- Dipanggil di awal /periksa. true = boleh menjalankan satu langkah.
-- false = langkah lain masih berjalan, status tidak cocok, atau batas 20 tercapai.
create function ambil_giliran(p_kunci uuid) returns boolean
language plpgsql set search_path = public as $$
declare p produk;
begin
  select * into p from produk where kunci = p_kunci for update;
  if not found or p.status not in ('baru', 'gagal', 'diperiksa') then return false; end if;
  if p.dikunci_sampai > now() then return false; end if;
  if p.status = 'diperiksa' and p.jumlah_langkah >= 20 then
    update produk set status = 'gagal', dikunci_sampai = null where kunci = p_kunci;
    return false;
  end if;
  update produk set
    status = 'diperiksa',
    jumlah_langkah = case when p.status = 'diperiksa' then p.jumlah_langkah + 1 else 1 end,
    dikunci_sampai = now() + interval '2 minutes'
  where kunci = p_kunci;
  return true;
end $$;

-- Dipanggil di akhir /periksa, termasuk saat langkahnya gagal.
create function selesai_giliran(p_kunci uuid, p_status text) returns void
language sql set search_path = public as $$
  update produk set status = p_status, dikunci_sampai = null
  where kunci = p_kunci and status = 'diperiksa';
$$;

-- Dipanggil oleh /keputusan. Jika satu syarat gagal, semuanya dibatalkan.
create function putuskan(p_kunci uuid, p_pilihan text, p_versi int, p_kata_ok boolean) returns void
language plpgsql set search_path = public as $$
declare s text;
begin
  select status into s from produk where kunci = p_kunci for update;
  if not found then raise exception 'Produk tidak ditemukan.'; end if;
  if s in ('tayang', 'dibatalkan') then raise exception 'Produk ini sudah diputuskan.'; end if;
  insert into keputusan (produk_kunci, pilihan, versi_draf, kata_baru_diperiksa)
    values (p_kunci, p_pilihan, p_versi, coalesce(p_kata_ok, false));
  update produk set dikunci_sampai = null,
    status = case p_pilihan when 'setuju' then 'tayang' else 'dibatalkan' end
  where kunci = p_kunci;
end $$;

-- Browser tidak boleh mengakses database langsung. Semua akses lewat server.
alter table produk      enable row level security;
alter table draf        enable row level security;
alter table temuan      enable row level security;
alter table pertanyaan  enable row level security;
alter table keputusan   enable row level security;
alter table langkah     enable row level security;
revoke all on produk, draf, temuan, pertanyaan, keputusan, langkah from anon, authenticated;
grant select, insert, update, delete on produk, draf, temuan, pertanyaan, keputusan, langkah to service_role;
revoke execute on function ambil_giliran(uuid), selesai_giliran(uuid, text),
  putuskan(uuid, text, int, boolean) from public, anon, authenticated;
grant execute on function ambil_giliran(uuid), selesai_giliran(uuid, text),
  putuskan(uuid, text, int, boolean) to service_role;
