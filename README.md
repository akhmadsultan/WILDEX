# AI Wildlife Explorer 🌿🤖

**AI Wildlife Explorer** adalah platform eksplorasi satwa liar dan objek berbasis computer vision real-time yang memadukan model kecerdasan buatan terdepan **Ultralytics YOLO11n**, akses kamera peramban (webcam), ensiklopedia keanekaragaman hayati ilmiah, serta gamifikasi ekspedisi quest interaktif.

Platform ini tidak hanya mengenali fauna (hewan), tetapi juga mampu mendeteksi 80 kelas objek COCO di lingkungan sekitar, membedakan kategori satwa vs objek umum, serta memberikan kartu edukasi ilmiah terverifikasi.

---

## 📌 Fitur Unggulan

- **Mode Eksplorasi Kamera Real-Time (Mode A):**
  - Mengakses kamera browser secara aman menggunakan `navigator.mediaDevices.getUserMedia()`.
  - Frame loop adaptif dengan kontrol laju pengiriman (*single in-flight request*) untuk mencegah penumpukan antrean memori.
  - Overlay kanvas High-DPI dengan skala koordinat otomatis (*aspect-ratio aware*) dan mode cermin (*mirror*).
  - Pembeda visual warna hijau zamrud (*emerald*) untuk satwa dan biru langit (*cyan*) untuk objek buatan.
- **Mode Ekspedisi Misi & Quest (Mode B):**
  - Mesin *state machine* quest: `Available` &rarr; `Active` &rarr; `Target Detected` &rarr; `Completed`.
  - Target tunggal maupun multi-target (misal: "Temukan Laptop dan Ponsel").
  - Pencegahan klaim ganda (*idempotent reward completion*) berbasis token kriptografis unik.
- **Ensiklopedia Satwa & Objek Terverifikasi:**
  - Database komprehensif untuk 10 kelas satwa COCO (Burung, Kucing, Anjing, Kuda, Domba, Sapi, Gajah, Beruang, Zebra, Jerapah) serta 70 objek sehari-hari dalam Bahasa Indonesia.
  - Informasi ilmiah faktual: nama latin, status konservasi IUCN Red List, habitat, diet, dan 3+ fakta ilmiah per spesies.
- **Dashboard Analitik & Riwayat Sesi:**
  - Statistik real-time: total poin ekspedisi, durasi sesi, frame diproses, latensi inferensi AI (*ms*), dan jumlah deteksi.
  - Ekspor riwayat penemuan dalam format JSON.
- **Sistem Prestasi (*Achievements*):**
  - Lencana pencapaian otomatis berdasarkan milestone penemuan satwa dan misi yang diselesaikan.
- **Audio Sintetis Tanpa Dependensi (*Web Audio API*):**
  - Efek suara sintesis prosedural nada frekuensi untuk penemuan spesies baru dan *fanfare* keberhasilan misi tanpa perlu file audio eksternal.

---

## 🏗️ Arsitektur Sistem

Platform ini dirancang dengan memisahkan inferensi model AI, perutean API FastAPI, dan antarmuka web interaktif vanilla HTML/CSS/JavaScript:

```mermaid
flowchart TD
    subgraph Browser Client [Klien Peramban Web]
        VideoFeed[Webcam / Kamera HP] -->|Canvas Capture| FrameJPEG[Frame JPEG]
        FrameJPEG -->|HTTP POST /api/detect| APIDetect[Endpoint Deteksi]
        APIDetect -->|JSON Detections| CanvasOverlay[Kanvas Overlay Bounding Box]
        CanvasOverlay --> LiveFeedPanel[Panel Daftar Objek & Fakta]
        LiveFeedPanel --> QuestHUD[HUD Validasi Target Quest]
        QuestHUD --> LocalStorage[(LocalStorage v1)]
    end

    subgraph FastAPI Backend [Peladen FastAPI]
        APIDetect --> DetectionService[Detection Service]
        DetectionService --> ModelManager[Model Manager Singleton]
        ModelManager --> YOLO[Ultralytics YOLO11n Model]
        YOLO -->|CPU / CUDA Inference| BBoxClip[Bounding Box & Confidence Filter]
        BBoxClip --> ContentRepo[Content Repository]
        ContentRepo --> AnimalsData[(animals.json)]
        ContentRepo --> ObjectsData[(objects.json)]
    end
```

---

## 📂 Struktur Direktori Proyek

```text
AI-Wildlife-Explorer/
├── .venv/                      # Python Virtual Environment
├── test_yolo.py                # Skrip pengujian webcam YOLO dasar (dipertahankan)
├── yolo11n.pt                  # Bobot model pretrained Ultralytics YOLO11n (5.6 MB)
├── main.py                     # Titik masuk utama server FastAPI & static mount
├── requirements.txt            # Daftar dependensi Python
├── pytest.ini                  # Konfigurasi pengujian Pytest
├── .env.example                # Template variabel lingkungan
├── .gitignore                  # Berkas pengecualian Git
├── README.md                   # Dokumentasi teknis lengkap
├── app/
│   ├── __init__.py
│   ├── config.py               # Pengaturan konfigurasi aplikasi
│   ├── lifespan.py             # Siklus hidup startup & shutdown model
│   ├── model_manager.py        # Singleton pengelola model YOLO11n & device detection
│   ├── schemas.py              # Skema Pydantic untuk request & response
│   ├── exceptions.py           # Penanganan galat kustom aplikasi
│   ├── middleware.py           # Middleware CORS & X-Process-Time
│   ├── services/
│   │   ├── detection_service.py # Validasi OpenCV, inferensi async, pemotongan koordinat
│   │   ├── education_service.py # Pengambilan kartu edukasi satwa & objek
│   │   ├── quest_service.py     # Mesin evaluasi target quest & idempotensi
│   │   ├── session_service.py   # Manajemen sesi eksplorasi
│   │   └── analytics_service.py # Agregasi metrik analitik
│   ├── repositories/
│   │   └── content_repository.py# Pemuat data ensiklopedia, objek, quest, prestasi
│   ├── api/
│   │   ├── health.py           # Endpoint GET /api/health & /api/system/info
│   │   ├── detection.py        # Endpoint POST /api/detect
│   │   ├── classes.py          # Endpoint GET /api/classes
│   │   ├── education.py        # Endpoint GET /api/animals, /api/education/{name}
│   │   ├── quests.py           # Endpoint GET & POST /api/quests
│   │   ├── sessions.py         # Endpoint POST /api/sessions
│   │   └── analytics.py        # Endpoint GET /api/analytics/summary
│   └── data/
│       ├── animals.json        # Data 10 satwa COCO (Bahasa Indonesia, habitat, IUCN)
│       ├── objects.json        # Data 70 objek umum COCO
│       ├── quests.json         # Konfigurasi 12 misi ekspedisi berbobot
│       └── achievements.json   # Konfigurasi 8 lencana prestasi
├── frontend/
│   ├── index.html              # Antarmuka SPA lengkap
│   ├── css/
│   │   ├── tokens.css          # Variabel warna tema alam & tipografi
│   │   ├── base.css            # Reset, scrollbar kustom, tipografi
│   │   ├── layout.css          # Tata letak sidebar, header, dan navigasi
│   │   ├── components.css      # Tombol, kartu, viewport kamera, HUD, modal
│   │   └── responsive.css      # Tata letak responsif desktop, tablet, seluler
│   └── js/
│       ├── app.js              # Orkestrator aplikasi utama & router tab
│       ├── api.js              # Klien HTTP fetch ke backend FastAPI
│       ├── camera.js           # Pengelola stream webcam & pergantian kamera
│       ├── detection-overlay.js# Renderer kanvas bounding box resolusi tinggi
│       ├── explore.js          # Pengendali loop deteksi kamera real-time
│       ├── quest.js            # Pengendali misi quest & HUD validasi
│       ├── encyclopedia.js     # Pencarian & katalog ensiklopedia
│       ├── history.js          # Tabel riwayat sesi & ekspor JSON
│       ├── storage.js          # Pengelola persistensi lokal (LocalStorage v1)
│       └── ui.js               # Notifikasi toast, modal, dan Web Audio SFX
└── tests/
    ├── conftest.py             # Fixture TestClient FastAPI
    ├── test_health.py          # Uji endpoint health & system info
    ├── test_detection.py       # Uji inferensi sintetik & penanganan gambar rusak
    ├── test_education.py       # Uji ensiklopedia satwa & objek
    ├── test_quests.py          # Uji pencocokan target & idempotensi reward
    └── test_schemas.py         # Uji validasi skema Pydantic
```

---

## 🚀 Panduan Instalasi & Menjalankan Aplikasi

### 1. Prasyarat Lingkungan
- **Sistem Operasi:** Windows 10/11
- **Python:** 3.10+ (Sudah terpasang di `.venv`)
- **Model Weights:** Berkas `yolo11n.pt` telah tersedia langsung di root proyek.

### 2. Mengaktifkan Virtual Environment
Buka PowerShell di direktori `D:\projek\AI-Wildlife-Explorer`:

```powershell
& .venv\Scripts\Activate.ps1
```

### 3. Menjalankan Backend & Frontend Server
Jalankan perintah Uvicorn berikut untuk memulai peladen lokal:

```powershell
& .venv\Scripts\python.exe -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

Setelah server aktif, buka peramban di komputer kamu:
👉 **URL Aplikasi:** [http://localhost:8000](http://localhost:8000) atau [http://127.0.0.1:8000](http://127.0.0.1:8000)  
👉 **Dokumentasi Interaktif OpenAPI (Swagger):** [http://localhost:8000/docs](http://localhost:8000/docs)

---

## 📱 Panduan Menggunakan Kamera HP (Mobile Device)

Untuk menggunakan kamera ponsel cerdas sebagai perangkat pemindaian:

1. **Jaringan Wi-Fi yang Sama:**  
   Pastikan laptop dan HP terhubung ke jaringan Wi-Fi lokal yang sama.
2. **Cek Alamat IP Komputer:**  
   Buka terminal PowerShell dan ketik:
   ```powershell
   ipconfig
   ```
   Catat **IPv4 Address** laptop kamu (misalnya: `192.168.1.15`).
3. **Persyaratan Secure Context (PENTING):**  
   Standar keamanan peramban modern (Chrome, Safari, Firefox) **hanya mengizinkan akses kamera (`getUserMedia`) pada origin yang aman**:
   - `http://localhost` atau `http://127.0.0.1` (Dianggap aman oleh browser desktop).
   - `https://...` (Wajib untuk IP jaringan lokal pada HP).
   
   *Opsi Praktis untuk Ponsel:*
   - **Opsi A (Chrome Flag):** Di Google Chrome HP, buka `chrome://flags/#unsafely-treat-insecure-origin-as-secure`, masukkan `http://192.168.1.15:8000`, aktifkan (*Enabled*), lalu restart Chrome HP.
   - **Opsi B (Port Forwarding USB):** Sambungkan HP via kabel USB dengan USB Debugging aktif, buka `chrome://inspect` di laptop, forward port `8000` ke `localhost:8000`. Di HP cukup buka `http://localhost:8000`!
   - **Opsi C (Kamera Eksternal / HP sebagai Webcam Laptop):** Gunakan aplikasi seperti *DroidCam*, *Iriun Webcam*, atau fitur *Windows Phone Link / Continuity Camera*. Kamera HP akan terbaca sebagai webcam lokal di laptop secara instan dan aman.

---

## 🧪 Menjalankan Pengujian Otomatis (*Automated Tests*)

Suite pengujian unit dan integrasi dibangun menggunakan `pytest` dan `fastapi.testclient`:

```powershell
& .venv\Scripts\python.exe -m pytest tests -v
```

### Hasil Pengujian Terverifikasi:
```text
============================= test session starts =============================
tests/test_detection.py::test_detect_valid_image PASSED                  [  4%]
tests/test_detection.py::test_detect_empty_file PASSED                   [  9%]
tests/test_detection.py::test_detect_invalid_image_data PASSED           [ 14%]
tests/test_education.py::test_get_animals_encyclopedia PASSED            [ 19%]
tests/test_education.py::test_get_objects_list PASSED                    [ 23%]
tests/test_education.py::test_get_animal_education_card PASSED           [ 28%]
tests/test_education.py::test_get_object_education_card PASSED           [ 33%]
tests/test_education.py::test_get_fallback_education_card PASSED         [ 38%]
tests/test_education.py::test_get_all_classes PASSED                     [ 42%]
tests/test_health.py::test_health_endpoint PASSED                        [ 47%]
tests/test_health.py::test_system_info_endpoint PASSED                   [ 52%]
tests/test_quests.py::test_get_quests PASSED                             [ 57%]
tests/test_quests.py::test_quest_check_single_target_success PASSED      [ 61%]
tests/test_quests.py::test_quest_check_mismatch_failure PASSED           [ 66%]
tests/test_quests.py::test_quest_check_multi_target PASSED               [ 71%]
tests/test_quests.py::test_quest_completion_idempotency PASSED           [ 76%]
tests/test_quests.py::test_quest_not_found PASSED                        [ 80%]
tests/test_schemas.py::test_bounding_box_schema PASSED                   [ 85%]
tests/test_schemas.py::test_detection_item_schema PASSED                 [ 90%]
tests/test_schemas.py::test_detection_response_schema PASSED             [ 95%]
tests/test_schemas.py::test_quest_schemas PASSED                         [100%]
======================== 21 passed in 2.84s ========================
```

---

## 🎮 Pintasan Keyboard (*Hotkeys*)

- <kbd>C</kbd> — Menyalakan atau mematikan stream kamera secara cepat.
- <kbd>M</kbd> — Membuka menu navigasi di tampilan layar kecil.

---

## ⚠️ Batasan Model & Kejujuran Ilmiah

1. **Taksonomi Model Pretrained COCO:**
   Model `yolo11n.pt` dilatih pada dataset Microsoft COCO yang mencakup 80 kelas objek umum dan 10 kelas satwa (Burung, Kucing, Anjing, Kuda, Domba, Sapi, Gajah, Beruang, Zebra, Jerapah).
2. **Kejujuran Identifikasi Spesies:**
   Deteksi `bird` (burung) menunjukkan keberadaan kelas burung secara umum, dan tidak boleh diklaim secara otomatis sebagai spesies spesifik (misal: "Elang Jawa") kecuali didukung oleh model klasifikasi taksonomi sekunder yang tervalidasi.
3. **Penyimpanan Lokal:**
   Seluruh poin ekspedisi, riwayat sesi, dan preferensi disimpan pada `localStorage` peramban kamu. Bersihkan cache hanya jika ingin mereset seluruh data kembali ke awal.

---

## 📄 Lisensi
Proyek ini dikembangkan di bawah lisensi MIT untuk tujuan pendidikan, penelitian computer vision, dan konservasi alam.
