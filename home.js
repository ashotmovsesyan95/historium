const $ = id => document.getElementById(id), MAP = "https://map.historium.app/", LAST = new Date().getFullYear();
document.documentElement.classList.add("js");
const rise = [...document.querySelectorAll(".rv")];
if (typeof IntersectionObserver === "function") { const io = new IntersectionObserver(all => all.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: 0.12 }); rise.forEach(a => io.observe(a)); } else rise.forEach(a => a.classList.add("in"));
// Решение правителя: ответ открывается после выбора
$("ask").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; $("ask").querySelectorAll("button").forEach(q => { q.classList.toggle("me", q === b); q.setAttribute("aria-pressed", q === b); }); let s = $("ask").querySelector("small"); if (!s) { s = document.createElement("small"); s.setAttribute("role", "status"); $("ask").append(s); } s.textContent = "Пётр начал строить сразу: в мае 1703 года заложил крепость, с которой вырос Петербург."; });
const pick = () => { const s = +$("yf").elements.e.value, v = Math.min(Math.max(1, Math.round(+$("yy").value) || 1), s < 0 ? 14400 : LAST); return s * v; };
$("yf").addEventListener("submit", e => { e.preventDefault(); location.href = MAP + "#w" + pick(); });
