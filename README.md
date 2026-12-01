# Kebun Warna Pak Beni — Game Berkebun

[![Kebun Warna Pak Beni](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![Rank](https://make.fun/badge/best-gardening-game-20261201-2200/haidildariell/gardening-game-v1/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![Reward](https://make.fun/badge/best-gardening-game-20261201-2200/haidildariell/gardening-game-v1/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

https://make.fun/bounty/best-gardening-game-20261201-2200

Game berkebun 2D original yang jalan offline di browser desktop. Bantu Pak Beni
merawat kebunnya lewat 4 musim: tanam benih, siram tiap hari, panen saat matang,
capai target koin tiap musim, dan penuhi pesanan tetangga Bu Sari untuk bonus.

## Cara main

- Klik bedeng untuk memakai alat aktif: Benih (tanam), Siram, Panen, Cangkul.
- Keyboard: 1-4 ganti alat, N akhiri hari, M suara, R mulai lagi.
- 6 tanaman dengan jadwal tumbuh dan harga beda: Tomat Ceria, Wortel Jingga,
  Stroberi Manis, Labu Kuning, Bunga Matahari, Kubis Hijau.
- Tanaman yang sedang musim favoritnya dijual 2x lipat — pilih yang ditanam
  sesuai musim!
- Tanah yang disiram membuat tanaman tumbuh semalaman; tanah kering = tanaman
  berhenti tumbuh.
- Tiap musim 7 hari dengan target koin sendiri. Setahun = 28 hari.

## Jalanin lokal

```sh
node serve.ts
# buka http://localhost:8080
```

Screenshot demo (state deterministik): `?scene=plant|grow|harvest|autumn`.

## Struktur

- `game/index.html` + `game/styles.css` — halaman dan tampilan
- `game/src/crops.js` — definisi tanaman
- `game/src/seasons.js` — kalender 4 musim
- `game/src/audio.js` — suara sintesis WebAudio
- `game/src/render.js` — semua gambar digambar prosedural di canvas
- `game/src/game.js` — logika kebun (tanam/siram/panen/hari/pesanan)
- `game/src/main.js` — wiring HUD + input + loop
- `main.ts` — menyerahkan game + screenshot + dossier.json ke /output

Semua art digambar sendiri via canvas/CSS dan semua suara disintesis WebAudio.
Tanpa file eksternal, tanpa network request. Lisensi MIT.
