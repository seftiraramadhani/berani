// BERANI - script.js (Anggota B)
// Dipakai oleh fauna.html, flora.html, dan nanti narasi.html.

const DATA_URL = "data/data.json";

async function muatData() {
  const res = await fetch(DATA_URL);
  if (!res.ok) throw new Error("data.json tidak bisa dibuka (" + res.status + ")");
  return res.json();
}

// ---------- Halaman 3 & 4: grid kartu ----------
async function tampilkanGrid() {
  const grid = document.getElementById("grid");
  const kategori = document.body.dataset.kategori; // "fauna" atau "flora"
  try {
    const semua = await muatData();
    const daftar = semua.filter(d => d.kategori === kategori);
    grid.innerHTML = "";
    daftar.forEach(d => {
      const a = document.createElement("a");
      a.className = "kartu";
      a.href = "narasi.html?jenis=" + d.kategori + "&id=" + d.id;
      a.innerHTML =
        '<img src="' + d.foto + '" alt="' + d.nama + '" loading="lazy">' +
        '<span class="kartu-nama">' + d.nama + "</span>";
      grid.appendChild(a);
    });
  } catch (err) {
    grid.innerHTML =
      "Kartu gagal dimuat. Buka lewat http://localhost/berani/ (bukan klik dua kali file HTML).";
    console.error(err);
  }
}

if (document.body.dataset.page === "grid") tampilkanGrid();