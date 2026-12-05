// grid-hidup.js - kartu miring, muncul berurutan, dan avatar pojok untuk flora.html & fauna.html (Tim A).
// Tidak mengubah script.js milik Tim B: hanya "menumpang" pada #grid yang diisi script.js.
(() => {
  const grid = document.getElementById("grid");
  if (!grid) return;
  const kurang = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const urut = () => [...grid.children].forEach((k, i) => k.style.setProperty("--i", i));
  new MutationObserver(urut).observe(grid, { childList: true }); urut();

  grid.addEventListener("pointermove", e => {
    const k = e.target.closest(".kartu");
    if (!k || kurang || e.pointerType !== "mouse") return;
    const r = k.getBoundingClientRect();
    k.style.setProperty("--ry", ((e.clientX - r.left) / r.width - .5) * 16 + "deg");
    k.style.setProperty("--rx", -((e.clientY - r.top) / r.height - .5) * 16 + "deg");
  });
  grid.addEventListener("pointerout", e => {
    const k = e.target.closest(".kartu");
    if (k && !k.contains(e.relatedTarget)) { k.style.setProperty("--rx", "0deg"); k.style.setProperty("--ry", "0deg"); }
  });

  // avatar di pojok kiri bawah: menunjuk saat kursor di atas kartu
  const av = new Image(); av.className = "avatar-pojok"; av.alt = ""; av.src = "img/avatar/diam.png";
  av.onerror = () => av.remove(); document.body.appendChild(av);
  grid.addEventListener("pointerover", e => { if (e.target.closest(".kartu")) av.src = "img/avatar/menunjuk.png"; });
  grid.addEventListener("pointerout", e => { if (!e.relatedTarget || !e.relatedTarget.closest(".kartu")) av.src = "img/avatar/diam.png"; });
})();
