/* ===== Carousel generik: mulai dari tengah, geser otomatis, bisa di-drag ===== */
function createCarousel({ viewport, track, dotsBox, interval = 3000 }) {
  const items = [...track.children];
  const last = items.length - 1;

  let index = Math.floor(items.length / 2);   // mulai dari slide tengah
  let dir = 1;                                // 1 = ke kanan, -1 = ke kiri
  let timer = null;
  let locked = false;                         // true saat video diputar
  let hovering = false;
  let dragging = false;
  let moved = false;
  let startX = 0;
  let startOffset = 0;

  /* titik navigasi */
  const dots = items.map((_, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.setAttribute("aria-label", `Slide ${i + 1}`);
    b.addEventListener("click", () => goTo(i));
    dotsBox.appendChild(b);
    return b;
  });

  function slideWidth() { return items[0].offsetWidth; }

  function offsetFor(i) {
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    const w = slideWidth();
    return (viewport.clientWidth - w) / 2 - i * (w + gap);
  }

  function render() {
    track.style.transform = `translateX(${offsetFor(index)}px)`;
    items.forEach((el, i) => el.classList.toggle("is-active", i === index));
    dots.forEach((d, i) => d.classList.toggle("is-active", i === index));
  }

  /* pindah manual (klik titik atau kartu samping) */
  function goTo(i) {
    index = Math.max(0, Math.min(i, last));
    locked = false;
    render();
    play();
  }

  /* geser otomatis: kanan sampai ujung, lalu balik ke kiri */
  function tick() {
    if (index === last) dir = -1;
    else if (index === 0) dir = 1;
    index += dir;
    render();
  }

  function stopAuto() { clearInterval(timer); timer = null; }

  function play() {
    stopAuto();
    if (!locked && !hovering && !dragging) timer = setInterval(tick, interval);
  }

  /* ---- drag dengan mouse / sentuhan ---- */
  viewport.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    dragging = true;
    moved = false;
    startX = e.clientX;
    startOffset = offsetFor(index);
    track.classList.add("is-dragging");   // matikan transisi supaya ikut kursor
    stopAuto();
  });

  window.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    const dx = e.clientX - startX;
    if (Math.abs(dx) > 5) moved = true;
    track.style.transform = `translateX(${startOffset + dx}px)`;
  });

  function endDrag(dx) {
    if (!dragging) return;
    dragging = false;
    track.classList.remove("is-dragging");

    const threshold = Math.min(80, slideWidth() * 0.15);
    const before = index;
    if (dx < -threshold) index = Math.min(index + 1, last);
    else if (dx > threshold) index = Math.max(index - 1, 0);
    if (index !== before) locked = false;

    render();
    play();
  }

  window.addEventListener("pointerup", (e) => endDrag(e.clientX - startX));
  window.addEventListener("pointercancel", () => endDrag(0));

  /* setelah di-drag, jangan anggap itu klik (supaya video tidak ikut terputar) */
  track.addEventListener("click", (e) => {
    if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; }
  }, true);

  /* cegah gambar ikut "terseret" bawaan browser */
  viewport.addEventListener("dragstart", (e) => e.preventDefault());

  /* berhenti saat kursor di atas carousel */
  viewport.addEventListener("mouseenter", () => { hovering = true; stopAuto(); });
  viewport.addEventListener("mouseleave", () => { hovering = false; play(); });

  window.addEventListener("resize", render);

  render();
  play();

  return {
    get index() { return index; },
    goTo,
    lock(v) { locked = v; if (v) stopAuto(); else play(); },
  };
}

/* ===== Banner ===== */
createCarousel({
  viewport: document.getElementById("hero-viewport"),
  track: document.getElementById("hero-track"),
  dotsBox: document.getElementById("hero-dots"),
  interval: 3000,        // makin kecil = makin cepat
});

/* ===== Member: grid halaman dengan panah ===== */
const MEMBERS = [
  { name: "Azizi Asadel",       photo: "image/member/Azizi_Asadel_JKT48_2024.webp" },
  { name: "Freya Jayawardana",  photo: "image/member/freya-jkt48.jpg" },
  { name: "Angelina Christy",   photo: "image/member/Angelina_Christy_JKT48_2024.webp" },
  { name: "Shania Gracia",      photo: "image/member/Shania_Gracia_JKT48_2024.webp" },
  { name: "Gabriela Abigail",   photo: "image/member/Gabriela_Abigail_JKT48_2024.webp" },
  { name: "Marsha Lenathea",    photo: "image/member/Marsha_Lenathea_JKT48_2024.webp" },
  { name: "Reva Fidela",        photo: "image/member/Reva_Fidela_JKT48_2024.webp" },
  { name: "Shani Indira Natio", photo: "image/member/Shani_Indira_Natio_JKT48_2024.webp" },
  // halaman 2 (contoh, ganti dengan member lain)
  { name: "Greesella Adhalia",    photo: "image/member/images.jpg" },
  { name: "Adzana Shaliha",       photo: "image/member/ashel.jpg" },
  { name: "Michelle Alexandra",   photo: "image/member/Michelle Alexandra.jpg" },
  { name: "Eve Antoinette",      photo: "image/member/Eve Antoinette.jpg" },
  { name: "Indah Cahya",        photo: "image/member/Indah Cahya.jpg" },
  { name: "Fiony Alveria",    photo: "image/member/Fiony_Alveria_JKT48_2024.webp" },
  { name: "Yessica Tamara",        photo: "image/member/chika.jpg" },
  { name: "Helisma Putri", photo: "image/member/Helisma Putri.jpg" },
];
// Menambah foto: tulis { name: "...", photo: "image/azizi.webp" }

const PER_PAGE = 8;
const grid = document.getElementById("member-grid");
const prevBtn = document.getElementById("member-prev");
const nextBtn = document.getElementById("member-next");
const pages = Math.ceil(MEMBERS.length / PER_PAGE);
let page = 0;

function renderMembers() {
  grid.innerHTML = "";

  MEMBERS.slice(page * PER_PAGE, page * PER_PAGE + PER_PAGE).forEach((m) => {
    const li = document.createElement("li");
    li.innerHTML = `
      <a href="#" class="member-card">
        ${m.photo ? `<img src="${m.photo}" alt="${m.name}">` : ""}
        <span class="member-card__name">${m.name}</span>
      </a>`;
    grid.appendChild(li);
  });

  prevBtn.disabled = page === 0;
  nextBtn.disabled = page === pages - 1;
}

prevBtn.addEventListener("click", () => { if (page > 0) { page--; renderMembers(); } });
nextBtn.addEventListener("click", () => { if (page < pages - 1) { page++; renderMembers(); } });

renderMembers();

/* ===== Carousel video ===== */
/* ===== Carousel video (geser otomatis bolak-balik) ===== */
(() => {
  // Isi id dengan ID YouTube, contoh: youtu.be/G-0GHNRbJOY -> id: "G-0GHNRbJOY"
  const VIDEOS = [
    { title: "[MV] Magic Hour - JKT48",   id: "mRMQsp90mFM" },
    { title: "Behind The Scene",          id: "8VEnR_H00xA" },
    { title: "langit biru",               id: "Ww4UWCbo18E" },
    { title: "Benang Sari",               id: "UUGY64rPLxo" },
    { title: "Rapsodi",                   id: "Xu1wA7CfhQg" },
  ];
    const viewport = document.getElementById("video-viewport");
  const track = document.getElementById("video-track");
  const dotsBox = document.getElementById("video-dots");

  VIDEOS.forEach((v, i) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "vcard";
    card.setAttribute("aria-label", `Putar: ${v.title}`);
    card.innerHTML = `
      ${v.id ? `<img src="https://i.ytimg.com/vi/${v.id}/hqdefault.jpg" alt="">` : ""}
      <span class="vcard__title">${v.title}</span>
      <span class="vcard__play"></span>`;

    card.addEventListener("click", () => {
      if (i !== carousel.index) { carousel.goTo(i); return; }   // kartu samping = pindah dulu
      if (!v.id) return;                                        // belum ada ID
      carousel.lock(true);                                      // berhenti geser selama video diputar
      card.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${v.id}?autoplay=1"
        title="${v.title}" allow="autoplay; encrypted-media; fullscreen" allowfullscreen></iframe>`;
    });

    track.appendChild(card);
  });

  const carousel = createCarousel({ viewport, track, dotsBox, interval: 2500 });
})();