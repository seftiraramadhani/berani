"""
BERANI - pembuat audio narasi dengan Gemini TTS (Anggota B)

Membaca data/data.json lalu membuat file MP3 untuk setiap kartu.

Cara pakai (di folder berani, di Git Bash):
    pip install lameenc
    python buat_audio_gemini.py tes komodo raflesia     # uji 2 kartu -> audio_tes/
    python buat_audio_gemini.py                         # buat semua 30 -> audio_baru/

Kunci API (jangan dimasukkan ke GitHub!) dibaca dari variabel GEMINI_API_KEY.
Kalau belum diatur, skrip akan meminta kamu menempelkannya.
Hasil di audio_baru/ baru disalin ke audio/ setelah kamu dengarkan dan cocok.
"""
import base64, getpass, json, os, re, struct, sys, time, urllib.error, urllib.request
from pathlib import Path

import lameenc

MODEL = os.environ.get("BERANI_MODEL", "gemini-3.8-flash-tts")   # ganti: export BERANI_MODEL=gemini-3.8-flash-lite-tts
SUARA = "Fola"
GAYA = ("Ceria dan hangat seperti kakak pemandu untuk anak-anak, bersemangat, "
        "menekankan kata penting, dan menaikkan nada saat mengajak.")
URL = "https://generativelanguage.googleapis.com/v1beta/models/" + MODEL + ":generateContent"
MAKS_PER_JALAN = int(os.environ.get("BERANI_MAKS", "10"))   # jatah gratis: 10 audio per hari
JEDA_ANTAR_KARTU = 25    # detik (batas gratis: 3 permintaan per menit)
PERCOBAAN = 3

ROOT = Path(__file__).parent
DATA = ROOT / "data" / "data.json"


def panggil_api(kunci, badan):
    req = urllib.request.Request(
        URL, data=json.dumps(badan).encode("utf-8"),
        headers={"Content-Type": "application/json", "x-goog-api-key": kunci}, method="POST")
    with urllib.request.urlopen(req, timeout=120) as r:
        return json.loads(r.read().decode("utf-8"))


def badan_utama(teks):
    # Gaya bicara dikirim terpisah dari teks (speech_metadata), sesuai dokumentasi Gemini 3.8 TTS.
    return {
        "contents": [{"role": "user", "parts": [{"text": teks, "speech_metadata": {"style": GAYA}}]}],
        "generationConfig": {
            "responseModalities": ["AUDIO"],
            "speechConfig": {"voiceConfig": {"prebuiltVoiceConfig": {"voiceName": SUARA}}},
        },
    }


def badan_cadangan(teks):
    # Dipakai hanya jika server menolak speech_metadata: gaya ditulis sebagai catatan sebelum naskah.
    isi = "## Director's Notes\nStyle: " + GAYA + "\n\n## Transcript:\n" + teks
    b = badan_utama(isi)
    b["contents"][0]["parts"][0].pop("speech_metadata")
    return b


def ambil_audio(hasil):
    for part in hasil["candidates"][0]["content"]["parts"]:
        inl = part.get("inlineData") or part.get("inline_data")
        if inl and inl.get("data"):
            return base64.b64decode(inl["data"]), (inl.get("mimeType") or inl.get("mime_type") or "")
    raise ValueError("Respons tidak berisi audio: " + json.dumps(hasil)[:300])


def ke_pcm(data, mime):
    """Mengembalikan (pcm16, laju_sampel, jumlah_kanal) dari WAV atau PCM mentah."""
    if data[:4] == b"RIFF":
        rate, ch, bits, pos = 24000, 1, 16, 12
        while pos + 8 <= len(data):
            tag, size = data[pos:pos + 4], struct.unpack("<I", data[pos + 4:pos + 8])[0]
            if tag == b"fmt ":
                _, ch, rate, _, _, bits = struct.unpack("<HHIIHH", data[pos + 8:pos + 24])
            elif tag == b"data":
                pcm = data[pos + 8:]            # sisa file (abaikan ukuran di header)
                if bits != 16:
                    raise ValueError("Hanya WAV 16-bit yang didukung, ini %d-bit" % bits)
                return pcm, rate, ch
            pos += 8 + size + (size % 2)
        raise ValueError("Bagian data WAV tidak ditemukan")
    m = re.search(r"rate=(\d+)", mime or "")
    return data, int(m.group(1)) if m else 24000, 1


def ke_mp3(data, mime):
    pcm, rate, ch = ke_pcm(data, mime)
    if len(pcm) % 2:
        pcm = pcm[:-1]
    enc = lameenc.Encoder()
    enc.set_bit_rate(64)
    enc.set_in_sample_rate(rate)
    enc.set_channels(ch)
    enc.set_quality(2)
    return bytes(enc.encode(pcm)) + bytes(enc.flush())


def buat_satu(kunci, item, tujuan):
    pakai_cadangan = False
    kena_kuota = False
    for n in range(1, PERCOBAAN + 1):
        try:
            badan = badan_cadangan(item["narasi"]) if pakai_cadangan else badan_utama(item["narasi"])
            data, mime = ambil_audio(panggil_api(kunci, badan))
            mp3 = ke_mp3(data, mime)
            tujuan.write_bytes(mp3)
            print("selesai ", item["id"], "(%d KB)" % (len(mp3) // 1024) + (" [gaya via catatan]" if pakai_cadangan else ""))
            return True
        except urllib.error.HTTPError as e:
            pesan = e.read().decode("utf-8", "replace")[:400]
            if e.code == 400 and "speech" in pesan.lower() and not pakai_cadangan:
                print("catatan: server menolak speech_metadata, memakai cara cadangan.")
                pakai_cadangan = True
                continue
            if e.code in (429, 500, 503):
                kena_kuota = (e.code == 429)
                tunggu = 20 * n
                print("menunggu %ds (kode %d) ..." % (tunggu, e.code), pesan[:150] if e.code == 429 else "")
                time.sleep(tunggu)
                continue
            print("GAGAL   ", item["id"], "kode", e.code, pesan)
            return False
        except Exception as e:
            print("gagal   ", item["id"], "percobaan", n, "->", e)
            time.sleep(3)
    return "kuota" if kena_kuota else False


def main():
    argumen = sys.argv[1:]
    mode_tes = bool(argumen) and argumen[0] == "tes"
    ids = argumen[1:] if mode_tes else argumen
    folder = ROOT / ("audio_tes" if mode_tes else "audio_baru")
    folder.mkdir(exist_ok=True)

    kunci = os.environ.get("GEMINI_API_KEY") or getpass.getpass("Tempel API key (tidak akan terlihat), lalu Enter: ").strip()
    daftar = json.loads(DATA.read_text(encoding="utf-8"))
    if ids:
        daftar = [d for d in daftar if d["id"] in ids]
        if not daftar:
            sys.exit("id tidak ditemukan di data.json")

    gagal = []
    dibuat = 0
    for item in daftar:
        tujuan = folder / (item["id"] + ".mp3")
        if tujuan.exists() and tujuan.stat().st_size > 1000:
            print("lewati  ", item["id"])
            continue
        hasil = buat_satu(kunci, item, tujuan)
        if hasil == "kuota":
            gagal.append(item["id"])
            print()
            print("Kuota tampaknya habis. Berhenti dulu supaya tidak sia-sia.")
            print("Kartu yang sudah jadi aman. Jalankan lagi nanti (atau ganti model) untuk melanjutkan.")
            break
        if not hasil:
            gagal.append(item["id"])
        else:
            dibuat += 1
            if dibuat >= MAKS_PER_JALAN:
                print()
                print("Sudah %d audio dalam satu jalan. Berhenti supaya jatah harian tidak habis." % dibuat)
                print("Lanjutkan besok dengan perintah yang sama.")
                break
        time.sleep(JEDA_ANTAR_KARTU)
    print()
    print("Selesai. Hasil ada di folder:", folder.name if not gagal else "Belum berhasil: " + ", ".join(gagal) + " (jalankan lagi).")


if __name__ == "__main__":
    main()
