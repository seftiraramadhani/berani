"""
BERANI - pembuat audio narasi (Anggota B)

Membaca data/data.json lalu membuat audio/<id>.mp3 untuk setiap kartu.
File yang sudah ada dilewati. Untuk membuat ulang satu audio, hapus file mp3-nya lalu jalankan lagi.

Cara pakai (di folder berani):
    pip install edge-tts
    python buat_audio.py
"""
import asyncio, json, sys
from pathlib import Path

import edge_tts

SUARA = "id-ID-ArdiNeural"   # suara laki-laki. Alternatif perempuan: "id-ID-GadisNeural"
KECEPATAN = "-5%"            # sedikit lebih pelan supaya mudah diikuti anak-anak
PERCOBAAN = 3

ROOT = Path(__file__).parent
DATA = ROOT / "data" / "data.json"
OUT = ROOT / "audio"


async def buat(item):
    target = OUT / (item["id"] + ".mp3")
    if target.exists() and target.stat().st_size > 1000:
        print("lewati  ", item["id"])
        return True
    for n in range(1, PERCOBAAN + 1):
        try:
            await edge_tts.Communicate(item["narasi"], SUARA, rate=KECEPATAN).save(str(target))
            print("selesai ", item["id"])
            return True
        except Exception as err:
            print("gagal   ", item["id"], "percobaan", n, "->", err)
            await asyncio.sleep(2)
    if target.exists():
        target.unlink()
    return False


async def main():
    OUT.mkdir(exist_ok=True)
    daftar = json.loads(DATA.read_text(encoding="utf-8"))
    gagal = []
    for item in daftar:
        if not await buat(item):
            gagal.append(item["id"])
    print()
    print("Selesai." if not gagal else "Belum berhasil: " + ", ".join(gagal) + " (jalankan lagi skripnya).")


if __name__ == "__main__":
    asyncio.run(main())
