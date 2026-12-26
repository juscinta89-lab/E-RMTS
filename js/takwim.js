/* =========================================================
   TAKWIM PERSEKOLAHAN KPM — data cuti sekolah
   ---------------------------------------------------------
   CARA TAMBAH TAHUN BARU (sekali setahun):
   1. Salin blok `2026:{...}` di bawah, tukar tahunnya.
   2. Isi tarikh dari Takwim Persekolahan KPM:
        Lampiran A -> Kumpulan A (Kedah, Kelantan, Terengganu)
        Lampiran B -> Kumpulan B (negeri lain)
        Lampiran C -> cuti perayaan (masukkan dalam kumpulan masing-masing)
   3. Format julat: ['mula','akhir','nama'] — kedua-dua hujung TERMASUK.
      Untuk satu hari sahaja, letak tarikh yang sama pada mula & akhir.
   4. Simpan, commit, push. Pilihan tahun baharu terus muncul dalam
      menu "Hari & Cuti" untuk SEMUA sekolah — tiada perubahan lain perlu.

   Nota: cuti kalendar Islam (Awal Muharram, Maulidur Rasul, Aidiladha)
   dan cuti negeri berbeza setiap tahun/negeri — biarkan admin sekolah
   menambahnya secara manual.
   ========================================================= */
window.KPM_KALENDAR = {
  // KPM, Kalendar Akademik Tahun 2027, Lampiran A–C
  // https://www.moe.gov.my/storage/files/shares/Takwim/Takwim%20Persekolahan/Kalendar%20Akademik%20Tahun%202027.pdf
  2027:{
    A:[
      ['2027-01-01','2027-01-03','Cuti sebelum sesi 2027'],
      ['2027-02-06','2027-02-11','Tahun Baharu Cina'],
      ['2027-03-05','2027-03-13','Cuti Penggal 1'],
      ['2027-03-14','2027-03-14','Cuti Tambahan Hari Raya Puasa'],
      ['2027-05-16','2027-05-19','Hari Raya Korban'],
      ['2027-05-20','2027-05-20','Hari Wesak'],
      ['2027-05-21','2027-06-05','Cuti Pertengahan Tahun'],
      ['2027-08-27','2027-09-04','Cuti Penggal 2'],
      ['2027-10-27','2027-10-28','Deepavali'],
      ['2027-12-03','2027-12-31','Cuti Akhir Persekolahan']
    ],
    B:[
      ['2027-01-01','2027-01-03','Cuti sebelum sesi 2027'],
      ['2027-02-05','2027-02-12','Tahun Baharu Cina'],
      ['2027-03-06','2027-03-14','Cuti Penggal 1'],
      ['2027-05-17','2027-05-19','Hari Raya Korban'],
      ['2027-05-20','2027-05-21','Hari Wesak'],
      ['2027-05-22','2027-06-06','Cuti Pertengahan Tahun'],
      ['2027-08-28','2027-09-05','Cuti Penggal 2'],
      ['2027-10-27','2027-10-29','Deepavali'],
      ['2027-12-04','2027-12-31','Cuti Akhir Persekolahan']
    ],
    umum:[
      ['2027-05-01','Hari Pekerja'],
      ['2027-08-31','Hari Kebangsaan'],
      ['2027-09-16','Hari Malaysia'],
      ['2027-12-25','Hari Krismas']
    ]
  },
  2026:{
    A:[ /* Kedah, Kelantan, Terengganu */
      ['2026-01-01','2026-01-10','Cuti Akhir Persekolahan 2025'],
      ['2026-02-15','2026-02-19','Cuti Tahun Baru Cina'],
      ['2026-03-19','2026-03-19','Cuti Tambahan Hari Raya Aidilfitri'],
      ['2026-03-20','2026-03-28','Cuti Penggal 1'],
      ['2026-05-22','2026-06-06','Cuti Pertengahan Tahun'],
      ['2026-08-28','2026-09-05','Cuti Penggal 2'],
      ['2026-11-08','2026-11-09','Cuti Deepavali'],
      ['2026-12-04','2026-12-31','Cuti Akhir Persekolahan']
    ],
    B:[ /* Johor, Melaka, N9, Pahang, Perak, Perlis, P.Pinang,
           Sabah, Sarawak, Selangor, WP KL/Labuan/Putrajaya */
      ['2026-01-01','2026-01-11','Cuti Akhir Persekolahan 2025'],
      ['2026-02-16','2026-02-20','Cuti Tahun Baru Cina'],
      ['2026-03-19','2026-03-20','Cuti Tambahan Hari Raya Aidilfitri'],
      ['2026-03-21','2026-03-29','Cuti Penggal 1'],
      ['2026-05-23','2026-06-07','Cuti Pertengahan Tahun'],
      ['2026-08-29','2026-09-06','Cuti Penggal 2'],
      ['2026-11-08','2026-11-08','Cuti Deepavali'],
      ['2026-11-10','2026-11-10','Cuti Tambahan Deepavali'],  /* Sarawak: 09-11 */
      ['2026-12-05','2026-12-31','Cuti Akhir Persekolahan']
    ],
    /* Kelepasan am persekutuan bertarikh tetap */
    umum:[
      ['2026-05-01','Hari Pekerja'],
      ['2026-08-31','Hari Kebangsaan'],
      ['2026-09-16','Hari Malaysia'],
      ['2026-12-25','Hari Krismas']
    ]
  }
};
