"""
BERANI - pembuat belakang kartu + QR (Anggota B)

Membuat 30 gambar belakang kartu (7 x 10 cm, 300 dpi) dan satu PDF siap cetak.
Warna latar mengikuti warna depan kartu di PDF (merah, hijau, biru).

Cara pakai:
    pip install qrcode pillow
    python buat_qr.py
Data dibaca dari data/data.json. Ubah BASE_URL kalau alamat website berubah.
"""
import json
from pathlib import Path
import qrcode
from PIL import Image, ImageDraw, ImageFont

BASE_URL = "https://seftiraramadhani.github.io/berani/narasi.html"
ROOT = Path(__file__).parent
OUT = ROOT / "qr-kartu"
FONT_B = ["C:/Windows/Fonts/arialbd.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"]
FONT_R = ["C:/Windows/Fonts/arial.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"]

DPI = 300
W, H = round(7 / 2.54 * DPI), round(10 / 2.54 * DPI)   # 827 x 1181 px
# Warna belakang mengikuti warna depan kartu di PDF (10 merah, 10 hijau, 10 biru).
LATAR = {"merah": "#F01A1A", "hijau_tua": "#55CC12", "hijau_muda": "#B3D966", "biru": "#74B9E9"}
KELOMPOK = {
    "merah": ["raflesia", "anggrek-bulan", "bunga-bangkai", "ikan-belida", "bambu",
              "harimau-sumatera", "badak-jawa", "gajah-sumatera", "elang-jawa", "teratai"],
    "hijau_tua": ["meranti", "cendana", "lontar", "lili-hutan", "eboni"],
    "hijau_muda": ["maleo", "tarsius", "bekantan", "anoa", "komodo"],
    "biru": ["sagu", "kanguru-pohon", "walabi", "kasuari", "kakatua-raja",
             "cengkih", "matoa", "pala", "pandan-laut", "dugong"],
}
WARNA_KARTU = {id_: k for k, ids in KELOMPOK.items() for id_ in ids}
COKLAT, KREM = "#6B2D0D", "#FBF1D8"

def font(daftar, size):
    for p in daftar:
        if Path(p).exists():
            return ImageFont.truetype(p, size)
    raise SystemExit("Font tidak ditemukan. Isi FONT_B dan FONT_R dengan file font di laptopmu.")

def tengah(d, y, teks, f, fill):
    w = d.textlength(teks, font=f)
    d.text(((W - w) / 2, y), teks, font=f, fill=fill)

def kemas(d, teks, f, lebar):
    baris, cur = [], ""
    for kata in teks.split():
        coba = (cur + " " + kata).strip()
        if d.textlength(coba, font=f) <= lebar: cur = coba
        else: baris.append(cur); cur = kata
    return baris + [cur]

def buat(item):
    im = Image.new("RGB", (W, H), LATAR[WARNA_KARTU[item["id"]]])
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((28, 28, W - 28, H - 28), radius=36, outline="#FFFFFF", width=6)

    # judul (panel krem, seperti bagian depan kartu)
    d.rounded_rectangle((90, 62, W - 90, 232), radius=34, fill=KREM)
    tengah(d, 84, "BERANI", font(FONT_B, 84), COKLAT)
    tengah(d, 184, "Belajar Flora dan Fauna Indonesia", font(FONT_R, 25), COKLAT)

    # panel utama
    d.rounded_rectangle((60, 270, W - 60, H - 64), radius=40, fill=KREM)

    qr = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_M, box_size=10, border=0)
    qr.add_data(f"{BASE_URL}?jenis={item['kategori']}&id={item['id']}")
    qr.make(fit=True)
    q = qr.make_image(fill_color="#111111", back_color="white").convert("RGB")
    sisi, pad = 470, 34
    q = q.resize((sisi, sisi), Image.NEAREST)
    box = (W // 2 - sisi // 2 - pad, 310, W // 2 + sisi // 2 + pad, 310 + sisi + 2 * pad)
    d.rounded_rectangle(box, radius=28, fill="white")
    im.paste(q, (box[0] + pad, box[1] + pad))

    y = box[3] + 34
    tengah(d, y, "Pindai untuk mendengar cerita", font(FONT_R, 30), COKLAT)
    f = font(FONT_B, 54)
    y += 28
    for baris in kemas(d, item["nama"], f, W - 170):
        y += 30; tengah(d, y, baris, f, COKLAT); y += 52
    return im

def main():
    OUT.mkdir(exist_ok=True)
    data = json.loads((ROOT / "data" / "data.json").read_text(encoding="utf-8"))
    gambar = {}
    for item in data:
        gambar[item["id"]] = buat(item)
        gambar[item["id"]].save(OUT / f"qr-{item['id']}.png", dpi=(DPI, DPI))
        print("selesai", item["id"])

    # PDF A4: tata letak sama dengan PDF kartu depan (2 x 2 per halaman).
    # Kolom ditukar (cermin) supaya sejajar saat dicetak bolak-balik (flip sisi panjang).
    urutan = ["raflesia","anggrek-bulan","bunga-bangkai","ikan-belida","bambu","harimau-sumatera","badak-jawa","gajah-sumatera",
              "elang-jawa","teratai","meranti","cendana","lontar","lili-hutan","eboni","maleo",
              "sagu","tarsius","kanguru-pohon","walabi","kasuari","bekantan","anoa","kakatua-raja",
              "cengkih","matoa","komodo","pala","pandan-laut","dugong"]
    pt = 72 / 2.54
    a4w, a4h = round(21.0 / 2.54 * DPI), round(29.7 / 2.54 * DPI)
    kolom_x = [89.3 / 72 * DPI, 307.6 / 72 * DPI]
    baris_y = [42.5 / 72 * DPI, 345.8 / 72 * DPI]
    halaman = []
    for p in range(0, len(urutan), 4):
        kertas = Image.new("RGB", (a4w, a4h), "white")
        for k, id_ in enumerate(urutan[p:p + 4]):
            col, row = k % 2, k // 2
            col = 1 - col    # cermin
            kertas.paste(gambar[id_], (round(kolom_x[col]), round(baris_y[row])))
        halaman.append(kertas)
    halaman[0].save(OUT / "belakang-kartu-A4.pdf", save_all=True, append_images=halaman[1:], resolution=DPI)
    print("PDF selesai")

if __name__ == "__main__":
    main()
