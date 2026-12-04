// BERANI - script.js (Anggota B)
// Dipakai oleh fauna.html, flora.html, dan narasi.html.

const DATA_URL = "data/data.json";
const ZONA = {
  barat: "Indonesia Bagian Barat",
  tengah: "Indonesia Bagian Tengah",
  timur: "Indonesia Bagian Timur",
  seluruh: "Seluruh Indonesia"
};

async function muatData() {
  const res = await fetch(DATA_URL);
  if (!res.ok) throw new Error("data.json tidak bisa dibuka (" + res.status + ")");
  return res.json();
}

function pesanGagal(el) {
  el.textContent = "Gagal dimuat. Buka lewat http://localhost/berani/ (bukan klik dua kali file HTML).";
}

// ---------- Halaman 3 & 4: grid kartu ----------
async function tampilkanGrid() {
  const grid = document.getElementById("grid");
  const kategori = document.body.dataset.kategori;
  try {
    const daftar = (await muatData()).filter(d => d.kategori === kategori);
    grid.innerHTML = "";
    daftar.forEach(d => {
      const a = document.createElement("a");
      a.className = "kartu";
      a.href = "narasi.html?jenis=" + d.kategori + "&id=" + d.id;
      const img = document.createElement("img");
      img.src = d.foto; img.alt = d.nama; img.loading = "lazy";
      const nama = document.createElement("span");
      nama.className = "kartu-nama"; nama.textContent = d.nama;
      a.append(img, nama);
      grid.appendChild(a);
    });
  } catch (err) { pesanGagal(grid); console.error(err); }
}

// ---------- Halaman 5 & 6: narasi ----------
async function tampilkanNarasi() {
  const isi = document.getElementById("isi");
  const q = new URLSearchParams(location.search);
  const jenis = q.get("jenis"), id = q.get("id");
  try {
    const daftar = (await muatData()).filter(d => d.kategori === jenis);
    const i = daftar.findIndex(d => d.id === id);
    if (i < 0) { isi.textContent = "Kartu tidak ditemukan. Kembali ke daftar kartu, ya."; return; }
    const d = daftar[i];

    document.body.dataset.kategori = jenis;
    document.title = d.nama + " | BERANI";
    document.getElementById("judul-halaman").textContent = "Narasi " + (jenis === "fauna" ? "Fauna" : "Flora");
    document.getElementById("btn-kembali").href = jenis + ".html";

    isi.innerHTML = "";
    isi.appendChild(document.getElementById("tpl").content.cloneNode(true));
    const $ = s => document.getElementById(s);

    $("foto").src = d.foto; $("foto").alt = d.nama;
    $("nama").textContent = d.nama;
    $("latin").textContent = d.latin;
    $("lokasi").textContent = ZONA[d.zona] + " (" + d.wilayah + ")";
    $("status").textContent = d.status;
    $("status").className = "pil level-" + d.levelStatus;
    $("habitat").textContent = d.habitat;
    $("ciri").textContent = d.ciriUnik;
    $("fakta").textContent = d.faktaMenarik;
    $("narasi-teks").textContent = d.narasi;

    // Navigasi
    $("hitung").textContent = (i + 1) + " / " + daftar.length;
    const url = k => "narasi.html?jenis=" + jenis + "&id=" + daftar[k].id;
    if (i > 0) $("btn-prev").href = url(i - 1); else $("btn-prev").classList.add("mati");
    if (i < daftar.length - 1) $("btn-next").href = url(i + 1);
    else { $("btn-next").href = "penutup.html"; $("btn-next").textContent = "Selesai"; }

    siapkanAudio(d.audio);
  } catch (err) { pesanGagal(isi); console.error(err); }
}

// ---------- Audio + avatar ----------
function siapkanAudio(sumber) {
  const audio = new Audio(sumber);
  const avatar = document.getElementById("avatar");
  const btnPutar = document.getElementById("btn-putar");
  const btnUlang = document.getElementById("btn-ulang");
  const info = document.getElementById("info-audio");

  const diam = () => { avatar.src = "img/avatar/diam.png"; avatar.classList.remove("bicara"); btnPutar.textContent = "Putar suara"; };
  const bicara = () => { avatar.src = "img/avatar/bicara.png"; avatar.classList.add("bicara"); btnPutar.textContent = "Jeda"; };

  audio.addEventListener("play", bicara);
  audio.addEventListener("pause", diam);
  audio.addEventListener("ended", diam);
  audio.addEventListener("error", () => {
    btnPutar.disabled = btnUlang.disabled = true;
    info.textContent = "Suara belum tersedia.";
  });

  btnPutar.addEventListener("click", () => { audio.paused ? audio.play() : audio.pause(); });
  btnUlang.addEventListener("click", () => { audio.currentTime = 0; audio.play(); });
}

const halaman = document.body.dataset.page;
if (halaman === "grid") tampilkanGrid();
if (halaman === "narasi") tampilkanNarasi();