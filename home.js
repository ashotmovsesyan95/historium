// Главная: показ эпох на снимках настоящей карты и переход к году
(() => {
const $ = id => document.getElementById(id), MAP = "https://map.historium.app/";
const ERAS = [
  [-12000, "Север Европы подо льдом, а море ниже нынешнего"],
  [-2500, "Ур, Мемфис и Мохенджо-Даро уже стоят"],
  [-500, "Держава Ахеменидов от Египта до Инда"],
  [117, "Римская империя при Траяне"],
  [800, "Франки, Аббасиды и империя Тан"],
  [1279, "Монгольские державы от Чёрного моря до Тихого океана"],
  [1550, "Русское царство, Османы и империя Мин"],
  [1914, "Мир империй и колоний"],
  [2026, "Границы сегодня"],
];
const narrow = matchMedia("(max-width: 600px)"), calm = matchMedia("(prefers-reduced-motion: reduce)");
const picture = i => `eras/${narrow.matches ? "phone" : "pc"}${ERAS[i][0]}.webp?v=1`;
const over = $("over"), under = $("under");
let now = 3, turn = 0, playing = !calm.matches, timer = 0, seen = true;

const show = async i => {
  now = i; const [y, what] = ERAS[i], mine = ++turn;
  $("year").textContent = Math.abs(y); $("era").textContent = y < 0 ? "до н. э." : "год"; $("what").textContent = what;
  $("line").value = i; $("line").style.setProperty("--at", i / (ERAS.length - 1)); $("line").setAttribute("aria-valuetext", Math.abs(y) + (y < 0 ? " до н. э." : " год"));
  $("same").href = `${MAP}#w${y}`;
  // Старый снимок остаётся снизу, новый проявляется поверх, когда загружен
  const next = new Image(); next.src = picture(i); try { await next.decode(); } catch { return; }
  if (mine !== turn) return;
  if (over.src) under.src = over.src;
  over.style.transition = "none"; over.style.opacity = 0; over.src = next.src; over.alt = `Карта мира, ${Math.abs(y)} ${y < 0 ? "до н. э." : "год"}`;
  over.offsetWidth; over.style.transition = ""; over.style.opacity = 1;
};
const wait = () => { clearTimeout(timer); if (playing && seen && !document.hidden) timer = setTimeout(async () => { await show((now + 1) % ERAS.length); wait(); }, 3600); };
const setPlaying = on => { playing = on; $("play").classList.toggle("still", !on); $("play").setAttribute("aria-label", on ? "Остановить показ" : "Показать эпохи"); wait(); };
$("play").onclick = () => setPlaying(!playing);
$("line").addEventListener("input", e => { setPlaying(false); show(+e.target.value); });
document.addEventListener("visibilitychange", wait);
new IntersectionObserver(([e]) => { seen = e.isIntersecting; wait(); }).observe($("window"));
narrow.addEventListener("change", () => show(now));
setPlaying(playing); show(now);

$("ask").addEventListener("submit", e => {
  e.preventDefault(); const n = Math.min(14400, Math.max(1, Math.round(+$("want").value) || +$("want").placeholder)), era = +new FormData(e.target).get("era");
  location.href = `${MAP}#w${era < 0 ? -n : n}`;
});
})();
