# WILDEX 🌿🦉

**WILDEX** (*AI Wildlife Discovery & Quest Explorer*) adalah aplikasi web *mobile-first* berbasis *computer vision real-time* untuk pengenalan satwa liar dan edukasi sistem pernapasan secara interaktif. Aplikasi ini menggabungkan **Ultralytics YOLO11n** (80 kelas COCO + model *custom* 9 kelas `wildlife_quest_best.pt`), narasi suara Bahasa Indonesia, leaderboard *cloud* (**Supabase PostgreSQL**), dan integrasi portal **NesaMate (Pos 3)**.

- **Domain Publik (Cloudflare Tunnel):** `https://wildex.my.id`
- **Portal Terhubung:** NesaMate (`https://nesamate.vercel.app`) — Pos 3

---

## 📌 Fitur Utama

- **Mode Quest (Ekspedisi 8 Satwa — Timer 10 Menit):**
  - Target 8 satwa aktif: **Rusa** (`deer`), **Rusa Tutul** (`spotted_deer`), **Merak** (`peacock`), **Iguana** (`iguana`), **Angsa** (`goose`), **Bebek** (`duck`), **Merpati** (`pigeon`), dan **Ayam** (`chicken`).
  - Layar petunjuk siluet (*"Hewan Apakah Aku?"*) dengan 4 poin petunjuk dan tombol **Lewati** bebas spoiler.
  - Validasi kamera *real-time* memakai model custom `weights/wildlife_quest_best.pt` dengan ambang *confidence* per kelas (`quest_class_min_confidence`), filter area noise, dan penahanan stabil **2,5 detik** (minimal 3 frame cocok).
  - **Discovery Card:** Menampilkan ilustrasi anatomi pernapasan satwa, penjelasan ilmiah, dan pemutar **narasi suara MP3** (*auto-play* + kontrol putar/jeda).
- **Mode Explore (Deteksi Bebas 80 Kelas COCO):**
  - Deteksi objek & satwa umum menggunakan `yolo11n.pt` dengan *hierarchical duplicate suppression* (IoU `0.50`).
  - Kontrol kamera lengkap: *switch camera*, zoom `1x`/`2x`, *tap-to-focus*, dan *bounding box smoothing* (*IoU tracking + EMA persistence* 1400 ms anti-kedip).
- **Leaderboard Paginated (`X/8 • Waktu`):**
  - Menampilkan seluruh sesi Quest dengan minimal 1 satwa ditemukan (baik selesai penuh `8/8` maupun progres parsial), diurutkan berdasarkan jumlah satwa terbanyak lalu waktu tercepat, dengan paginasi 10 baris per halaman.
- **Integrasi Portal NesaMate (Pos 3):**
  - Verifikasi query `?t=<token>` secara aman di backend (`POST /api/nesamate/verify`) menggunakan `NESAMATE_POS_KEY` dari `.env`.
  - Otomatis mengisi & mengunci nama pemain (`display_name`) di form Quest agar tinggal klik **Lanjut**.
  - Mengirim event `started` saat masuk dan `completed` saat Mode Quest berakhir (selesai penuh atau waktu 10 menit habis), serta menampilkan tombol **`🌿 Kembali ke NesaMate`** (`https://nesamate.vercel.app/?screen=challenge`) di Leaderboard.
- **Antarmuka Botanical Forest & Parchment:**
  - Palet warna `#F5F1E6`, `#FFFFFF`, `#1F392C`, dan `#2B2B2B` dengan aksen kartu *sage-olive* (`#97B462` → `#E6DBA3`), logo transparan WILDEX, dan animasi transisi ringan 60fps.

---

## 🏗️ Arsitektur Sistem

```mermaid
flowchart LR
    User["Browser HP / Desktop"] -->|"HTTPS (wildex.my.id)"| CF["Cloudflare Tunnel (cloudflared)"]
    CF -->|"http://localhost:8000"| API["FastAPI + Uvicorn Backend"]
    API -->|"Static SPA"| FE["Frontend (HTML/CSS/ES6 JS)"]
    API -->|"Mode Explore"| Y11["YOLO11n (80 Kelas COCO)"]
    API -->|"Mode Quest"| WQ["wildlife_quest_best.pt (9 Kelas Custom)"]
    API -->|"TTS / On-Demand"| TTS["Static MP3 + Gemini 3.8 Flash TTS"]
    API -->|"Read / Write"| DB["Supabase PostgreSQL / SQLite Fallback"]
    API -->|"Server-to-Server"| NM["NesaMate API (/api/pos/verify & event)"]
```

---

## 📂 Struktur Direktori Proyek

```text
WILDEX/
├── .env.example                      # Template variabel lingkungan (.env tidak di-commit)
├── .gitignore                        # Pengecualian .env, .venv, datasets, runs, logs, .db
├── DATASET_CREDITS.md                # Atribusi sumber dataset Roboflow Universe & Openverse
├── main.py                           # Entry point FastAPI & static mount frontend
├── pytest.ini                        # Konfigurasi Pytest
├── requirements.txt                  # Dependensi Python
├── yolo11n.pt                        # Bobot pretrained Ultralytics YOLO11n (Mode Explore)
├── weights/
│   └── wildlife_quest_best.pt        # Bobot custom YOLO11n v11 (9 kelas Mode Quest)
├── app/
│   ├── config.py                     # Pengaturan aplikasi, threshold per-kelas, NesaMate, DB
│   ├── database.py                   # Dual-backend database (Supabase PostgreSQL / SQLite)
│   ├── lifespan.py                   # Startup & shutdown model + init database
│   ├── model_manager.py              # Pengelola singleton YOLO (CPU / CUDA)
│   ├── schemas.py                    # Skema Pydantic request & response
│   ├── middleware.py                 # CORS & X-Process-Time
│   ├── repositories/
│   │   └── content_repository.py     # Loader data quest_animals.json, animals.json, objects.json
│   ├── services/
│   │   ├── detection_service.py      # Decode OpenCV, CLAHE, inferensi async, filter target
│   │   ├── education_service.py      # Kartu edukasi satwa & objek
│   │   ├── nesamate_service.py       # Klien server-to-server NesaMate (/api/pos/*)
│   │   ├── quest_service.py          # Mesin evaluasi quest legacy
│   │   ├── session_service.py        # Manajemen sesi eksplorasi
│   │   └── analytics_service.py      # Agregasi metrik
│   ├── api/
│   │   ├── detection.py              # POST /api/detect
│   │   ├── quest_adventure.py        # Endpoint Mode Quest 8 satwa (/start, /validate, /complete)
│   │   ├── leaderboard.py            # GET /api/leaderboard/fastest & /xp (paginated)
│   │   ├── narration.py              # GET /api/narration/{animal_id} (MP3 + Gemini TTS)
│   │   ├── nesamate.py               # POST /api/nesamate/verify & /event
│   │   ├── players.py                # Profil pemain & jurnal penemuan
│   │   ├── education.py, quests.py, classes.py, sessions.py, analytics.py, health.py
│   └── data/                         # JSON metadata satwa, objek, siluet, & SVG anatomi
├── frontend/
│   ├── index.html                    # Antarmuka SPA mobile-first (frame 402×874)
│   ├── assets/
│   │   ├── audio/narration/*.mp3     # 8 file audio narasi satwa Quest
│   │   ├── images/logo-hunt-n-fun.png# Logo transparan WILDEX
│   │   └── icons/                    # Ikon SVG/PNG antarmuka
│   ├── css/
│   │   ├── tokens.css, base.css, layout.css, components.css, responsive.css
│   └── js/
│       ├── app.js, api.js, camera.js, detection-overlay.js
│       ├── explore.js, quest.js, leaderboard.js, narration.js
│       ├── nesamate.js, animal-art.js, mascot.js, storage.js, ui.js
├── scripts/
│   ├── start-wildlife.ps1            # Menjalankan server GPU CUDA + Cloudflare Tunnel (-Quick opsional)
│   ├── status-wildlife.ps1           # Cek status server, tunnel, & penggunaan VRAM GPU
│   ├── stop-wildlife.ps1             # Menghentikan backend & cloudflared
│   └── *.py                          # Skrip persiapan dataset, download, & training YOLO
└── tests/
    ├── conftest.py                   # Isolasi SQLite lokal saat testing otomatis
    ├── test_detection.py, test_education.py, test_health.py
    ├── test_narration.py, test_nesamate.py, test_quest_adventure.py
    └── test_quests.py, test_schemas.py
```

---

## ⚙️ Konfigurasi Lingkungan (`.env`)

Salin `.env.example` menjadi `.env`, lalu sesuaikan variabel berikut sesuai kebutuhan:

```env
APP_ENV=development
HOST=0.0.0.0
PORT=8000
DEVICE=auto
DATABASE_URL=                    # Kosongkan untuk SQLite lokal, atau isi URI Supabase PostgreSQL
GEMINI_API_KEY=                  # Opsional untuk generasi TTS on-demand
NESAMATE_BASE_URL=https://nesamate.vercel.app
NESAMATE_POS_KEY=                # Key rahasia Pos WILDEX (jangan simpan di frontend)
NESAMATE_POST_ID=3
```

---

## 🚀 Menjalankan Aplikasi

### 1. Mode GPU + Cloudflare Tunnel *(Direkomendasikan untuk Akses Kamera HP via HTTPS)*
```powershell
.\scripts\start-wildlife.ps1
```
- Menjalankan backend `.venv-gpu` pada `DEVICE=cuda` port `8000` dan Named Tunnel ke `https://wildex.my.id`.
- Gunakan `.\scripts\start-wildlife.ps1 -Quick` jika ingin memakai alamat sementara `trycloudflare.com`.
- Cek status: `.\scripts\status-wildlife.ps1` | Matikan: `.\scripts\stop-wildlife.ps1`.

### 2. Mode Lokal Manual
```powershell
.\.venv\Scripts\python.exe -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```
Buka [http://localhost:8000](http://localhost:8000) (atau dokumentasi OpenAPI di [http://localhost:8000/docs](http://localhost:8000/docs)).

---

## 🧪 Pengujian Otomatis

```powershell
.\.venv\Scripts\python.exe -m pytest tests -v
```

Seluruh **35 test case otomatis** (`test_detection.py`, `test_education.py`, `test_health.py`, `test_narration.py`, `test_nesamate.py`, `test_quest_adventure.py`, `test_quests.py`, `test_schemas.py`) berjalan terisolasi pada SQLite lokal tanpa mengganggu data produksi di Supabase.

---

## 👥 Tim & Kolaborator

Repositori GitHub: [akhmadsultan/WILDEX](https://github.com/akhmadsultan/WILDEX)

- [@akhmadsultan](https://github.com/akhmadsultan)
- [@iseng4h](https://github.com/iseng4h)
- [@aricamr](https://github.com/aricamr)
- [@allbymiwi](https://github.com/allbymiwi)
- [@Vai5149](https://github.com/Vai5149)

---

## 📄 Lisensi & Atribusi Dataset
Kode aplikasi dikembangkan di bawah lisensi MIT untuk tujuan edukasi. Atribusi dataset pelatihan tercantum pada [DATASET_CREDITS.md](DATASET_CREDITS.md).
