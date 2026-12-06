// beranda.js - gelembung hewan, avatar yang bisa diajak bicara, paralaks, daun jatuh, ketikan slogan (Tim A).
(() => {
  const $ = s => document.querySelector(s);
  const acak = a => a[Math.floor(Math.random() * a.length)];
  const kurang = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const avatar = $("#avatar"), balon = $("#balonAvatar"), tokoh = $(".tokoh"), wadah = $("#gelembung-wadah");
  const POSE = n => "img/avatar/" + n + ".png";
  ["diam", "bicara", "menunjuk", "senyum"].forEach(n => { new Image().src = POSE(n); });
  const bunyi = j => { if (window.bunyiBerani) window.bunyiBerani(j); };
  let data = [];

  // ---------- serpihan daun saat klik ----------
  function ledak(x, y, n = 9) {
    if (kurang) return;
    for (let i = 0; i < n; i++) {
      const p = document.createElement("span"); p.className = "serpih"; p.textContent = acak(["🍃", "🌸", "✨", "🌿"]);
      p.style.left = x + "px"; p.style.top = y + "px"; document.body.appendChild(p);
      const a = Math.random() * Math.PI * 2, d = 50 + Math.random() * 90;
      p.animate([
        { transform: "translate(-50%,-50%) scale(.4)", opacity: 1 },
        { transform: `translate(calc(-50% + ${Math.cos(a) * d}px), calc(-50% + ${Math.sin(a) * d + 30}px)) rotate(${Math.random() * 360}deg) scale(1)`, opacity: 0 }
      ], { duration: 800 + Math.random() * 400, easing: "cubic-bezier(.2,.8,.3,1)" }).onfinish = () => p.remove();
    }
  }

  // ---------- avatar bicara ----------
  let tBalon;
  function bicara(teks, ms = 6000) {
    clearTimeout(tBalon); balon.textContent = teks; balon.classList.add("tampil"); avatar.src = POSE("bicara");
    tBalon = setTimeout(() => { balon.classList.remove("tampil"); avatar.src = POSE("diam"); }, ms);
  }
  const sibuk = () => balon.classList.contains("tampil");
  let tIdle;
  function tunggu() {
    clearTimeout(tIdle);
    tIdle = setTimeout(() => { bicara("Coba klik gelembung hewan di sekelilingku, atau tekan Mulai Menjelajah!", 6000); tunggu(); }, 16000);
  }
  addEventListener("pointerdown", tunggu); tunggu();

  tokoh.addEventListener("click", e => {
    tokoh.classList.add("dikenal", "loncat"); setTimeout(() => tokoh.classList.remove("loncat"), 700);
    const r = avatar.getBoundingClientRect(); ledak(r.left + r.width / 2, r.top + r.height * .3); bunyi(2);
    const it = data.length ? acak(data) : null;
    bicara(it ? "Tahukah kamu? " + it.nama + ": " + it.faktaMenarik : "Halo! Aku siap menemanimu menjelajah flora dan fauna Indonesia!", 7000);
  });

  // ---------- gelembung hewan ----------
  const dipakai = new Set();
  function isi(g) {
    dipakai.delete(g.dataset.id);
    const sisa = data.filter(d => !dipakai.has(d.id)), it = acak(sisa.length ? sisa : data);
    dipakai.add(it.id); g.dataset.id = it.id;
    g.querySelector("img").src = it.foto; g.querySelector(".nama").textContent = it.nama;
    g.setAttribute("aria-label", "Kenalan dengan " + it.nama);
  }
  function buatGelembung() {
    for (let i = 0; i < 5; i++) {
      const g = document.createElement("button"); g.type = "button"; g.className = "gel";
      g.innerHTML = '<img alt=""><span class="nama"></span>'; wadah.appendChild(g); isi(g);
      g.addEventListener("click", e => {
        e.stopPropagation(); const it = data.find(d => d.id === g.dataset.id), r = g.getBoundingClientRect();
        g.classList.add("pecah"); ledak(r.left + r.width / 2, r.top + r.height / 2, 12); bunyi(2);
        bicara("Kenalan dengan " + it.nama + "! " + it.faktaMenarik, 7500);
        setTimeout(() => { g.classList.remove("pecah"); isi(g); }, 3500);
      });
    }
  }
  fetch("data/data.json").then(r => r.json()).then(d => { data = d.filter(x => x.foto && x.faktaMenarik); if (data.length) buatGelembung(); }).catch(() => {});

  // ---------- klik di mana saja: serpihan daun ----------
  addEventListener("pointerdown", e => { if (!e.target.closest("a, button, .tokoh")) ledak(e.clientX, e.clientY, 7); });

  // ---------- slogan diketik, avatar ikut bicara ----------
  const slogan = ["Hutan adalah rumah mereka. Jangan biarkan api merenggut kehidupan.", "Sayangi hewan dan tumbuhan, cegah karhutla.", "Satu api kecil, ribuan kehidupan hilang.", "Jaga hutan, jaga masa depan kita."];
  const el = $("#slogan"); let si = 0;
  function ketik() {
    const teks = slogan[si]; let k = 0; el.textContent = ""; el.classList.add("mengetik");
    if (!sibuk()) avatar.src = POSE("bicara");
    const t = setInterval(() => {
      el.textContent = teks.slice(0, ++k);
      if (k >= teks.length) {
        clearInterval(t); el.classList.remove("mengetik"); if (!sibuk()) avatar.src = POSE("diam");
        setTimeout(() => { si = (si + 1) % slogan.length; ketik(); }, 4200);
      }
    }, 32);
  }
  if (kurang) el.textContent = slogan[0]; else { el.textContent = ""; setTimeout(ketik, 2000); }

  // ---------- paralaks mengikuti kursor ----------
  if (!kurang) {
    let tx = 0, ty = 0, cx = 0, cy = 0;
    addEventListener("pointermove", e => { if (e.pointerType === "mouse") { tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1; } });
    (function putar() {
      cx += (tx - cx) * .06; cy += (ty - cy) * .06;
      document.body.style.setProperty("--px", cx.toFixed(3)); document.body.style.setProperty("--py", cy.toFixed(3));
      requestAnimationFrame(putar);
    })();

    // daun jatuh dan kunang-kunang
    const w = $("#partikel");
    for (let i = 0; i < 12; i++) {
      const s = document.createElement("span"); s.className = "daun"; s.textContent = acak(["🍃", "🍃", "🌿", "🌸"]);
      s.style.cssText = `left:${Math.random() * 100}%;font-size:${14 + Math.random() * 14}px;animation-duration:${11 + Math.random() * 10}s,${3 + Math.random() * 3}s;animation-delay:${-Math.random() * 18}s,${-Math.random() * 4}s`;
      w.appendChild(s);
    }
    for (let i = 0; i < 14; i++) {
      const s = document.createElement("span"); s.className = "kunang";
      s.style.cssText = `left:${Math.random() * 100}%;top:${35 + Math.random() * 60}%;animation-duration:${6 + Math.random() * 6}s,${1.5 + Math.random() * 2}s;animation-delay:${-Math.random() * 8}s,${-Math.random() * 3}s`;
      w.appendChild(s);
    }
  }

  // ---------- tombol mulai: tirai hijau melebar dari titik klik ----------
  const mulai = $(".mulai"), tirai = $(".tirai");
  mulai.addEventListener("click", e => {
    const r = mulai.getBoundingClientRect(), x = e.detail ? e.clientX : r.left + r.width / 2, y = e.detail ? e.clientY : r.top + r.height / 2;
    tirai.style.setProperty("--x", x + "px"); tirai.style.setProperty("--y", y + "px"); tirai.classList.add("tutup");
    avatar.src = POSE("senyum"); ledak(x, y, 14);
  });
  addEventListener("pageshow", e => { if (e.persisted) tirai.classList.remove("tutup"); });
})();
