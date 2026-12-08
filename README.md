# INEQUA — Tahap 1–3

Website kalkulator pertidaksamaan linear dan nilai mutlak.

## Teknologi
- Python + Flask (backend dan API)
- HTML/CSS/JavaScript (frontend responsif)
- Canvas API (visualisasi grafik dan garis bilangan pada tahap awal)

Catatan: CustomTkinter adalah toolkit GUI desktop, sehingga tidak digunakan untuk platform web.

## Menjalankan
1. Ekstrak folder proyek.
2. Buka folder `INEQUA` di VS Code.
3. Buat virtual environment (opsional tetapi disarankan):
   `python -m venv .venv`
4. Aktifkan:
   Windows: `.venv\Scripts\activate`
5. Instal:
   `pip install -r requirements.txt`
6. Jalankan:
   `python app.py`
7. Buka `http://127.0.0.1:5000`.

## Pengujian
`python -m unittest discover -s tests -v`

## Fitur web
- Pilihan pertidaksamaan linear / nilai mutlak.
- Input a, b, operator, c.
- Contoh soal otomatis.
- Hasil HP dan langkah dari API Python.
- Tab grafik dan garis bilangan.
- Riwayat perhitungan sementara (selama halaman terbuka).
- Layout desktop, tablet, dan smartphone.

## Catatan visualisasi
Grafik menggambar `y=ax+b` untuk pertidaksamaan linear atau `y=|ax+b|` untuk nilai mutlak, bersama garis `y=c`. Garis bilangan menggambar interval hasil. Skala garis bilangan saat ini menampilkan rentang -8 sampai 8; interval di luar rentang tetap tercantum pada HP tetapi tidak seluruhnya terlihat di visualisasi.


## Deploy ke Render (disarankan untuk project Flask ini)
1. Upload/push seluruh isi folder project ke repository GitHub.
2. Di Render, buat **New + > Web Service** lalu hubungkan repository tersebut.
3. Pilih runtime **Python**.
4. Isi **Build Command**: `pip install -r requirements.txt`
5. Isi **Start Command**: `gunicorn app:app`
6. Deploy. Render akan menyediakan alamat website publik.

Project ini adalah aplikasi Flask, bukan aplikasi Streamlit. Jangan menjalankannya
sebagai aplikasi Streamlit Cloud tanpa mengubah arsitektur/front-end menjadi Streamlit.
File `Procfile` juga disediakan untuk platform yang membacanya.
