// suasana.js - suara alam, efek bunyi, dan klik halus (Tim A). Dipakai index.html, pilih.html, penutup.html.
(() => {
  const KEY = "berani-suara", POS = "berani-pos", VOL = 0.35;
  const simpan = (s, k, v) => { try { s.setItem(k, v); } catch (e) {} };
  const baca = (s, k) => { try { return s.getItem(k); } catch (e) { return null; } };
  let mati = baca(localStorage, KEY) === "mati";

  // ---------- suara alam (berulang, lanjut dari posisi halaman sebelumnya) ----------
  const audio = new Audio("audio/suasana-hutan.mp3");
  audio.loop = true; audio.volume = 0;
  const pos = parseFloat(baca(sessionStorage, POS));
  if (pos > 0) audio.addEventListener("loadedmetadata", () => { try { audio.currentTime = pos % audio.duration; } catch (e) {} }, { once: true });
  let fade;
  const naik = () => { clearInterval(fade); fade = setInterval(() => { audio.volume = Math.min(VOL, audio.volume + 0.02); if (audio.volume >= VOL) clearInterval(fade); }, 80); };
  const turun = () => { clearInterval(fade); fade = setInterval(() => { audio.volume = Math.max(0, audio.volume - 0.05); if (audio.volume <= 0) { clearInterval(fade); audio.pause(); } }, 40); };
  const mulai = () => audio.play().then(() => { naik(); petunjuk(false); }).catch(() => petunjuk(true));

  window.bunyiBerani = (j) => bunyi(j);   // dipakai beranda.js untuk bunyi gelembung dan avatar

  // ---------- tombol suara + petunjuk ----------
  const btn = document.createElement("button");
  btn.className = "tombol-suara"; btn.type = "button"; btn.dataset.sfx = "";
  const tampil = () => { btn.textContent = mati ? "🔇" : "🔊"; btn.setAttribute("aria-label", mati ? "Nyalakan suara alam" : "Matikan suara alam"); btn.setAttribute("aria-pressed", String(!mati)); };
  tampil();
  const tip = document.createElement("div"); tip.className = "petunjuk-suara"; tip.textContent = "🌿 Ketuk di mana saja untuk menyalakan suara alam";
  function petunjuk(a) { tip.classList.toggle("tampil", a && !mati); }
  document.body.append(btn, tip);
  btn.addEventListener("click", e => {
    e.stopPropagation(); mati = !mati; simpan(localStorage, KEY, mati ? "mati" : "hidup"); tampil();
    if (mati) turun(); else mulai(); if (!mati) bunyi(2);
  });

  // ---------- efek bunyi kecil (dibuat langsung, tanpa file) ----------
  let ctx;
  function bunyi(jenis) {
    if (mati) return;
    try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === "suspended") ctx.resume();
      const notes = jenis === 1 ? [[880, 0], [1175, 0.07]] : jenis === 2 ? [[659, 0], [988, 0.08], [1319, 0.16]] : [[1046, 0]];
      notes.forEach(([f, d]) => {
        const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + d;
        o.type = "sine"; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(jenis ? 0.09 : 0.03, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + (jenis ? 0.28 : 0.09));
        o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 0.3);
      });
    } catch (e) {}
  }
  const SASARAN = "[data-sfx], .kartu, .bar a, .tombol-suara";
  document.addEventListener("pointerover", e => {
    const el = e.target.closest(SASARAN);
    if (el && e.pointerType === "mouse" && !el.contains(e.relatedTarget)) bunyi(0);
  });
  // klik pada tautan: bunyi dulu, baru pindah halaman
  document.addEventListener("click", e => {
    const a = e.target.closest("a[data-sfx], a.kartu, .bar a");
    if (!a || e.button || e.ctrlKey || e.metaKey || e.shiftKey || !a.href) return;
    e.preventDefault(); bunyi(1); a.classList.add("dipilih");
    setTimeout(() => { location.href = a.href; }, Number(a.dataset.tunda) || 280);
  });

  // ---------- mulai otomatis; kalau diblokir browser, mulai saat sentuhan pertama ----------
  if (!mati) {
    mulai();
    const pertama = () => { ["pointerdown", "keydown", "touchstart"].forEach(n => removeEventListener(n, pertama)); if (!mati && audio.paused) mulai(); };
    ["pointerdown", "keydown", "touchstart"].forEach(n => addEventListener(n, pertama, { passive: true }));
  }
  addEventListener("pagehide", () => simpan(sessionStorage, POS, String(audio.currentTime || 0)));
  document.addEventListener("visibilitychange", () => { if (document.hidden) audio.pause(); else if (!mati && audio.volume > 0) audio.play().catch(() => {}); });
})();
