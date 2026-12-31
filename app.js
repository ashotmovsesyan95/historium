// «Карта времени» для ПК. Данные и цвета те же, что в виджете; карту можно двигать и приближать.
(() => {
const { SNAPS, REGIONS, RU, CITIES, FIRST } = GEO;
// Словарь виджета важнее: одна и та же земля должна зваться одинаково
const nameOf = src => RU[src] ?? RULERS[src] ?? (/^Constantine the Great\s/.test(src) ? RULERS["Constantine the Great"] : undefined);
SNAPS.push(RECENT.NOW, FIRST, ...RECENT.ADDED); SNAPS.sort((a, b) => a - b); // карта 2024 года с правками из recent.js и свои карты древности
const $ = id => document.getElementById(id);
const INK = "#111111", LAND = "#FBFCFC", SEA = "#BFD2DE", WHITE = "#FFFFFF";
const HUES = ["#B9A5D6", "#EBC26B", "#8FC5A0", "#8DB4E2", "#EDA39B", "#7CC6C8", "#CBAF92", "#C5CB7C", "#B0ABB3", "#E2A8C8"];
// Кадр каждого региона из виджета: середина и размер в точках его карты
const VIEWS = { w: [640, 546, 1224, 800], k: [612, 652, 640, 472], v: [678, 579, 677, 498], e: [612, 605, 606, 420], a: [640, 640, 560, 520], f: [640, 640, 460, 520], n: [640, 640, 530, 520], s: [640, 640, 330, 520], o: [640, 640, 600, 520] };
const SEAS = [["Тихий океан", -148, 33, 0], ["Тихий океан", 172, -12, 0], ["Атлантический океан", -38, 28, 0], ["Атлантический океан", -17, -30, 0], ["Индийский океан", 78, -22, 0], ["Чёрное море", 34.5, 43.2, 14], ["Каспийское море", 50.6, 41.6, 14], ["Средиземное море", 18, 34.8, 9], ["Красное море", 37.8, 21, 12], ["Аравийское море", 63, 16, 8], ["Бенгальский залив", 89, 14, 8], ["Балтийское море", 19.3, 57, 14], ["Северное море", 3, 56.5, 14], ["Карибское море", -75, 14.8, 8], ["Тасманово море", 161, -39, 6], ["Жёлтое море", 123.4, 35.6, 14]];
// Имена затопленной суши: с года, по год, с какого увеличения
const SUNK = [["Берингия", 189, 70, -14400, -9051, 3], ["Берингия", 183, 70.6, -14400, -9051, 4], ["Доггерленд", 4.4, 55, -14400, -8301, 12], ["Доггерленд", 2.7, 54.9, -8300, -6051, 12], ["Сунда", 107, 5.9, -14400, -11551, 4], ["Сунда", 110.9, -5, -14400, -10801, 6], ["Сунда", 108.7, -4.5, -14400, -8801, 6], ["Сахул", 138.4, -11.2, -14400, -10301, 4], ["Сахул", 138.2, -8.9, -10300, -8301, 7], ["Персидский залив", 53.3, 25.1, -14400, -8801, 14], ["Равнина Жёлтого моря", 123, 34, -14400, -11801, 20], ["Адриатическая равнина", 13.6, 44.3, -14400, -11301, 24], ["Шельф Чёрного моря", 31.1, 45.75, -14400, -7851, 30]];
const STEPS = [-1000, -100, -10, -1, 1, 10, 100, 1000];
const LAST = new Date().getFullYear(), RAD = Math.PI / 180;
const K_MAX = 160;

// Проекция: x — долгота, y — вниз по Меркатору, в градусах
const merc = lat => Math.log(Math.tan(Math.PI / 4 + Math.max(-84, Math.min(84, lat)) * RAD / 2)) / RAD;
const unmerc = y => (2 * Math.atan(Math.exp(y * RAD)) - Math.PI / 2) / RAD;
// Года 0 нет: на ленте 1 год до н. э. стоит на месте 0
const toLine = y => y < 0 ? y + 1 : y, fromLine = n => n <= 0 ? n - 1 : n;
const clampYear = y => fromLine(Math.max(toLine(FIRST), Math.min(LAST, toLine(y))));
const fmt = y => y < 0 ? -y + " до н. э." : y + " год";
// С 1793 по 2001 год карта не забегает вперёд: каждая граница меняется в свой год, на карте положение на конец года
const STATES = -3400; // раньше государств нет, карта границ пустая
const mapOf = year => { if (year < STATES) return FIRST; if (RECENT.KEEP[year]) return RECENT.KEEP[year]; if (year >= 1793 && year <= 2001) return SNAPS.findLast(y => y <= year); const next = SNAPS.find(y => y >= year); return next !== undefined && next - year <= 3 ? next : SNAPS.findLast(y => y <= year) ?? SNAPS[0]; };
// Царства из REALMS меняются точно в свой год, даже если карты-источника на этот год нет. snapOf даёт год, с которого карта такая, mapOf — год карты-источника
const EDGES = new Map(), sources = new Map(), yearBefore = y => y === 1 ? -1 : y - 1;
for (const y of new Set(RECENT.REALMS.flatMap(q => [q[1], q[2] === -1 ? 1 : q[2] + 1]))) { const m = mapOf(y); if (y >= FIRST && y <= LAST && (m === y || !SNAPS.includes(y))) EDGES.set(m, [...EDGES.get(m) ?? [], y].sort((a, b) => a - b)); }
const snapOf = year => {
  const m = mapOf(year), list = EDGES.get(m); if (!list) return m;
  let id = list.findLast(y => y <= year);
  if (id === undefined) { id = year; while (id > FIRST && mapOf(yearBefore(id)) === m) id = yearBefore(id); if (SNAPS.includes(id) && id !== m) return m; }
  if (id !== m) sources.set(id, m); return id;
};

const state = { region: "w", year: LAST, base: null, fine: null, shown: null, coast: null, coastFine: null, labels: [], hover: null, place: null, land: null, step: -10, tribes: [], wildBase: undefined, wildYear: undefined, wildWant: undefined };
const view = { x: 11, y: 0, k: 3 };
const canvas = $("map"); let c = canvas.getContext("2d");
let W = 0, H = 0;

// ---------- Границы ----------
const project = rings => rings.map(r => r.map(([a, b]) => [a, -merc(b)]));
const pathOf = rings => { const p = new Path2D(); for (const r of rings) { r.forEach(([x, y], i) => i ? p.lineTo(x, y) : p.moveTo(x, y)); p.closePath(); } return p; };
const inside = (rings, a, b) => rings.filter(r => { let on = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > b) !== (r[j][1] > b) && a < (r[j][0] - r[i][0]) * (b - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) on = !on; return on; }).length % 2 === 1;
const HELD = RECENT.HELD.map(([from, to, owner, by, shape, note, name, trim]) => { const rings = project(RECENT.SHAPES[shape]); return { from, to, owner, by, note, name, trim, rings, path: pathOf(rings) }; });
// Как земля звалась в этом году
const claims = () => RECENT.CLAIM.filter(q => q[0] <= state.year && state.year <= q[1]);
const called = key => RECENT.CALLED.find(q => q[0] === key && q[1] <= state.year && state.year <= q[2])?.[3] ?? key;
const heldNow = () => HELD.filter(h => h.from <= state.year && state.year <= h.to);
const cache = new Map(), flying = new Map();
// Цвет закреплён за страной навсегда (colours.js). Страна, которой нет в таблице, получает цвет по буквам имени: он тоже не меняется
const HUE_OF = new Map(COLOURS.flatMap((names, i) => names.split("|").map(n => [n, i])));
const hueOf = key => HUES[HUE_OF.get(key) ?? [...key].reduce((s, c) => (s * 31 + c.codePointAt(0)) % 9973, 7) % 9];
// Площадь контура в км²: долгота и синус широты дают равную площадь
const sizeOf = r => Math.round(Math.abs(r.reduce((s, [a, b], i) => { const [p, q] = r[(i + 1) % r.length]; return s + (p - a) * (Math.sin(b * RAD) + Math.sin(q * RAD)) / 2; }, 0)) * RAD * 6371 ** 2);
// Имя с поправкой из FIX. Рамка сравнивается с серединой куска
const fixed = (f, snap, t, year, alive) => {
  const name = String(f.attributes?.Name ?? "?"), on = RECENT.FIX.filter(q => q[0] === name && (q[1] <= snap && snap <= q[2] && !(year > q[2] && RECENT.BACK.includes(name)) || q[3] === null && q[1] <= year && year <= q[2] && alive.has(nameOf(name)))); if (!on.length) return name;
  let w = 1e9, s = 1e9, e = -1e9, n = -1e9;
  for (const ring of f.geometry?.rings ?? []) { let x = 0, y = 0; for (const [a, b] of ring) { x += a; y += b; const p = t.translate[0] + x * t.scale[0], q = t.translate[1] - y * t.scale[1]; if (p < w) w = p; if (p > e) e = p; if (q < s) s = q; if (q > n) n = q; } }
  const x = (w + e) / 2, y = (s + n) / 2, hit = on.find(q => !q[4] || (q[4][0] <= x && x <= q[4][2] && q[4][1] <= y && y <= q[4][3])); return hit ? hit[3] : name;
};
const ringsOf = q => Array.isArray(q[4][0][0]) ? q[4] : [q[4]];
// Преемник: царство, которое началось позже и лежит на той же земле
const heir = (q, alive) => [...alive.values()].some(r => r[1] > q[2] && [[q, r], [r, q]].some(([a, b]) => ringsOf(a).some(s => s.some(([x, y]) => inside(ringsOf(b), x, y)))));
const build = (json, snap, whole, year) => {
  if (!Array.isArray(json?.features)) throw new Error(json?.error?.message ?? "нет границ в ответе");
  const t = json.transform, by = new Map(), alive = new Map(), gone = new Set();
  for (const q of RECENT.REALMS) if (q[1] <= year && year <= q[2] && !alive.has(q[0])) alive.set(q[0], q);
  for (const f of json.features) {
    // Грубые куски Грузии и Молдовы: сами страны берутся из OWNED целиком, занятая земля из HELD
    if (f.attributes?.Name === "Russian-occupied territories") continue;
    if (snap >= RECENT.SYRIA && f.attributes?.Name === "Mujahideen") continue;
    const src = RECENT.RENAME[snap]?.find(([name, area]) => name === f.attributes?.Name && area === f.attributes?.AreaSqKM)?.[2] ?? fixed(f, snap, t, year, alive); if (!src) { gone.add(nameOf(f.attributes?.Name)); continue; }
    const ru = nameOf(src), key = ru ?? src;
    let land = by.get(key);
    if (!land) by.set(key, land = { key, known: ru !== undefined, area: 0, rings: [], box: [1e9, 1e9, -1e9, -1e9] });
    land.area += Number(f.attributes?.AreaSqKM) || 0;
    for (const ring of f.geometry?.rings ?? []) {
      let x = 0, y = 0;
      let pts = ring.map(([a, b]) => { if (!t) return [a, b]; x += a; y += b; return [t.translate[0] + x * t.scale[0], t.translate[1] - y * t.scale[1]]; });
      if (pts.length < 3) continue;
      if (pts.every(p => p[0] < -168.5)) pts = pts.map(([a, b]) => [a + 360, b]);
      pts = pts.map(([a, b]) => [a, -merc(b)]);
      for (const [a, b] of pts) { const q = land.box; if (a < q[0]) q[0] = a; if (b < q[1]) q[1] = b; if (a > q[2]) q[2] = a; if (b > q[3]) q[3] = b; }
      land.rings.push(pts);
    }
  }
  // Царства из REALMS лежат в самом низу: там, где источник рисует другую страну, видна она. С единицей в конце — поверх
  // Без царства на этот год: снятое с карты-источника ждёт своего года, а кончившееся стоит до следующей карты, если на его земле нет преемника
  for (const q of RECENT.REALMS) {
    const [key, from, to, note, , top] = q; if (by.has(key) || (alive.has(key) ? alive.get(key) !== q : from > snap || snap > to || (year < from ? !gone.has(key) : heir(q, alive)))) continue;
    const rings = project(ringsOf(q)), all = rings.flat(), xs = all.map(p => p[0]), ys = all.map(p => p[1]);
    by.set(key, { key, known: true, note, order: top ? 1 : 1e9, area: ringsOf(q).reduce((s, r) => s + sizeOf(r), 0), rings, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] });
  }
  if (snap > 1991) for (const [key, o] of Object.entries(snap >= RECENT.SYRIA ? { ...RECENT.OWNED, ...RECENT.LATE } : RECENT.OWNED)) if (by.has(key)) { const l = by.get(key), all = (l.rings = project(o.rings)).flat(), xs = all.map(p => p[0]), ys = all.map(p => p[1]); l.area = o.area; l.box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; }
  const lands = [...by.values()].filter(l => l.rings.length).sort((a, b) => (b.order ?? b.area) - (a.order ?? a.area));
  for (const l of lands) l.colour = hueOf(l.key);
  for (const l of lands) {
    l.path = new Path2D();
    for (const r of l.rings) { r.forEach(([x, y], i) => i ? l.path.lineTo(x, y) : l.path.moveTo(x, y)); l.path.closePath(); }
  }
  return lands;
};
// Карты лежат на самом сайте, в папке maps: b — весь мир для общего вида, d — те же годы подробно, t — племена.
// В одном файле несколько соседних карт, одинаковые контуры записаны один раз. PACKS: с какого года начинается каждый файл
const STAMP = 1798820061, PACKS = {"b":[-3400,-46,358,623,800,961,1147,1279,1407,1497,1564,1632,1687,1734,1775,1797,1811,1815,1830,1842,1857,1861,1872,1877,1897,1912,1922,1936,1939,1948,1973,1976,2024],"d":[-3400,-91,184,426,626,757,884,1003,1147,1236,1314,1402,1463,1512,1564,1612,1653,1696,1734,1769,1792,1800,1806,1813,1821,1822,1830,1840,1850,1857,1864,1868,1876,1885,1890,1903,1912,1918,1920,1928,1936,1944,1946,1956,1961,1990,1996]};
const packs = new Map();
const readMap = name => {
  if (packs.has(name)) { const v = packs.get(name); packs.delete(name); packs.set(name, v); return v; }
  const job = fetch(`maps/${name}.json?v=${STAMP}`, { signal: AbortSignal.timeout(60000) }).then(r => { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); });
  packs.set(name, job); while (packs.size > 12) packs.delete(packs.keys().next().value);
  job.catch(() => packs.delete(name)); return job;
};
const NONE = [];
const fetchLands = (year, fine = false) => {
  if (year === FIRST) return Promise.resolve(NONE);
  const snap = sources.get(year) ?? year, id = year + (fine ? "|d" : "|b");
  if (cache.has(id)) { const v = cache.get(id); cache.delete(id); cache.set(id, v); return Promise.resolve(v); }
  if (flying.has(id)) return flying.get(id);
  const kind = fine ? "d" : "b";
  const from = snap === RECENT.NOW ? 2024 : RECENT.MADE[snap] ?? snap, more = RECENT.ADD.filter(q => q[0] === snap), packOf = y => readMap(kind + (PACKS[kind].findLast(q => q <= y) ?? PACKS[kind][0]));
  const job = Promise.all([from, ...more.map(q => q[2])].map(packOf)).then(all => {
    const { transform } = all[0], take = ({ shapes, years }, y, only) => { const list = years[y]; if (!list) throw new Error("нет карты на " + y); return list.filter(q => !only || q[0] === only).map(([Name, AreaSqKM, i]) => ({ attributes: { Name, AreaSqKM }, geometry: { rings: shapes[i] } })); };
    const features = [...take(all[0], from), ...more.flatMap((q, i) => take(all[i + 1], q[2], q[1]))];
    return seal(build({ transform, features }, snap, !fine, year), id);
  }).then(lands => {
    cache.set(id, lands); while (cache.size > 60) cache.delete(cache.keys().next().value);
    return lands;
  }).finally(() => flying.delete(id));
  flying.set(id, job); return job;
};
// Племена: своя карта, под державами. Рисуются только имена из TRIBES
const baseOf = year => year > TRIBES.LAST ? null : (TRIBES.YEARS.findLast(y => y[0] <= year) ?? TRIBES.YEARS[0])
  .slice(1).concat(year >= 1500 ? "driver" : []).join(); // с 1500 года Северная Америка по подробной карте Драйвера
const wilds = new Map(), wildLand = key => ({ key, known: true, tribe: true, area: 0, rings: [], box: [1e9, 1e9, -1e9, -1e9] });
// Археологическая культура: чей это был народ, неизвестно, название дали учёные
const isCulture = key => /ультур|бронзовый век|неолит|Саньсиндуй|Сяцзядянь/.test(key ?? "");
// Родственные народы одного цвета, и границ между ними нет. Без известной родни цвет нейтральный
const kin = new Map(Object.entries(TRIBES.KIN).flatMap(([name, [colour, list]]) => list.split(", ").map(who => [who, { name, colour }])));
const kinds = new Map(Object.entries(TRIBES.KINDS).flatMap(([kind, list]) => list.split(", ").map(who => [who, kind])));
const shown = key => TRIBES.SHOWN.find(q => q[0] === key && q[1] <= state.year && state.year <= q[2])?.[3];
// Пустая земля белая: серая она сливалась с землями охотников
const tint = key => key === EMPTY ? LAND : kin.get(key)?.colour ?? (isCulture(key) ? "#EAE3D6" : "#ECEAE4");
// Контуры одного племени с двух карт складываются, как их закрашивает холст
// Стороны длинного контура разложены по полосам широты: проверяются только те, что пересекают нужную
const bands = new WeakMap();
const bandOf = r => {
  let o = bands.get(r); if (o) return o;
  let lo = 1e9, hi = -1e9; for (const p of r) { if (p[1] < lo) lo = p[1]; if (p[1] > hi) hi = p[1]; }
  const n = Math.ceil(r.length / 8), rows = Array.from({ length: n }, () => []), at = y => Math.min(n - 1, Math.floor((y - lo) / (hi - lo || 1) * n));
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] !== r[j][1]) for (let k = at(Math.min(r[i][1], r[j][1])), e = at(Math.max(r[i][1], r[j][1])); k <= e; k++) rows[k].push(i);
  bands.set(r, o = { lo, hi, rows, at }); return o;
};
const inUnion = (rings, a, b) => {
  let n = 0;
  const side = (r, i, j) => { if ((r[i][1] > b) !== (r[j][1] > b) && a < (r[j][0] - r[i][0]) * (b - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) n += r[i][1] > b ? 1 : -1; };
  for (const r of rings) {
    if (r.length < 48) { for (let i = 0, j = r.length - 1; i < r.length; j = i++) side(r, i, j); continue; }
    const o = bandOf(r); if (b < o.lo || b > o.hi) continue;
    for (const i of o.rows[o.at(b)]) side(r, i, (i || r.length) - 1);
  }
  return n !== 0;
};
const fetchTribes = base => {
  if (!wilds.has(base)) wilds.set(base, Promise.all(base.split(",").map(y => readMap("t" + y))).then(maps => {
    const by = new Map(), done = new Set();
    for (const f of maps.flatMap(m => m.features)) {
      const { NAME = "", FROM, TO } = f.properties ?? {}, own = NAME[0] === "@", key = own ? NAME.slice(1) : TRIBES.NAMES[NAME], g = f.geometry; if (!key || !g) continue;
      const id = own ? NAME + FROM : key; let l = by.get(id); if (!l) by.set(id, l = own ? { ...wildLand(key), own, from: FROM, to: TO } : wildLand(key));
      for (let ring of g.type === "Polygon" ? g.coordinates : g.coordinates.flat()) {
        // Имена датских владений значат здесь только Гренландию
        if (!own && key === "Инуиты" && !(ring.some(p => p[1] > 70) && ring.every(p => p[0] < -10))) continue;
        const same = id + ring.length + ring[0] + ring[1]; if (done.has(same)) continue; done.add(same);
        if (ring.every(p => p[0] < -168.5)) ring = ring.map(([a, b]) => [a + 360, b]);
        const pts = ring.map(([a, b]) => [a, -merc(b)]), q = l.box; let twice = 0;
        pts.forEach(([a, b], i) => { const n = pts[(i + 1) % pts.length]; twice += a * n[1] - n[0] * b; if (a < q[0]) q[0] = a; if (b < q[1]) q[1] = b; if (a > q[2]) q[2] = a; if (b > q[3]) q[3] = b; });
        l.area += Math.abs(twice); l.rings.push(pts);
      }
    }
    const lands = [...by.values()].sort((a, b) => !!a.own - !!b.own || b.area - a.area);
    for (const l of lands) l.path = pathOf(l.rings);
    return lands;
  }).catch(e => { wilds.delete(base); throw e; }));
  return wilds.get(base);
};
// Народы по точкам: земля каждой точки — всё, что к ней ближе, чем к другим, и не дальше REACH
const EMPTY = "Постоянных жителей нет";
const cellsOf = year => {
  const on = TRIBES.SPOTS.filter(s => s.from <= year && year <= s.to).flatMap(s => s.at.map(([a, b]) => ({ name: s.name, x: a < -169 ? a + 360 : a, y: -merc(b), r: TRIBES.REACH / 111.2 / Math.cos(b * RAD) }))), by = new Map();
  for (const s of on) {
    // Вершина помнит, чья точка лежит за стороной, которая из неё выходит
    let p = Array.from({ length: 24 }, (_, i) => ({ x: s.x + s.r * Math.cos(i * Math.PI / 12), y: s.y + s.r * Math.sin(i * Math.PI / 12), by: null }));
    for (const t of on) {
      const a = t.x - s.x, b = t.y - s.y, d = a * a + b * b; if (!d || d > 4 * s.r * s.r) continue;
      const f = q => (q.x - s.x) * a + (q.y - s.y) * b - d / 2, n = [];
      p.forEach((q, i) => {
        const w = p[(i + 1) % p.length], u = f(q), v = f(w), cut = () => { const k = u / (u - v); return { x: q.x + (w.x - q.x) * k, y: q.y + (w.y - q.y) * k }; };
        if (u <= 0) n.push(q);
        if (u <= 0 && v > 0) n.push({ ...cut(), by: t.name });
        if (u > 0 && v <= 0) n.push({ ...cut(), by: q.by });
      });
      p = n; if (!p.length) break;
    }
    if (p.length < 3) continue;
    const key = s.name === "-" ? EMPTY : s.name; let l = by.get(key);
    if (!l) by.set(key, l = { key, known: true, tribe: true, spot: true, empty: s.name === "-", area: 0, rings: [], segs: [], near: new Set(), box: [1e9, 1e9, -1e9, -1e9] });
    l.rings.push(p.map(q => [q.x, q.y]));
    p.forEach((q, i) => { const w = p[(i + 1) % p.length], o = l.box; if (q.by) l.near.add(q.by); if (q.by !== s.name) l.segs.push([[w.x, w.y], [q.x, q.y]]); if (q.x < o[0]) o[0] = q.x; if (q.y < o[1]) o[1] = q.y; if (q.x > o[2]) o[2] = q.x; if (q.y > o[3]) o[3] = q.y; });
  }
  for (const l of by.values()) l.path = pathOf(l.rings);
  return [...by.values()];
};
// Точные имена поверх общего: земля точки вырезается из контура общего имени и ложится сразу над ним
const RAISE = new Map(Object.entries(TRIBES.RAISE).map(([key, list]) => [key, new Set(list.split(", "))]));
const raised = (l, year) => {
  const on = TRIBES.SPOTS.filter(s => s.from <= year && year <= s.to).flatMap(s => s.at.map(([a, b]) => ({ name: s.name, x: a < -169 ? a + 360 : a, y: -merc(b), r: (TRIBES.NEARS[s.name] ?? TRIBES.NEAR) / 111.2 / Math.cos(b * RAD) }))), names = RAISE.get(l.key), by = new Map();
  for (const s of on) {
    if (!names.has(s.name) || !inUnion(l.rings, s.x, s.y)) continue;
    // Стороны выпуклой земли точки: круг NEAR и середины до соседних точек. Каждая отрезает от контура лишнее
    const sides = Array.from({ length: 32 }, (_, i) => [Math.cos(i * Math.PI / 16), Math.sin(i * Math.PI / 16), s.r]);
    for (const t of on) { const a = t.x - s.x, b = t.y - s.y, d = Math.hypot(a, b); if (d && d < s.r + t.r && t.name !== s.name) sides.push([a / d, b / d, d / 2]); }
    for (let r of l.rings) {
      for (const [a, b, d] of sides) {
        const f = p => (p[0] - s.x) * a + (p[1] - s.y) * b - d, n = [];
        for (let i = 0, u = f(r[0]); i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length], v = f(q); if (u <= 0) n.push(p); if (u <= 0 !== v <= 0) { const k = u / (u - v); n.push([p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]); } u = v; }
        r = n; if (r.length < 3) break;
      }
      if (r.length < 3) continue;
      let o = by.get(s.name); if (!o) by.set(s.name, o = { ...wildLand(s.name), raised: true }); o.rings.push(r);
      for (const [x, y] of r) { const q = o.box; if (x < q[0]) q[0] = x; if (y < q[1]) q[1] = y; if (x > q[2]) q[2] = x; if (y > q[3]) q[3] = y; }
    }
  }
  for (const o of by.values()) o.path = pathOf(o.rings);
  return [...by.values()];
};
// Ледник лежит поверх всех: людей на нём не было
const iceOf = year => TRIBES.ICE.filter(q => q.from <= year && year <= q.to).map(q => {
  if (!q.land) { const rings = q.rings.map(r => r.map(([a, b]) => [a, -merc(b)])), all = rings.flat(), xs = all.map(p => p[0]), ys = all.map(p => p[1]); q.land = { ...wildLand(EMPTY), raised: true, swap: true, empty: true, rings, path: pathOf(rings), box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] }; }
  return { ...q.land };
});
// Суша, позже затопленная морем (shelf.js): берег года — нынешний берег и она
const shelfOf = year => SHELF.filter(q => q.name !== "-" && q.from <= year && year <= q.to).map(q => {
  if (!q.land) { const rings = q.rings.map(r => r.map(([a, b]) => [a, -merc(b)])), all = rings.flat(), xs = all.map(p => p[0]), ys = all.map(p => p[1]); q.land = { key: "", name: q.name, rings, path: pathOf(rings), box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] }; }
  return q.land;
});
const tides = new Map(), withShelf = (lands, fine) => { const sunk = shelfOf(state.year); if (!sunk.length) return lands; const id = fine + "|" + SHELF.indexOf(SHELF.find(q => q.land === sunk[0])) + "|" + sunk.length + "|" + SHELF.indexOf(SHELF.find(q => q.land === sunk[sunk.length - 1])); if (!tides.has(id)) { tides.set(id, [...lands, ...sunk]); if (tides.size > 40) tides.delete(tides.keys().next().value); } return tides.get(id); };
const tide = () => { if (state.now) state.coast = withShelf(state.now, false); };
// Вдали от нынешнего берега Сибири и Аляски стоянок не знают, там земля без людей; севернее Яны около 7000 года до н. э. жили охотники (стоянка Жохово)
const lone = year => SHELF.filter(q => q.name === "-" && q.from <= year && year <= q.to).map(l => { const all = l.rings.map(r => r.map(([a, b]) => [a, -merc(b)])), rings = year < -7050 || l.rings[0][0][1] < 50 ? all : all.map(r => half(r, 0, 176, true)).filter(r => r.length > 2), at = [0, 1].map(i => rings.flat().map(p => p[i])); return { ...wildLand(EMPTY), raised: true, swap: true, empty: true, rings, path: pathOf(rings), box: [Math.min(...at[0]), Math.min(...at[1]), Math.max(...at[0]), Math.max(...at[1])] }; });
// SWAP: внутри рамки этот народ назван неверно: кусок его контура со скруглёнными углами отходит настоящему хозяину
const swapped = (l, year) => TRIBES.SWAP.filter(q => q[0] === l.key && q[1] <= year && year <= q[2]).flatMap(q => {
  const key = q[4] === "-" ? EMPTY : q[4]; if (q[3] === "*") return [{ ...wildLand(key), raised: true, swap: true, empty: q[4] === "-", box: l.box, area: l.area, rings: l.rings, path: l.path }];
  const [w, s, e, n] = q[3], x = (w + e) / 2, y = -(merc(s) + merc(n)) / 2, rx = (e - w) / 2 * 1.04, ry = (merc(n) - merc(s)) / 2 * 1.04, bend = v => Math.sign(v) * Math.abs(v) ** 0.3;
  const edge = Array.from({ length: 32 }, (_, i) => [x + rx * bend(Math.cos((i + 0.5) * Math.PI / 16)), y + ry * bend(Math.sin((i + 0.5) * Math.PI / 16))]), o = { ...wildLand(key), raised: true, swap: true, empty: q[4] === "-", box: [1e9, 1e9, -1e9, -1e9] };
  for (let r of l.rings) {
    edge.forEach(([a, b], i) => {
      const [c, d] = edge[(i + 1) % edge.length], f = p => (c - a) * (p[1] - b) - (d - b) * (p[0] - a), k = []; if (r.length < 3) return;
      for (let j = 0, u = f(r[0]); j < r.length; j++) { const p = r[j], t = r[(j + 1) % r.length], v = f(t); if (u >= 0) k.push(p); if (u >= 0 !== v >= 0) { const m = u / (u - v); k.push([p[0] + (t[0] - p[0]) * m, p[1] + (t[1] - p[1]) * m]); } u = v; }
      r = k;
    });
    if (r.length < 3) continue; o.rings.push(r);
    for (const [a, b] of r) { const z = o.box; if (a < z[0]) z[0] = a; if (b < z[1]) z[1] = b; if (a > z[2]) z[2] = a; if (b > z[3]) z[3] = b; }
  }
  if (!o.rings.length) return []; o.path = pathOf(o.rings); return [o];
});
// Суша на сетке 0,2°, чтобы быстро искать ближайшую воду
let dryGrid = null;
const landGrid = () => {
  if (dryGrid || !state.now) return dryGrid;
  const K = 5, w = 380 * K, h = 340 * K, cv = document.createElement("canvas"); cv.width = w; cv.height = h;
  const g = cv.getContext("2d", { willReadFrequently: true }); g.setTransform(K, 0, 0, K, 182 * K, 170 * K); g.lineWidth = 0.2;
  for (const l of state.now) { g.fill(l.path); g.stroke(l.path); }
  const data = g.getImageData(0, 0, w, h).data, round = [];
  for (let a = -6; a <= 6; a++) for (let b = -6; b <= 6; b++) { const d = Math.hypot(a, b); if (d && d <= 6) round.push([a, b, d]); }
  round.sort((a, b) => a[2] - b[2]);
  const land = (i, j) => i < 0 || j < 0 || i >= w || j >= h || data[(j * w + i) * 4 + 3] > 127;
  return dryGrid = (x, y) => { const i = Math.floor((x + 182) * K), j = Math.floor((y + 170) * K); if (!land(i, j)) return null; const q = round.find(([a, b]) => !land(i + a, j + b)); return q ? [x + q[0] / K * (1 + 2.5 / q[2]), y + q[1] / K * (1 + 2.5 / q[2])] : null; };
};
// В карте-источнике берег грубый: точки ближе 1,2° к воде сдвигаются в воду, лишнее обрежет настоящий берег
const shores = new Map();
const toShore = (base, lands) => {
  const water = landGrid(); if (!water || !lands.length) return lands; if (shores.has(base)) return shores.get(base);
  const out = lands.map(l => {
    const rings = l.rings.map(r => r.flatMap(([x, y], i) => {
      const [p, q] = r[(i + 1) % r.length], n = Math.min(400, Math.ceil(Math.hypot(p - x, q - y) / 0.4)) || 1, all = [water(x, y) ?? [x, y]];
      for (let k = 1; k < n; k++) { const m = water(x + (p - x) * k / n, y + (q - y) * k / n); if (m) all.push(m); }
      return all;
    }));
    return { ...l, rings, path: pathOf(rings), box: [l.box[0] - 2, l.box[1] - 2, l.box[2] + 2, l.box[3] + 2] };
  });
  shores.set(base, out); return out;
};
// Поправки к карте-источнику (MOVES и PARTS в tribes.js): кусок отдаётся другому народу или не рисуется
const half = (r, i, at, more) => r.flatMap((p, n) => { const q = r[(n + 1) % r.length], on = more ? p[i] >= at : p[i] <= at, next = more ? q[i] >= at : q[i] <= at, out = on ? [p] : []; if (on !== next) { const k = (at - p[i]) / (q[i] - p[i]); out.push([p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]); } return out; });
const amend = (lands, year) => {
  const on = q => q[1] <= year && year <= q[2], moves = TRIBES.MOVES.filter(on), cuts = TRIBES.PARTS.filter(on), gone = [];
  const out = lands.filter(l => !l.own || (l.from <= year && year <= l.to)).map(l => {
    if (l.own) return l; const mine = moves.filter(q => q[0] === "*" || q[0] === l.key), split = cuts.filter(q => q[0] === l.key); if (!mine.length && !split.length) return l;
    let rings = l.rings.filter(r => { const xs = r.map(p => p[0]), ys = r.map(p => p[1]), x = (Math.min(...xs) + Math.max(...xs)) / 2, y = unmerc(-(Math.min(...ys) + Math.max(...ys)) / 2), to = mine.find(q => q[3][0] <= x && x <= q[3][2] && q[3][1] <= y && y <= q[3][3]); if (to?.[4]) gone.push([to[4], r]); return !to; });
    for (const [, , , side, at, to] of split) { const i = side === "y" ? 1 : 0, line = i ? -merc(at) : at, more = side === "x"; if (to) for (const r of rings) { const p = half(r, i, line, more); if (p.length > 2) gone.push([to, p]); } rings = rings.map(r => half(r, i, line, !more)).filter(r => r.length > 2); }
    return rings.length === l.rings.length && !split.length ? l : { ...l, rings, path: pathOf(rings) };
  }).filter(l => l.rings.length);
  for (const q of TRIBES.OVER) if (on(q)) gone.push([q[0], q[3].map(([x, y]) => [x, -merc(y)])]);
  for (const [key, r] of gone) {
    let i = out.findIndex(l => l.key === key && !l.own), l = i < 0 ? wildLand(key) : out[i]; const xs = r.map(p => p[0]), ys = r.map(p => p[1]), rings = [...l.rings, r];
    l = { ...l, rings, path: pathOf(rings), box: [Math.min(l.box[0], ...xs), Math.min(l.box[1], ...ys), Math.max(l.box[2], ...xs), Math.max(l.box[3], ...ys)] }; if (i < 0) out.push(l); else out[i] = l;
  }
  return out;
};
// Граница земли из нескольких контуров: только там, где по одну сторону она, а по другую чужая
const sealed = new Map();
const seal = (all, base) => {
  const by = new Map(); for (const l of all) by.has(l.key) ? by.get(l.key).push(l) : by.set(l.key, [l]);
  for (const same of by.values()) {
    if (same.length === 1 && same[0].rings.length === 1) continue;
    // От года к году меняется мало: готовая граница берётся из памяти
    const id = same[0].key, sign = base + same.map(l => l.rings.length).join(), was = sealed.get(id);
    if (was?.sign === sign) { same.forEach((l, i) => { l.edge = was.edges[i]; }); continue; }
    const parts = same.flatMap(l => l.rings.map(r => ({ l, r, x0: Math.min(...r.map(p => p[0])), x1: Math.max(...r.map(p => p[0])), y0: Math.min(...r.map(p => p[1])), y1: Math.max(...r.map(p => p[1])) })));
    const mine = (parts, x, y) => { const near = parts.filter(p => x >= p.x0 && x <= p.x1 && y >= p.y0 && y <= p.y1), has = l => inUnion(near.filter(p => p.l === l).map(p => p.r), x, y); return same.some(has); };
    for (const l of same) {
      l.edge = new Path2D();
      for (const r of l.rings) {
        let open = false;
        r.forEach(([x, y], i) => {
          const [p, q] = r[(i + 1) % r.length], long = Math.hypot(p - x, q - y); if (!long) return;
          const x0 = Math.min(x, p) - 0.03, x1 = Math.max(x, p) + 0.03, y0 = Math.min(y, q) - 0.03, y1 = Math.max(y, q) + 0.03, near = parts.filter(t => t.x0 <= x1 && t.x1 >= x0 && t.y0 <= y1 && t.y1 >= y0);
          if (near.length < 2) { if (!open) l.edge.moveTo(x, y); l.edge.lineTo(p, q); open = true; return; }
          const n = Math.ceil(long / 0.3), a = (p - x) / n, b = (q - y) / n, u = -b * n / long * 0.02, v = a * n / long * 0.02;
          for (let k = 0; k < n; k++) {
            const m = x + a * (k + 0.5), o = y + b * (k + 0.5);
            if (mine(near, m + u, o + v) && mine(near, m - u, o - v)) { open = false; continue; }
            if (!open) l.edge.moveTo(x + a * k, y + b * k);
            l.edge.lineTo(x + a * (k + 1), y + b * (k + 1)); open = true;
          }
        });
      }
    }
    sealed.set(id, { sign, edges: same.map(l => l.edge) });
  }
  return all;
};
const layer = document.createElement("canvas"), bare = document.createElement("canvas"); let shoreMask = null;
const sheet = cv => { const g = cv.getContext("2d"); if (cv.width !== c.canvas.width || cv.height !== c.canvas.height) { cv.width = c.canvas.width; cv.height = c.canvas.height; } else { g.reset(); } g.setTransform(c.getTransform()); g.lineJoin = "round"; return g; };
const stamp = (g, cv, how) => { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); if (how) g.globalCompositeOperation = how; g.drawImage(cv, 0, 0); g.restore(); };
// Все племена года: снизу народы по точкам, сверху карта-источник
const composed = new Map();
const compose = (base, lands, year) => {
  const id = base + ":" + year + !!state.coast; if (composed.has(id)) return composed.get(id);
  lands = amend(toShore(base, lands), year);
  const drawn = lands.filter(l => { const t = l.own ? null : TRIBES.LIMITS[l.key]; return !t || (t[0] <= year && year <= t[1]) || (t[2] <= year && year <= t[3]); }).map(l => ({ ...l })), spots = cellsOf(year);
  // Прорезь в контуре источника, где по точкам живёт тот же народ, закрывается: иначе там чужой цвет и половина границы
  for (const l of drawn) {
    const own = spots.find(s => s.key === l.key); if (!own || l.rings.length < 2) continue;
    const kept = l.rings.filter(r => { const x = r.reduce((s, p) => s + p[0], 0) / r.length, y = r.reduce((s, p) => s + p[1], 0) / r.length; return !(inside([r], x, y) && !inUnion(l.rings, x, y) && inUnion(own.rings, x, y)); });
    if (kept.length < l.rings.length) { l.filled = l.rings.length - kept.length; l.rings = kept; l.path = pathOf(kept); }
  }
  const all = [...spots.flatMap(l => [l, ...swapped(l, year)]), ...drawn.flatMap(l => [l, ...swapped(l, year), ...(!l.own && RAISE.has(l.key) ? raised(l, year).flatMap(q => [q, ...swapped(q, year)]) : [])]), ...lone(year), ...iceOf(year)]; composed.set(id, all); if (composed.size > 40) composed.delete(composed.keys().next().value);
  return all;
};
const showTribes = () => {
  tide(); const { year } = state, base = baseOf(year); if (state.wildWant === year) return;
  // Пока карта года не загрузилась, остаётся прежняя: иначе мелькают одни точки без карты-источника
  const set = (from, l) => { state.wildYear = year; state.wildBase = from; state.tribes = from === null ? [] : compose(from ?? "", l, year); };
  state.wildWant = year; if (base === null) return set(null);
  fetchTribes(base).then(l => { if (state.wildWant !== year) return; set(base, l); labels(); draw(); }).catch(e => { console.warn("Племена не загрузились", e); if (state.wildWant === year) { set(undefined, []); state.wildWant = undefined; labels(); fresh(); } });
};
// Земля по точкам делится по близости, поэтому между державами народу доставались обрывки за морем и за чужой страной.
// Здесь видимая суша режется на связные куски: далёкий от места народа кусок отходит соседу, а без соседа остаётся без имени
const FAR = 300, trims = new Map(); let cut = null;
const trim = () => {
  const { tribes, base, coast } = state, ready = tribes.length && base && coast;
  if (ready && cut?.tribes === tribes && cut.base === base && cut.coast === coast) return; cut = null; if (!ready) return;
  // Соседние годы чаще всего одинаковы: тот же набор народов и та же карта держав
  const sign = state.shown + "|" + state.wildBase + "|" + shelfOf(state.year).map(l => SHELF.findIndex(q => q.land === l)) + "|" + tribes.map(l => l.key + l.rings.length + (l.spot || l.raised ? l.rings[0][0] : "")).join(), use = o => { cut = { ...o, tribes, base, coast, shares: new Map(tribes.map((l, i) => [l, o.lists[i]])), who: (l, x, y) => o.who(tribes.indexOf(l), l, x, y) }; };
  if (trims.has(sign)) return use(trims.get(sign));
  const K = 4, w = 380 * K, h = 322 * K, X = -182, Y = -172, map = () => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; const g = cv.getContext("2d", { willReadFrequently: true }); g.setTransform(K, 0, 0, K, -X * K, -Y * K); return g; };
  const g = map(), m = map(), cells = [], tone = i => "#" + ((i + 1) * 8 + 0x100000).toString(16);
  for (const l of tribes) for (const rings of l.spot ? l.rings.map(r => [r]) : [l.rings]) { g.fillStyle = tone(cells.length); g.fill(l.spot ? pathOf(rings) : l.path); cells.push({ l, rings }); }
  g.fillStyle = "#000"; for (const l of base) g.fill(l.path);
  m.lineWidth = 0.6; for (const l of coast) { m.fill(l.path); m.stroke(l.path); }
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "destination-in"; g.drawImage(m.canvas, 0, 0);
  const d = new Uint32Array(g.getImageData(0, 0, w, h).data.buffer), id = new Int16Array(w * h).fill(-1), part = new Int32Array(w * h).fill(-1), parts = [], stack = new Int32Array(w * h);
  for (let i = 0; i < d.length; i++) { const v = d[i]; if (v >>> 24 !== 255) continue; const n = ((v & 255) << 16 | v & 65280 | v >> 16 & 255) - 0x100000; if (n >= 8 && n % 8 === 0 && n / 8 <= cells.length) id[i] = n / 8 - 1; }
  // На стыках цвета смешаны: там хозяин ищется точно, иначе узкие полоски у границ держав остаются серыми
  const tiles = new Map(), tile = (x, y) => Math.floor(x / 5) * 1000 + Math.floor(y / 5);
  const boxOf = rings => { let a = 1e9, b = 1e9, p = -1e9, q = -1e9; for (const r of rings) for (const [x, y] of r) { if (x < a) a = x; if (x > p) p = x; if (y < b) b = y; if (y > q) q = y; } return [a, b, p, q]; };
  const lay = (item, [a, b, p, q]) => { for (let x = Math.floor(a / 5); x <= Math.floor(p / 5); x++) for (let y = Math.floor(b / 5); y <= Math.floor(q / 5); y++) { const n = x * 1000 + y; tiles.has(n) ? tiles.get(n).push(item) : tiles.set(n, [item]); } };
  const bounds = cells.map(q => boxOf(q.rings)); cells.forEach((q, i) => lay({ i, box: bounds[i], rings: q.rings }, bounds[i])); for (const l of base) lay({ i: -1, box: l.box, rings: l.rings }, l.box);
  for (let i = 0; i < d.length; i++) {
    if (d[i] >>> 24 !== 255 || !(d[i] & 0xFFFFFF)) continue; const x = (i % w + 0.5) / K + X, y = (Math.floor(i / w) + 0.5) / K + Y;
    // Смесь двух цветов на прямом крае может совпасть с цветом далёкого народа
    if (id[i] >= 0) { const q = bounds[id[i]]; if (x > q[0] - 0.3 && x < q[2] + 0.3 && y > q[1] - 0.3 && y < q[3] + 0.3) continue; id[i] = -1; }
    const hit = tiles.get(tile(x, y))?.findLast(q => x >= q.box[0] && x <= q.box[2] && y >= q.box[1] && y <= q.box[3] && inUnion(q.rings, x, y)); if (hit && hit.i >= 0) id[i] = hit.i;
  }
  const spots = TRIBES.SPOTS.filter(s => s.from <= state.wildYear && state.wildYear <= s.to).flatMap(s => s.at.map(([a, b]) => ({ name: s.name === "-" ? EMPTY : s.name, x: a < -169 ? a + 360 : a, y: -merc(b), km: 111.2 * Math.cos(b * RAD) })));
  for (const q of cells) if (q.l.spot) q.at = spots.find(o => o.name === q.l.key && inside(q.rings, o.x, o.y));
  for (let i = 0; i < id.length; i++) {
    if (id[i] < 0 || part[i] >= 0) continue;
    const q = cells[id[i]], me = parts.length, o = { cell: id[i], first: i, near: 1e9, size: 0, x0: w, x1: 0, y0: h, y1: 0, beside: new Map() }; let top = 0; parts.push(o); stack[top++] = i; part[i] = me;
    while (top) {
      const p = stack[--top], x = p % w, y = (p - x) / w; o.size++; if (x < o.x0) o.x0 = x; if (x > o.x1) o.x1 = x; if (y < o.y0) o.y0 = y; if (y > o.y1) o.y1 = y;
      if (q.at) o.near = Math.min(o.near, Math.hypot((x + 0.5) / K + X - q.at.x, (y + 0.5) / K + Y - q.at.y) * q.at.km);
      for (const t of [p - 1, p + 1, p - w, p + w]) if (id[t] === id[i]) { if (part[t] < 0) { part[t] = me; stack[top++] = t; } } else if (d[t] >>> 24 === 255 && !(d[t] & 0xFFFFFF)) o.state = true;
    }
  }
  // Случайная точка: на стыке двух цветов получился третий
  for (const o of parts) if (o.size < 4 && !inUnion(cells[o.cell].rings, (o.x0 + o.x1 + 1) / 2 / K + X, (o.y0 + o.y1 + 1) / 2 / K + Y) && !inUnion(cells[o.cell].rings, (o.first % w + 0.5) / K + X, (Math.floor(o.first / w) + 0.5) / K + Y)) o.noise = true;
  // Соседи: через линию границы шириной до двух точек, но не через державу и не через воду
  const open = v => v >>> 24 === 255 && (v & 0xFFFFFF) !== 0;
  for (let p = 0; p < part.length; p++) if (part[p] >= 0) for (const e of [1, w]) for (let n = 1; n < 4; n++) { const t = p + e * n; if (t >= part.length || !open(d[t])) break; const a = part[p], b = part[t]; if (b < 0) continue; if (a !== b) { parts[a].beside.set(b, (parts[a].beside.get(b) ?? 0) + 1); parts[b].beside.set(a, (parts[b].beside.get(a) ?? 0) + 1); } break; }
  for (const o of parts) { const { l } = cells[o.cell]; if (o.noise) continue; if (!l.spot || l.empty || o.near <= (o.y0 / K + Y < -75 ? 1100 : FAR)) o.owner = l.key; }
  // Мелкий обрывок (до 12 клеток), который по суше касается земли своего же народа, остаётся за ним: иначе сосед закрасит стык ступеньками
  for (let again = true; again;) {
    again = false;
    for (let p = 0; p < part.length; p++) {
      const o = part[p] < 0 ? null : parts[part[p]]; if (!o || o.owner || o.noise || o.size > 12) continue; const key = cells[o.cell].l.key;
      for (let b = -3; b <= 3 && !o.owner; b++) for (let a = -3; a <= 3; a++) { const t = p + b * w + a, m = p + Math.trunc(b / 2) * w + Math.trunc(a / 2), n = p + Math.round(b / 2) * w + Math.round(a / 2); if (t >= 0 && t < part.length && part[t] >= 0 && parts[part[t]].owner === key && cells[parts[part[t]].cell].l.key === key && open(d[m]) && open(d[n])) { o.owner = key; o.joined = again = true; break; } }
    }
  }
  // Остров без держав и соседей остаётся ближайшему народу
  const isles = () => { for (const o of parts) if (!o.owner && !o.noise && !o.state && o.near <= 600) o.owner = cells[o.cell].l.key; };
  for (let again = true; again;) {
    again = false; const add = [];
    for (const o of parts) if (!o.owner && !o.noise) { const sum = new Map(); for (const [b, n] of o.beside) { const who = parts[b].owner; if (who && who !== EMPTY && n > 1) sum.set(who, (sum.get(who) ?? 0) + n + (who === cells[o.cell].l.key ? 1e6 : 0)); } const best = [...sum].sort((a, b) => b[1] - a[1])[0]; if (best) add.push([o, best[0]]); }
    for (const [o, who] of add) { o.owner = who; again = true; }
  }
  isles();
  // Куски с запасом в две точки: точный край дают сами контуры
  // Запас не заходит на клетки того же контура, у которых другой хозяин
  const area = (list, whole, l) => {
    if (whole) { const p = new Path2D(); for (const i of list) { const o = parts[i]; p.rect((o.x0 - 2) / K + X, (o.y0 - 2) / K + Y, (o.x1 - o.x0 + 5) / K, (o.y1 - o.y0 + 5) / K); } return p; }
    const path = new Path2D(), on = new Set(list), x0 = Math.max(0, Math.min(...list.map(i => parts[i].x0)) - 2), x1 = Math.min(w - 1, Math.max(...list.map(i => parts[i].x1)) + 2), y0 = Math.max(0, Math.min(...list.map(i => parts[i].y0)) - 2), y1 = Math.min(h - 1, Math.max(...list.map(i => parts[i].y1)) + 2), wide = x1 - x0 + 1, bits = new Uint8Array(wide * (y1 - y0 + 1));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (on.has(part[y * w + x])) for (let b = Math.max(y0, y - 2); b <= Math.min(y1, y + 2); b++) bits.fill(1, (b - y0) * wide + Math.max(0, x - x0 - 2), (b - y0) * wide + Math.min(wide, x - x0 + 3));
    if (l) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const n = part[y * w + x]; if (n >= 0 && !on.has(n) && parts[n].owner && cells[parts[n].cell].l === l) bits[(y - y0) * wide + x - x0] = 0; }
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (bits[(y - y0) * wide + x - x0]) { const from = x; while (x <= x1 && bits[(y - y0) * wide + x - x0]) x++; path.rect(from / K + X, y / K + Y, (x - from) / K, 1 / K); }
    return path;
  };
  const of = new Map(tribes.map(l => [l, new Map()]));
  parts.forEach((o, i) => { const { l } = cells[o.cell]; if (!l.spot || o.noise) return; const by = of.get(l), who = o.owner ?? null; by.has(who) ? by.get(who).push(i) : by.set(who, [i]); });
  const lists = tribes.map(l => l.spot ? [...of.get(l)].filter(([who]) => who).map(([who, list]) => ({ who, clip: area(list, of.get(l).size === 1, l) })) : null), order = new Map(tribes.map((l, i) => [l, i])), at = cells.map(q => order.get(q.l));
  // Чья земля в точке: ближайшая клетка того же контура
  const who = (index, l, x, y) => {
    if (!l.spot) return l.key; const i = Math.floor((x - X) * K), j = Math.floor((y - Y) * K); let best = 9, name = null;
    for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const n = part[(j + b) * w + i + a]; if (n >= 0 && at[parts[n].cell] === index && a * a + b * b < best) { best = a * a + b * b; name = parts[n].owner ?? null; } }
    return name;
  };
  const made = { lists, who, parts: parts.map(o => ({ ...o, name: cells[o.cell].l.key, spot: !!cells[o.cell].l.spot, near: Math.round(o.near), beside: [...o.beside].map(([b, n]) => [cells[parts[b].cell].l.key, n]) })) }; use(made); trims.set(sign, made); if (trims.size > 30) trims.delete(trims.keys().next().value);
};
// Земля одного контура по кускам: каждому куску свой хозяин
const each = (g, l, paint) => { const list = cut?.shares.get(l); if (!list) { g.save(); paint(l.key); return g.restore(); } for (const o of list) { g.save(); g.clip(o.clip); paint(o.who); g.restore(); } };
const status = (text, again) => { $("status").hidden = !text; $("status").firstElementChild.textContent = text ?? ""; $("status").lastElementChild.hidden = !again; };
const wanted = () => snapOf(state.year);

let turn = 0, loadTimer = 0;
// Год границ виден, только когда он не совпадает с годом на экране
const showBase = (snap, lands) => { state.base = lands; state.shown = snap; state.hover = null; $("tip").hidden = true; status(null); fillCard(); settle(); };
const load = async () => {
  const mine = ++turn, snap = wanted(); clearTimeout(loadTimer); showTribes();
  if (state.shown === snap) return status(null);
  const ready = cache.get(snap + "|b");
  if (ready) { showBase(snap, ready); return ahead(); }
  loadTimer = setTimeout(async () => {
    status("Загружаю границы…");
    try { const lands = await fetchLands(snap); if (mine === turn) { showBase(snap, lands); ahead(); } }
    catch (e) { console.error(e); if (mine === turn) status("Границы не загрузились: проверьте интернет", true); }
  }, 150);
};
// Карта для следующего нажатия той же кнопки
const ahead = () => { const next = clampYear(fromLine(toLine(state.year) + state.step)); fetchLands(snapOf(next)).catch(() => {}); };
const loadCoast = () => fetchLands(2024).then(l => { state.now = l; tide(); state.wildWant = undefined; showTribes(); labels(); draw(); if (!relief.src) { relief.src = `maps/relief.webp?v=${STAMP}`; seabed.src = `maps/relief-sea.webp?v=${STAMP}`; } }).catch(() => {});

// Подробные границы: файл один на весь мир, нужен только при увеличении
const detail = async () => {
  if (view.k < 9 || state.shown === null) return;
  const snap = state.shown;
  if (!state.coastFine) fetchLands(2024, true).then(lands => { if (!state.coastFine) { state.coastFine = { lands }; fresh(); } }).catch(() => {});
  if (state.fine?.snap === snap) return;
  try { const lands = await fetchLands(snap, true); if (state.shown === snap && state.fine?.snap !== snap) { state.fine = { snap, lands }; labels(); fresh(); } } catch (e) { console.warn("Подробные границы не загрузились", e); }
};
const landsNow = () => state.fine?.snap === state.shown && view.k >= 9 ? state.fine.lands : state.base ?? [];

// ---------- Рисунок ----------
// Карта замкнута по кругу: за 169° з. д. начинается её следующий оборот. turnX — сдвиг оборота, с которым идёт работа сейчас
let turnX = 0;
// Края у карты нет: на широком экране мир повторяется
const wrapX = x => ((x + 169) % 360 + 360) % 360 - 169, BAND = new Path2D(); BAND.rect(-169.15, -200, 360.3, 400);
const turns = () => { const half = W / 2 / view.k, a = Math.floor((view.x - half + 169) / 360), b = Math.floor((view.x + half + 169) / 360), m = Math.floor((view.x + 169) / 360); return Array.from({ length: b - a + 1 }, (_, i) => a + i).sort((p, q) => Math.abs(p - m) - Math.abs(q - m)).map(i => i * 360); };
// ---------- Озёра, реки, горы (water.js) ----------
const iceNow = () => iceOf(state.year), flat = rings => rings.map(r => r.map(([a, b]) => [a < -169 ? a + 360 : a, -merc(b)]));
const shaped = q => { if (!q.path) { const rings = flat(q.rings), all = rings.flat(), xs = all.map(p => p[0]), ys = all.map(p => p[1]); Object.assign(q, { flat: rings, path: pathOf(rings), box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] }); } return q; };
// Озёр подо льдом ещё не было
let waters = null;
const watersNow = () => {
  if (waters?.year === state.year) return waters.list; const ice = iceNow();
  const list = WATER.LAKES.filter(q => q.from <= state.year && state.year <= q.to).map(shaped).filter(q => { const x = (q.box[0] + q.box[2]) / 2, y = (q.box[1] + q.box[3]) / 2; return q.kind === "melt" || !ice.some(l => inUnion(l.rings, x, y)); });
  waters = { year: state.year, list }; return list;
};
const wetAt = (a, b) => watersNow().findLast(q => a >= q.box[0] && a <= q.box[2] && b >= q.box[1] && b <= q.box[3] && inUnion(q.flat, a, b));
const RIVERS = [1, 2, 3, 4, 5].map(rank => { const p = new Path2D(); for (const [n, line] of WATER.RIVERS) if (n === rank) line.forEach(([a, b], i) => p[i ? "lineTo" : "moveTo"](a < -169 ? a + 360 : a, -merc(b))); return p; });
// Ледник Северной Америки и Скандинавии: рек под ним не видно
const NORTH = [[[4, -merc(57.5)], [11, -merc(56)], [22, -merc(57.5)], [30, -merc(58.9)], [38.5, -merc(60)], [42, -merc(63)], [42, -merc(68.5)], [32, -merc(72)], [16, -merc(71)], [4, -merc(63)]]],
  SALPA = [[[4, 58.7], [11, 58.6], [18, 59.2], [22.9, 59.9], [25.7, 61], [28.2, 61.1], [30, 62.6], [31, 65], [33, 67.5], [30, 70], [16, 71], [4, 63]].map(([a, b]) => [a, -merc(b)])],
  LAST_ICE = [[[6, 60.5], [13, 60.5], [18, 61], [22, 62], [26, 64], [28, 66.5], [24, 69.5], [16, 69.5], [6, 62.5]].map(([a, b]) => [a, -merc(b)])],
  northOf = y => y < -12000 ? NORTH : y < -9650 ? SALPA : y < -8500 ? LAST_ICE : null, sheets = new Map();
const bareOf = () => { const ice = [...iceNow().map(l => l.path), ...[northOf(state.year)].filter(Boolean).map(n => sheets.get(n) ?? sheets.set(n, pathOf(n)).get(n))]; return ice.map(p => { if (!sheets.has(p)) { const q = new Path2D(); q.rect(-200, -200, 420, 400); q.addPath(p); sheets.set(p, q); } return sheets.get(p); }); };
const bedsNow = () => WATER.BEDS.filter(q => q.from <= state.year && state.year <= q.to).map(q => { if (!q.path) { q.path = new Path2D(); q.line.forEach(([a, b], i) => q.path[i ? "lineTo" : "moveTo"](a, -merc(b))); } return q; });
// Подпись озера стоит на самой широкой полосе воды
const heart = q => { if (!q.heart) { let best = [-1]; const [x0, y0, x1, y1] = q.box, n = 40; for (let j = 1; j < 12; j++) { const y = y0 + (y1 - y0) * j / 12; let run = 0; for (let i = 0; i <= n + 1; i++) { const x = x0 + (x1 - x0) * i / n; if (i <= n && inUnion(q.flat, x, y)) run++; else { if (run - Math.abs(j - 6) * 0.2 > best[0]) best = [run - Math.abs(j - 6) * 0.2, x - (x1 - x0) / n * (run + 1) / 2, y, run / n * (x1 - x0)]; run = 0; } } } q.heart = best; } return q.heart; };
const relief = new Image(), seabed = new Image(); let hills = 0; relief.onload = () => { hills |= 1; fresh(); }; seabed.onload = () => { hills |= 2; fresh(); };
// У суши, которую потом затопило море, рельеф свой: он виден, пока её не залило
let shelfClip = null; const dryBed = () => { const key = shelfOf(state.year).map(l => l.path), same = shelfClip && shelfClip.key.length === key.length && key.every((p, i) => p === shelfClip.key[i]); if (!same) { const path = new Path2D(); key.forEach(p => path.addPath(p)); shelfClip = { key, path }; } return shelfClip.path; };
// Рельеф ложится дважды: на земли народов до стран и поверх всего, поэтому под странами он вдвое бледнее
const slopes = (g, k, more = 1) => {
  const alpha = more * (k < 25 ? 0.32 : Math.max(0.16, 0.32 - (k - 25) / 300)), lay = im => { g.globalAlpha = alpha; g.drawImage(im, -169, -139.5866, 360, 211.111); g.globalAlpha = 1; };
  if (hills & 1) lay(relief);
  if (hills & 2 && state.year < -5050) { g.save(); g.clip(dryBed()); lay(seabed); g.restore(); }
};
// В древности стран нет и земля почти белая: рельеф там заметнее
const bareSlopes = (g, k) => slopes(g, k, 1 + 1.1 * Math.min(1, Math.max(0, (-3000 - state.year) / 3000)));
const nature = (g, k) => {
  slopes(g, k); g.save(); for (const p of bareOf()) g.clip(p, "evenodd");
  g.lineCap = "round"; g.strokeStyle = "#93B3C7"; RIVERS.forEach((p, i) => { if (k < [0, 5, 9, 14, 20][i]) return; g.lineWidth = Math.max(0.6, (k < 9 ? 1.1 : k < 30 ? 1.6 : 2.2) - i * 0.25) / k; g.stroke(p); });
  for (const q of bedsNow()) if (k >= [0, 5, 9, 14, 20][q.rank - 1]) { g.lineWidth = Math.max(0.6, (k < 9 ? 1.1 : k < 30 ? 1.6 : 2.2) - (q.rank - 1) * 0.25) / k; g.stroke(q.path); }
  g.restore();
};
const inTurn = (s, fn) => { const was = turnX; turnX = s; try { return fn(); } finally { turnX = was; } };
// Рисунок одного оборота не заходит на соседний
const spin = (g, s, alone, fn) => inTurn(s, () => { if (alone && !s) return fn(); g.save(); g.translate(s, 0); if (!alone) g.clip(BAND); fn(); g.restore(); });
const toScreen = (x, y) => [W / 2 + (x + turnX - view.x) * view.k, H / 2 + (y - view.y) * view.k];
const toMap = (x, y) => [view.x - turnX + (x - W / 2) / view.k, view.y + (y - H / 2) / view.k];
const geo = (lon, lat) => toScreen(lon < -169 ? lon + 360 : lon, -merc(lat));
const letters = (o, size) => o.tribe ? (isCulture(o.key) ? "" : "italic ") + sans(size, 500) : sans(size);
const sans = (size, weight = 600) => `${weight} ${size}px system-ui, sans-serif`;
const seen = l => { const [a, b] = toScreen(l.box[0], l.box[1]), [p, q] = toScreen(l.box[2], l.box[3]); return p > 0 && q > 0 && a < W && b < H; };

// Названия: каждое на самой широкой свободной полосе своей земли
// Названия тоже считаются порциями: yield между землями
let lettering = 0;
const labels = () => { lettering++; for (const _ of naming()); };
const naming = function* () {
  trim(); const o = { out: [], taken: null, named: new Set() };
  for (const s of turns()) { o.named = new Set(); const it = names(o); while (!inTurn(s, () => it.next().done)) yield; }
  state.labels = o.out;
};
const names = function* (o) {
  const { out } = o, mine = new Set(), area = $("stage").getBoundingClientRect();
  // Названия не прячутся под кнопками и карточкой года
  const taken = o.taken ??= [$("card"), $("zoom"), ...(state.place || state.land ? [$("place")] : []), ...$("legend").children].map(n => n.getBoundingClientRect()).filter(b => b.width).map(b => [b.left - area.left - 4, b.top - area.top - 4, b.width + 8, b.height + 8]);
  const free = (x, y, w, h) => x > 6 && x + w < W - 6 && y > 4 && y + h < H - 4 && !taken.some(t => x < t[0] + t[2] && x + w > t[0] && y < t[1] + t[3] && y + h > t[1]);
  const put = q => { const [a, b] = toMap(q.x, q.y); out.push({ ...q, at: [a + turnX, b] }); };
  c.textBaseline = "middle";
  // Имя непризнанной республики: на самой широкой строке контура, если помещается
  for (const h of heldNow()) if (h.name) {
    const text = h.name.replace(/^.*\((.+)\)$/, "$1"), words = text.split(" "), half = Math.ceil(words.length / 2), forms = [[text], ...(words.length > 1 ? [[words.slice(0, half).join(" "), words.slice(half).join(" ")]] : [])];
    const pts = h.rings.map(r => r.map(q => toScreen(...q))), ys = pts.flat().map(q => q[1]), low = Math.min(...ys), high = Math.max(...ys), spans = [];
    if (high < 0 || low > H) continue;
    for (let i = 1; i < 12; i++) { const y = low + (high - low) * i / 12, xs = pts.flatMap(r => r.flatMap(([ax, ay], n) => { const [bx, by] = r[(n + 1) % r.length]; return (ay > y) !== (by > y) ? [ax + (y - ay) / (by - ay) * (bx - ax)] : []; })).sort((a, b) => a - b); for (let n = 0; n + 1 < xs.length; n += 2) spans.push([xs[n], xs[n + 1], y]); }
    spans.sort((a, b) => b[1] - b[0] - a[1] + a[0]); let done = false;
    for (const size of [15, 13, 11]) for (const lines of done ? [] : forms) {
      c.font = letters({ key: text }, size); const w = Math.max(...lines.map(q => c.measureText(q).width)), t = size * 1.15 * lines.length; if (high - low < t * 1.3) continue;
      const s = spans.find(([a, b, y]) => b - a > w + 4 && free((a + b - w) / 2 - 3, y - t / 2 - 2, w + 6, t + 4)); if (!s) continue;
      const x = (s[0] + s[1]) / 2; done = true; put({ kind: "land", key: text, lines, size, x, y: s[2], w, t }); taken.push([x - w / 2 - 3, s[2] - t / 2 - 2, w + 6, t + 4]); break;
    }
  }
  const ROW = 5, rows = Math.ceil(H / ROW);
  const held = Array.from({ length: rows }, () => []), named = new Set(), dry = Array.from({ length: rows }, () => []);
  if (state.tribes.length) {
    for (const l of state.coast ?? []) if (seen(l)) {
      yield; const cross = Array.from({ length: rows }, () => []);
      for (const r of l.rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
        const [ax, ay] = toScreen(...r[i]), [bx, by] = toScreen(...r[j]); if (ay === by) continue;
        for (let q = Math.max(0, Math.ceil(Math.min(ay, by) / ROW)), e = Math.min(rows - 1, Math.ceil(Math.max(ay, by) / ROW) - 1); q <= e; q++) cross[q].push(ax + (q * ROW - ay) / (by - ay) * (bx - ax));
      }
      cross.forEach((xs, q) => { xs.sort((a, b) => a - b); for (let i = 0; i + 1 < xs.length; i += 2) dry[q].push([xs[i], xs[i + 1]]); });
    }
    // Страны стоят вплотную: их отрезки сливаются
    dry.forEach((all, q) => { const out = []; for (const [a, b] of all.sort((a, b) => a[0] - b[0])) { const last = out[out.length - 1]; if (last && a - last[1] < 3) last[1] = Math.max(last[1], b); else out.push([a, b]); } dry[q] = out; });
  }
  // Полосы страны по строкам экрана: название нижней страны не ложится на ту, что нарисована сверху
  const strips = new Map(), stripsOf = l => {
    let o = strips.get(l); if (o) return o; const cross = Array.from({ length: rows }, () => []);
    for (const r of l.rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [ax, ay] = toScreen(...r[i]), [bx, by] = toScreen(...r[j]); if (ay === by) continue; for (let q = Math.max(0, Math.ceil(Math.min(ay, by) / ROW)), e = Math.min(rows - 1, Math.ceil(Math.max(ay, by) / ROW) - 1); q <= e; q++) cross[q].push(ax + (q * ROW - ay) / (by - ay) * (bx - ax)); }
    o = cross.map(xs => { xs.sort((a, b) => a - b); const s = []; for (let i = 0; i + 1 < xs.length; i += 2) s.push([xs[i], xs[i + 1]]); return s; }); strips.set(l, o); return o;
  };
  const stack = landsNow().filter(seen), pools = watersNow().filter(q => q.kind === "sea" || (q.box[2] - q.box[0]) * view.k > 12).map(q => ({ box: q.box, rings: q.flat })).filter(seen);
  for (const l of [...landsNow(), ...state.tribes.slice().reverse()]) {
    if ((!l.known && !state.tribes.length) || !seen(l) || (l.box[2] - l.box[0]) * view.k < 22) continue;
    if (l.tribe && named.has(l.key) && !l.swap) continue;
    yield;
    const cross = Array.from({ length: rows }, () => []);
    for (const [p, q] of l.segs ?? l.rings.flatMap(r => r.map((p, i) => [p, r[(i || r.length) - 1]]))) {
      const [ax, ay] = toScreen(...p), [bx, by] = toScreen(...q); if (ay === by) continue;
      const a = Math.max(0, Math.ceil(Math.min(ay, by) / ROW)), b = Math.min(rows - 1, Math.ceil(Math.max(ay, by) / ROW) - 1);
      for (let r = a; r <= b; r++) cross[r].push([ax + (r * ROW - ay) / (by - ay) * (bx - ax), ay > by ? 1 : -1]);
    }
    const above = [...(l.tribe ? [] : stack.slice(stack.indexOf(l) + 1)), ...pools].filter(u => u.box[0] < l.box[2] && u.box[2] > l.box[0] && u.box[1] < l.box[3] && u.box[3] > l.box[1]).map(stripsOf);
    const runs = [], line = [], own = [];
    cross.forEach((all, r) => { let n = 0; const xs = all.sort((a, b) => a[0] - b[0]).filter(q => { const was = n; n += q[1]; return !l.tribe || !was !== !n; }).map(q => q[0]); line[r] = []; for (let i = 0; i + 1 < xs.length; i += 2) {
      let bits = [[Math.max(xs[i], 4), Math.min(xs[i + 1], W - 4)]];
      // Название племени стоит только там, где его земля не закрыта державой
      if (l.tribe) bits = bits.flatMap(([a, b]) => dry[r].map(([p, q]) => [Math.max(a, p), Math.min(b, q)]).filter(s => s[1] > s[0]));
      for (const s of above) for (const [p, q] of s[r]) bits = bits.flatMap(([a, b]) => [[a, Math.min(b, p)], [Math.max(a, q), b]].filter(s => s[1] > s[0]));
      if (l.tribe) for (const [p, q] of held[r]) bits = bits.flatMap(([a, b]) => [[a, Math.min(b, p)], [Math.max(a, q), b]].filter(s => s[1] > s[0]));
      // Точное имя без места для подписи не мешает подписать общее
      if (l.raised && !l.swap) own.push([r, [xs[i], xs[i + 1]]]); else held[r].push([xs[i], xs[i + 1]]);
      if (l.spot && cut) bits = bits.filter(([a, b]) => cut.who(l, ...toMap((a + b) / 2, r * ROW)) === l.key);
      for (const [a, b] of bits) if (b - a > 20) { line[r].push([a, b]); runs.push([a, b, r * ROW]); }
    } });
    if (!runs.length || !l.known || l.empty || o.named.has(l.key) || (l.tribe && named.has(l.key))) continue;
    const fits = (x, y, w) => (line[Math.round(y / ROW)] ?? []).some(r => r[0] <= x - w / 2 && r[1] >= x + w / 2);
    const mid = runs.reduce((s, r) => s + r[2] * (r[1] - r[0]), 0) / runs.reduce((s, r) => s + r[1] - r[0], 0);
    let done = null;
    // Длинная подпись не влезла — пробуем короткую
    for (const text of l.tribe ? [shown(l.key), l.key].filter(Boolean) : [called(l.key)]) {
    const words = text.split(" "), forms = [[text]];
    if (words.length > 1) { let best = 1, gap = 1e9; for (let i = 1; i < words.length; i++) { const g = Math.abs(words.slice(0, i).join(" ").length - words.slice(i).join(" ").length); if (g < gap) { gap = g; best = i; } } forms.push([words.slice(0, best).join(" "), words.slice(best).join(" ")]); }
    for (const size of l.tribe ? [20, 17, 15, 13, 11, 10] : [20, 17, 15, 13, 11]) {
      for (const lines of forms) {
        c.font = letters(l, size); const w = Math.max(...lines.map(t => c.measureText(t).width)), t = size * 1.15 * lines.length; let top = -1e9;
        for (const [a, b, y] of runs) {
          // Крупные буквы только там, где вокруг них просторно
          if (b - a < w * (size > 15 ? 1.5 : 1) + 4) continue;
          for (const f of [0.5, 0.25, 0.75, 0, 1]) {
            const x = a + w / 2 + 2 + (b - a - w - 4) * f, score = Math.min(b - a, w * 2.4) - Math.abs(y - mid) * 0.6 - Math.abs(f - 0.5) * 20;
            if (score <= top || !free(x - w / 2 - 3, y - t / 2 - 2, w + 6, t + 4) || !fits(x, y - t / 2 + 2, w * 0.85) || !fits(x, y + t / 2 - 2, w * 0.85)) continue;
            top = score; done = { kind: "land", tribe: l.tribe, key: l.key, lines, size, x, y, w, t };
          }
        }
        if (done) break;
      }
      if (done) break;
    }
    if (done) break;
    }
    if (done) { for (const [r, q] of own) held[r].push(q); named.add(l.key); mine.add(l.key); put(done); taken.push([done.x - done.w / 2 - 3, done.y - done.t / 2 - 2, done.w + 6, done.t + 4]); }
  }
  // Места с карточкой видны при любом увеличении; без свободного места и на мелкой карте в телефоне остаётся одна точка
  c.font = sans(13, 600);
  const dots = PLACES.filter(p => state.year >= p.from && state.year <= p.to).map(p => [p, ...geo(...p.at)]).filter(([, x, y]) => x >= 0 && x <= W && y >= 0 && y <= H);
  for (const [, x, y] of dots) taken.push([x - 8, y - 8, 16, 16]);
  for (const [p, x, y] of dots) {
    const w = c.measureText(p.name).width, side = view.k < 2.5 ? undefined : [x + 10, x - 10 - w].find(q => free(q, y - 9, w, 18));
    if (side !== undefined) taken.push([side - 2, y - 9, w + 4, 18]);
    put({ kind: "place", place: p, text: side === undefined ? "" : p.name, x, y, w, dx: (side ?? x) - x });
  }
  if (view.k >= 9) {
    let left = Math.round(W * H / 22000); c.font = sans(12, 500);
    for (const [lon, lat, names] of CITIES) {
      const name = names.findLast(n => n[0] <= state.year)?.[1]; if (!name || !left || PLACES.some(p => p.name === name && state.year >= p.from && state.year <= p.to)) continue;
      const [x, y] = geo(lon, lat); if (!free(x - 4, y - 4, 8, 8)) continue;
      const w = c.measureText(name).width, side = [x + 6, x - 6 - w].find(q => free(q, y - 8, w, 16)); if (side === undefined) continue;
      left--; taken.push([side - 2, y - 8, w + 4, 16], [x - 5, y - 5, 10, 10]); put({ kind: "city", text: name, x, y, dx: side - x });
    }
  }
  c.font = sans(13, 500);
  for (const key of mine) o.named.add(key);
  const sunk = shelfOf(state.year), onShelf = (x, y) => { const [m, b] = toMap(x, y), a = wrapX(m); return sunk.some(l => a >= l.box[0] && a <= l.box[2] && b >= l.box[1] && b <= l.box[3] && inUnion(l.rings, a, b)); };
  for (const [name, lon, lat, from, to, zoom] of SUNK) {
    if (state.year < from || state.year > to || view.k < zoom || o.named.has(name)) continue;
    const size = view.k < zoom * 2 ? 13 : 15; c.font = letters({ tribe: true, key: name }, size); const [x, y] = geo(lon, lat), w = c.measureText(name).width, t = size * 1.15;
    if ([-1, 0, 1].every(i => onShelf(x + i * w / 2, y)) && free(x - w / 2 - 3, y - t / 2 - 2, w + 6, t + 4)) { taken.push([x - w / 2 - 3, y - t / 2 - 2, w + 6, t + 4]); put({ kind: "land", tribe: true, key: name, lines: [name], size, x, y, w, t }); o.named.add(name); }
  }
  c.font = sans(13, 500);
  for (const [name, lon, lat, from] of SEAS) {
    if (view.k < from) continue;
    const [x, y] = geo(lon, lat), lines = name.split(" "), w = Math.max(...lines.map(t => c.measureText(t).width)), t = lines.length * 15;
    if (sunk.length && [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]].some(([i, j]) => onShelf(x + i * w / 2, y + j * t / 2))) continue;
    if (free(x - w / 2, y - t / 2, w, t)) { taken.push([x - w / 2, y - t / 2, w, t]); put({ kind: "sea", lines, x, y }); }
  }
  // Озёра, реки и горы подписаны там, где осталось место
  const write = (kind, name, x, y, dy = 0) => { const w = c.measureText(name).width; if (!free(x - w / 2 - 3, y + dy - 8, w + 6, 16)) return; taken.push([x - w / 2 - 3, y + dy - 8, w + 6, 16]); put({ kind, text: name, x, y: y + dy }); };
  const ice = iceNow(), buried = (lon, lat) => ice.some(l => inUnion(l.rings, lon, -merc(lat))) || inUnion(northOf(state.year) ?? [], lon, -merc(lat));
  c.font = "italic " + sans(12, 500);
  for (const q of watersNow()) if ((q.kind === "lake" || q.kind === "melt") && seen(q)) { const [x0, y0] = toScreen(q.box[0], q.box[1]), [x1, y1] = toScreen(q.box[2], q.box[3]); if (Math.max(x1 - x0, y1 - y0) > 34 && x1 - x0 > c.measureText(q.name).width * 0.4) write("lake", q.name, ...(q.kind === "melt" ? toScreen(heart(q)[1], heart(q)[2]) : [(x0 + x1) / 2, (y0 + y1) / 2])); }
  for (const [name, lon, lat, from] of WATER.PEAKS) if (view.k >= from && !wetAt(lon, -merc(lat))) write("peak", name, ...geo(lon, lat));
  for (const [name, lon, lat, from, since = -Infinity, until = Infinity] of WATER.STREAMS) if (view.k >= from && since <= state.year && state.year <= until && !buried(lon, lat) && !wetAt(lon, -merc(lat))) write("lake", name, ...geo(lon, lat), 9);
};

const isToday = () => state.year === LAST;

// Цена контура в точках: по ней рисунок делится на порции
const weigh = l => l.weight ??= l.rings.reduce((s, r) => s + r.length, 20);
// Серый, голубой и бирюзовый в бледном виде сливались с морем: для них свои оттенки
// Точных границ у народов не было, поэтому соседние цвета переходят один в другой: лист уменьшается вдвое несколько раз и растягивается обратно
const small = Array.from({ length: 6 }, () => document.createElement("canvas"));
const soften = (g, times, how = "source-over") => {
  let from = g.canvas; const { width: w, height: h } = from;
  for (let i = 0; i < times; i++) { const cv = small[i], q = cv.getContext("2d"), a = Math.ceil(w / 2 ** (i + 1)), b = Math.ceil(h / 2 ** (i + 1)); if (cv.width !== a || cv.height !== b) { cv.width = a; cv.height = b; } else q.clearRect(0, 0, a, b); q.drawImage(from, 0, 0, i ? from.width / 2 : w / 2, i ? from.height / 2 : h / 2); from = cv; }
  for (let i = times - 2; i >= 0; i--) { const cv = small[i], q = cv.getContext("2d"); q.clearRect(0, 0, cv.width, cv.height); q.drawImage(from, 0, 0, from.width * 2, from.height * 2); from = cv; }
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = how; g.drawImage(from, 0, 0, from.width * 2, from.height * 2); g.restore();
};
const scene = function* () {
  const dpr = devicePixelRatio || 1, { k } = view, plain = () => c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.reset(); plain(); c.fillStyle = SEA; c.fillRect(0, 0, W, H);
  const rounds = turns(), alone = rounds.length === 1, at = (g, s, fn) => spin(g, s, alone, fn), pick = list => rounds.flatMap(s => inTurn(s, () => list.filter(seen)).map(l => [s, l]));
  c.setTransform(dpr * k, 0, 0, dpr * k, dpr * (W / 2 - view.x * k), dpr * (H / 2 - view.y * k));
  c.lineJoin = "round";
  const coast = view.k >= 9 && state.coastFine ? withShelf(state.coastFine.lands, true) : state.coast ?? [];
  const lands = pick(landsNow()), near = lands.map(q => q[1]), tribes = pick(state.tribes), shore = pick(coast);
  // Белая кромка берега у племён, как у держав: линия шире суши, середину закроет заливка
  if (tribes.length) { c.strokeStyle = WHITE; c.lineWidth = 3.4 / k; for (const [s, l] of shore) { at(c, s, () => c.stroke(l.path)); yield weigh(l); } }
  c.fillStyle = c.strokeStyle = LAND; c.lineWidth = 1 / k;
  for (const [s, l] of shore) { at(c, s, () => { c.fill(l.path); c.stroke(l.path); }); yield weigh(l) * 1.5; }
  const wild = tribes.length && coast.length;
  if (wild) {
    // Берег с обводкой: она закрывает щели между контурами соседних стран
    const m = sheet(shoreMask), g = sheet(layer); m.lineWidth = 1.2 / k;
    for (const [s, l] of shore) { at(m, s, () => { m.fill(l.path); m.stroke(l.path); }); yield weigh(l) * 1.5; }
    // Край пустой земли размыт шире, чем границы народов: где кончались последние стоянки, точно не известно
    const none = tribes.some(q => q[1].key === EMPTY) ? sheet(bare) : null, blur = (k < 5 ? 2 : k < 12 ? 3 : 4) + Math.round(Math.log2(dpr)); if (none) none.fillStyle = LAND;
    for (const [s, l] of tribes) {
      at(g, s, () => each(g, l, who => { g.fillStyle = tint(who); g.fill(l.path); }));
      if (none) at(none, s, () => each(none, l, who => { none.globalCompositeOperation = who === EMPTY ? "source-over" : "destination-out"; none.fill(l.path); }));
      yield (weigh(l) + 400 * (cut?.shares.get(l)?.length ?? 1)) * (none ? 2 : 1);
    }
    soften(g, blur); yield 2000;
    if (none) { soften(none, Math.min(blur + (k < 4 ? 1 : 2), small.length), "copy"); stamp(g, bare); yield 2000; }
    stamp(g, shoreMask, "destination-in"); stamp(c, layer); yield 3000;
  }
  if (coast.length) for (const s of rounds) at(c, s, () => bareSlopes(c, k));
  for (const [, , who, box] of claims()) { // земля племён, которую страна уже считала своей
    const land = coast.find(l => l.key === who), colour = (state.base ?? []).find(l => l.key === who)?.colour; if (!wild || !land || !colour) continue;
    for (const s of rounds) at(c, s, () => {
    c.save(); c.beginPath(); c.rect(box[0], -merc(box[3]), box[2] - box[0], merc(box[3]) - merc(box[1])); c.clip(); c.clip(land.path); plain(); c.strokeStyle = colour; c.lineWidth = 2.6; c.beginPath();
    const shift = toScreen(0, 0), from = ((shift[0] + shift[1]) % 8 + 8) % 8 - 8; for (let x = from; x < W + H; x += 8) { c.moveTo(x, 0); c.lineTo(x - H, H); }
    c.stroke(); c.restore(); }); yield 1500;
  }
  // Контуры соседей местами заходят друг на друга: видна только граница той страны, что лежит сверху
  c.strokeStyle = WHITE; c.lineWidth = (k < 9 ? 0.8 : 1.3) / k;
  for (const [s, l] of lands) { at(c, s, () => { c.fillStyle = l.colour; c.fill(l.path); c.stroke(l.edge ?? l.path); }); yield weigh(l) * 1.5; }
  const tone = Object.fromEntries([...(state.base ?? []), ...near].map(l => [l.key, l.colour]));
  const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), strong = (c, own) => { const p = rgb(c), q = rgb(own); return Math.hypot(...p.map((v, i) => v - q[i])) < 50 ? `rgb(${p.map(v => Math.round(v * 0.8))})` : c; }; // близкие цвета: полосы темнее
  for (const h of heldNow()) {
    const land = (h.trim ? near : state.base ?? []).find(l => l.key === h.owner), own = tone[h.owner] ?? "#F1F1EF"; if (!h.by || h.trim && !land) continue;
    for (const s of rounds) at(c, s, () => {
    c.save(); if ((h.name || h.trim) && land) c.clip(land.path); c.fillStyle = own; c.fill(h.path); c.clip(h.path); plain();
    c.strokeStyle = !tone[h.by] || tone[h.by] === own ? h.name || h.trim ? "#4A4A4A55" : "#5C5C5C" : strong(tone[h.by], own); c.lineWidth = 3; c.beginPath();
    const shift = toScreen(0, 0), from = ((shift[0] + shift[1]) % 7 + 7) % 7 - 7;
    for (let x = from; x < W + H; x += 7) { c.moveTo(x, 0); c.lineTo(x - H, H); }
    c.stroke(); c.restore(); }); yield 1500;
  }
  c.strokeStyle = WHITE; c.lineWidth = (k < 9 ? 0.8 : 1.3) / k;
  for (const h of heldNow()) { for (const s of rounds) at(c, s, () => { c.save(); c.clip(h.path); for (const l of new Set(near)) if (l.key === h.owner || l.key === h.by) c.stroke(l.edge ?? l.path); c.restore(); }); yield 1500; }
  if (!coast.length && !lands.length) return;
  for (const s of rounds) { at(c, s, () => nature(c, k)); yield 4000; }
  for (const [s, q] of pick(watersNow())) { if ((q.box[2] - q.box[0]) * k < 2) continue; at(c, s, () => { c.fillStyle = q.kind === "dry" ? "#F0EADB" : SEA; c.fill(q.path); c.strokeStyle = q.kind === "sea" ? WHITE : q.kind === "dry" ? "#F0EADB" : "#93B3C7"; c.lineWidth = (q.kind === "sea" ? (k < 9 ? 0.6 : 1.4) : 0.7) / k; c.stroke(q.path); }); yield weigh(q); }
};
// Обводка земли под указателем: на своём прозрачном листе, сама карта не перерисовывается
const mark = () => {
  const dpr = devicePixelRatio || 1, { k } = view, key = state.hover ?? state.land, rounds = turns();
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, c.canvas.width, c.canvas.height);
  c.setTransform(dpr * k, 0, 0, dpr * k, dpr * (W / 2 - view.x * k), dpr * (H / 2 - view.y * k)); c.lineJoin = "round";
  for (const s of rounds) spin(c, s, rounds.length === 1, () => {
  const lands = landsNow().filter(seen), over = lands.filter(l => l.key === key);
  c.strokeStyle = INK; c.lineWidth = 1.8 / k;
  for (const l of over) c.stroke(l.edge ?? l.path);
  // Где сверху лежит сосед, обводка идёт по его краю, а не под ним
  const last = over[over.length - 1], above = last ? lands.slice(lands.indexOf(last) + 1).filter(l => over.some(o => l.box[0] <= o.box[2] && l.box[2] >= o.box[0] && l.box[1] <= o.box[3] && l.box[3] >= o.box[1])) : [];
  if (!above.length) return;
  c.lineWidth = 3.6 / k; for (const o of over) { c.save(); c.clip(o.path); for (const l of above) c.stroke(l.edge ?? l.path); c.restore(); }
  c.save(); c.globalCompositeOperation = "destination-out"; for (const l of above) c.fill(l.path); c.restore();
  });
};
// Карта рисуется один раз с запасом по краям (PAD), а при движении сдвигается и растягивается готовый рисунок.
// Новый рисунок готовится за сценой порциями, по нескольку миллисекунд на кадр, и подменяет старый целиком: движение не замирает.
// Если запаса не хватило, под рисунком видна общая карта мира (globe), не такая чёткая
const PAD = 0.25, leaf = () => { const cv = document.createElement("canvas"); return { cv, g: cv.getContext("2d", { alpha: false }), shore: document.createElement("canvas") }; };
const top = document.createElement("canvas"), topG = top.getContext("2d"), globe = leaf();
let shot = leaf(), spare = leaf(), job = null, crisp = true, portion = 3000, before = 0, marked = null, last = null;
const within = (o, g, fn) => { const main = c, w = W, h = H, was = { ...view }, mask = shoreMask; c = g; W = o.W; H = o.H; shoreMask = o.shore; Object.assign(view, o.view); try { return fn(); } finally { c = main; W = w; H = h; shoreMask = mask; Object.assign(view, was); } };
const same = (a, b) => a?.length === b.length && b.every((v, i) => v === a[i]);
const size = (cv, w, h) => { if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } };
const begin = (o, at, wide, high, facts) => { const dpr = devicePixelRatio || 1; size(o.cv, wide, high); Object.assign(o, { W: wide / dpr, H: high / dpr }, facts, { view: at }); return { o, steps: scene() }; };
// Одна порция; true, когда рисунок готов
const work = (j, points) => within(j.o, j.o.g, () => { while (points > 0) { const n = j.steps.next(); if (n.done) return true; points -= n.value + 150; } return false; });
const render = () => {
  const dpr = devicePixelRatio || 1, px = Math.ceil(canvas.width * PAD), py = Math.ceil(canvas.height * PAD), wide = canvas.width + px * 2, high = canvas.height + py * 2, data = [state.base, state.tribes, cut, state.coast, HELD.map(h => +(h.from <= state.year && state.year <= h.to)).join(""), canvas.width, canvas.height, dpr, watersNow(), hills];
  const look = [...data, landsNow(), view.k >= 9 ? state.coastFine : null, view.x, view.y, view.k], now = performance.now(), gap = now - before, frameOf = { data, W: W + px * 2 / dpr, H: H + py * 2 / dpr }; before = now;
  // Сколько запаса осталось по краям, в долях PAD: меньше нуля — видно пустое поле
  const spareRoom = o => { const z = view.k / o.view.k, x = W / 2 + (o.view.x - view.x) * view.k, y = H / 2 + (o.view.y - view.y) * view.k; return Math.min((o.W / 2 * z - x) / (W * PAD), (x + o.W / 2 * z - W) / (W * PAD), (o.H / 2 * z - y) / (H * PAD), (y + o.H / 2 * z - H) / (H * PAD)); };
  if (!same(shot.data, data)) {
    // Другой год или размер окна: старый рисунок уже неверен, ждать нельзя
    job = null; work(begin(shot, { ...view }, wide, high, { ...frameOf, look }), Infinity); marked = null; crisp = false;
  } else {
    const z = view.k / shot.view.k;
    if (crisp && !same(shot.look, look)) { if (!same(job?.o.look, look)) job = begin(spare, { ...view }, wide, high, { ...frameOf, look }); }
    else if ((!job || job.o === globe) && (spareRoom(shot) < 0.6 || z > 2.2) && !same(shot.look, look)) {
      // Рисунок уходит вперёд по ходу движения
      const ahead = (v, was, side) => last && now - last.at < 100 ? Math.max(-1, Math.min(1, (v - was) * view.k / side / Math.max(1, now - last.at) * 500 / PAD)) * PAD * 0.6 * side / view.k : 0;
      const at = { x: view.x + ahead(view.x, last?.x, W), y: view.y + ahead(view.y, last?.y, H), k: view.k }; job = begin(spare, at, wide, high, { ...frameOf, look: [...data, landsNow(), look[look.length - 4], at.x, at.y, at.k] });
    }
    else if (!job && !same(globe.data, data) && view.k > homeOf("w").k * 1.2) { const k = 1.2 * W / 380; job = begin(globe, { x: 11, y: -34, k }, Math.round(380 * k * dpr), Math.round(216 * k * dpr), { data: null, next: data }); }
    crisp = false;
    if (job) {
      // Порция подстраивается под компьютер: кадр затянулся — следующая меньше
      if (gap > 24 && gap < 1000) portion = Math.max(400, portion * 0.5); else if (gap < 18) portion = Math.min(9000, portion * 1.04);
      const o = job.o, done = work(job, portion);
      // Без этого видеокарта копит команды и выполняет их все разом в конце
      c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(o.cv, 0, 0, 1, 1, 0, 0, 1, 1);
      if (done) { job = null; if (o === globe) { if (same(o.next, data)) o.data = data; o.shore.width = o.shore.height = 0; } else if (same(o.data, data)) { [shot, spare] = [spare, shot]; marked = null; } }
      draw();
    }
  }
  last = { x: view.x, y: view.y, at: now };
  const lit = state.hover ?? state.land, key = lit && lit !== EMPTY ? lit : null;
  if (key && marked !== key) { size(top, shot.cv.width, shot.cv.height); within(shot, topG, mark); } marked = key;
  c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = SEA; c.fillRect(0, 0, canvas.width, canvas.height);
  const show = (dx, o, ...sheets) => { const z = view.k / o.view.k, still = z === 1 && o.view.x === view.x && o.view.y === view.y, x = still ? -px : ((o.view.x - view.x) * view.k + W / 2 - o.W / 2 * z) * dpr, y = still ? -py : ((o.view.y - view.y) * view.k + H / 2 - o.H / 2 * z) * dpr; for (const cv of sheets) c.drawImage(cv, x + dx * view.k * dpr, y, cv.width * z, cv.height * z); };
  // Рисунок шире целого мира: пока новый не готов, пустой край закрывает его же повтор
  const near = 360 * Math.round((view.x - shot.view.x) / 360); if (shot.W / shot.view.k > 360) for (const s of [near - 360, near + 360, near]) show(s, shot, shot.cv);
  else if (spareRoom(shot) < 0 && same(globe.data, data)) for (const s of turns()) show(s, globe, globe.cv);
  show(0, shot, ...(key ? [shot.cv, top] : [shot.cv]));
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
};
const paint = () => {
  trim(); render();
  c.textBaseline = "middle";
  for (const o of state.labels) {
    const [x, y] = toScreen(...o.at); c.textAlign = "center";
    if (o.kind === "land") { c.font = letters(o, o.size); c.fillStyle = o.tribe ? (isCulture(o.key) ? "#614F36" : "#444444") : INK; o.lines.forEach((t, i) => c.fillText(t, x, y - o.t / 2 + o.size * 1.15 * (i + 0.5))); }
    else if (o.kind === "sea") { c.font = sans(13, 500); c.fillStyle = "#1D3A4B"; o.lines.forEach((t, i) => c.fillText(t, x, y + (i - (o.lines.length - 1) / 2) * 15)); }
    else if (o.kind === "lake" || o.kind === "peak") { c.font = "italic " + sans(12, 500); c.strokeStyle = o.kind === "lake" ? "#FFFFFF70" : "#FFFFFFA0"; c.lineWidth = 2.5; c.strokeText(o.text, x, y); c.fillStyle = o.kind === "lake" ? "#1F5A7A" : "#5B4636"; c.fillText(o.text, x, y); }
    else if (o.kind === "place") {
      const on = state.place === o.place; c.fillStyle = WHITE; c.beginPath(); c.arc(x, y, on ? 9 : 7, 0, 7); c.fill(); c.fillStyle = "#B3261E"; c.beginPath(); c.arc(x, y, on ? 6.5 : 4.8, 0, 7); c.fill();
      c.textAlign = "left"; c.font = sans(13, 600); c.strokeStyle = "#FFFFFFD0"; c.lineWidth = 3; c.strokeText(o.text, x + o.dx, y + 0.5); c.fillStyle = INK; c.fillText(o.text, x + o.dx, y + 0.5);
    }
    else if (o.kind === "city") {
      c.fillStyle = WHITE; c.beginPath(); c.arc(x, y, 3.4, 0, 7); c.fill(); c.fillStyle = INK; c.beginPath(); c.arc(x, y, 2.2, 0, 7); c.fill();
      c.textAlign = "left"; c.font = sans(12, 500); c.strokeStyle = "#FFFFFFB0"; c.lineWidth = 2.5; c.strokeText(o.text, x + o.dx, y + 0.5); c.fillStyle = "#333"; c.fillText(o.text, x + o.dx, y + 0.5);
    }
  }
};
let frame = 0;
const fresh = () => { crisp = true; draw(); };
const draw = () => { if (!frame) frame = requestAnimationFrame(() => { frame = 0; paint(); }); };
let calm = 0;
const settle = (wait = 0) => { clearTimeout(calm); const run = () => { labels(); fresh(); detail(); };
  // После движения: названия по нескольку миллисекунд на кадр; новое движение или другой год прерывают счёт
  const calmly = () => { const mine = calm, turn = ++lettering, it = naming(), go = () => { if (mine !== calm || turn !== lettering) return; const from = performance.now(); while (performance.now() - from < 5) if (it.next().done) { fresh(); detail(); return; } requestAnimationFrame(go); }; go(); };
  // После долгого кадра движение могло ещё не дойти до страницы: два кадра тишины подтверждают остановку
  const quiet = () => { const mine = calm; requestAnimationFrame(() => requestAnimationFrame(() => { if (mine === calm) calmly(); })); };
  if (wait) calm = setTimeout(document.hidden ? run : quiet, wait); else run(); };

// ---------- Движение по карте ----------
// Сверху над картой лежат кнопки регионов: вид вписан в место под ними
const TOP = 56;
const homeOf = r => { const v = VIEWS[r], { mid, scale } = REGIONS[r], k = Math.min(W / (v[2] / scale), (H - TOP) / (v[3] / scale)); return { x: mid[0] + (v[0] - 640) / scale, y: -merc(mid[1]) + (v[1] - 640) / scale - TOP / 2 / k, k }; };
const hold = v => { v.k = Math.max(homeOf("w").k * 0.9, Math.min(K_MAX, v.k)); v.y = Math.max(-merc(80), Math.min(-merc(-58), v.y)); return v; };
let flight = 0;
const fly = to => {
  cancelAnimationFrame(flight); clearTimeout(calm); calm = 0;
  to.x += 360 * Math.round((view.x - to.x) / 360); // ближайший оборот
  const from = { ...view }, start = performance.now(), ms = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 450;
  if (!ms || document.hidden) { Object.assign(view, to); return settle(); }
  const tick = now => {
    const t = Math.min(1, Math.max(0, (now - start) / ms)), e = 1 - (1 - t) ** 3; view.k = from.k * (to.k / from.k) ** e;
    // Середина идёт в ногу с масштабом, иначе карта рыскает
    const f = Math.abs(to.k - from.k) < 1e-6 ? e : (1 / from.k - 1 / view.k) / (1 / from.k - 1 / to.k);
    view.x = from.x + (to.x - from.x) * f; view.y = from.y + (to.y - from.y) * f; paint();
    if (t < 1) flight = requestAnimationFrame(tick); else settle();
  };
  flight = requestAnimationFrame(tick);
};
const zoomAt = (x, y, by) => { cancelAnimationFrame(flight); const [a, b] = toMap(x, y); view.k = Math.max(homeOf("w").k * 0.9, Math.min(K_MAX, view.k * by)); view.x = a - (x - W / 2) / view.k; view.y = b - (y - H / 2) / view.k; hold(view); draw(); settle(160); };
canvas.addEventListener("wheel", e => { e.preventDefault(); $("tip").hidden = true; zoomAt(e.offsetX, e.offsetY, Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : 0.0015))); }, { passive: false });
const fingers = new Map(); let moved = 0;
canvas.addEventListener("pointerdown", e => { canvas.setPointerCapture(e.pointerId); fingers.set(e.pointerId, [e.offsetX, e.offsetY]); moved = 0; cancelAnimationFrame(flight); canvas.classList.add("drag"); });
canvas.addEventListener("pointermove", e => {
  const old = fingers.get(e.pointerId); if (!old) return e.pointerType === "mouse" && point(e.offsetX, e.offsetY);
  const now = [e.offsetX, e.offsetY], other = [...fingers].find(([id]) => id !== e.pointerId)?.[1];
  moved += Math.hypot(now[0] - old[0], now[1] - old[1]); fingers.set(e.pointerId, now);
  if (other) { const d = q => Math.hypot(q[0] - other[0], q[1] - other[1]) || 1; return zoomAt((now[0] + other[0]) / 2, (now[1] + other[1]) / 2, d(now) / d(old)); }
  $("tip").hidden = true; view.x -= (now[0] - old[0]) / view.k; view.y -= (now[1] - old[1]) / view.k; hold(view); draw(); settle(160);
});
const lift = e => { if (!fingers.delete(e.pointerId)) return; if (!fingers.size) canvas.classList.remove("drag"); if (e.type === "pointerup" && moved < 5) { const p = placeAt(e.offsetX, e.offsetY, e.pointerType === "mouse" ? 11 : view.k < 2.5 ? 8 : 16); const land = p || !LAND_CARDS ? null : stateAt(e.offsetX, e.offsetY); openCard({ place: p ?? null, land }, false, [e.offsetX, e.offsetY]); if (p || land) $("tip").hidden = true; else point(e.offsetX, e.offsetY); } };
canvas.addEventListener("pointerup", lift); canvas.addEventListener("pointercancel", lift);
canvas.addEventListener("pointerleave", e => { if (e.pointerType === "mouse") { $("tip").hidden = true; if (state.hover) { state.hover = null; draw(); } } });
canvas.addEventListener("dblclick", e => zoomAt(e.offsetX, e.offsetY, 1.8));
$("zoom").addEventListener("click", e => { const z = +e.target.dataset.z; if (z) zoomAt(W / 2, H / 2, z); });
// Что под указателем
// Место под указателем: сама точка с запасом или её подпись
const placeAt = (x, y, near) => {
  let best = null, label = null;
  for (const o of state.labels) {
    if (o.kind !== "place") continue; const [a, b] = toScreen(...o.at), d = Math.hypot(x - a, y - b);
    if (d <= near) { near = d; best = o.place; } else if (o.text && x >= a + o.dx - 3 && x <= a + o.dx + o.w + 3 && Math.abs(y - b) <= 10) label = o.place;
  }
  return best ?? label;
};
// Карточка слева (на телефоне снизу): место с рисунком или страна. Годы, площадь и соседи по времени посчитаны по самим картам (lives.json)
const LAND_CARDS = false; // карточки стран пока выключены, у стран только подсказка
let lives = null, livesJob = null;
const make = (tag, text = "", more = {}) => Object.assign(document.createElement(tag), { textContent: text }, more);
const calledAt = (key, y) => RECENT.CALLED.find(q => q[0] === key && q[1] <= y && y <= q[2])?.[3] ?? key;
const topLand = (a, b) => landsNow().findLast(l => a >= l.box[0] && a <= l.box[2] && b >= l.box[1] && b <= l.box[3] && inUnion(l.rings, a, b));
// Границы на карте примерные, поэтому площадь с двумя-тремя значащими цифрами
const km = n => { const f = (v, d) => v.toLocaleString("ru-RU", { maximumFractionDigits: d }); return "около " + (n >= 995000 ? f(n / 1e6, 1) + " млн км²" : n >= 1e4 ? f(Number((n / 1e3).toPrecision(2)), 0) + " тыс. км²" : f(Number(n.toPrecision(2)), n < 10 ? 1 : 0) + " км²"); };
// До 1793 года карты стоят не на каждый год, поэтому годы округлены. Дальше карта показывает конец года: чего нет в декабре 1991-го, кончилось в 1991-м
const tens = y => y >= 1793 ? y : Math.round(y / 10) * 10 || 1;
const spanOf = ([from, to]) => {
  const a = tens(from), b = to >= LAST ? null : to >= 1793 && to <= 2001 ? to + 1 : tens(to), about = from < 1793 ? "около " : "", era = y => y < 0 ? " до н. э." : "";
  if (from === STATES) return "раньше " + -from + " до н. э." + (b === null ? " и до наших дней" : b < 0 ? ", до " + -b + " до н. э." : ", до " + b + " года");
  if (b === null) return "с " + (about ? "примерно " : "") + Math.abs(a) + (a < 0 ? " до н. э." : " года") + " до наших дней";
  if (a === b) return about + Math.abs(a) + (a < 0 ? " до н. э." : " года".replace("года", about ? "года" : "год"));
  return (a < 0) === (b < 0) ? about + Math.abs(a) + "–" + Math.abs(b) + era(a) : about + -a + " до н. э. – " + b + " н. э.";
};
const far = (r, y) => y < r[0] ? r[0] - y : y > r[1] ? y - r[1] : 0;
const runAt = (key, y) => lives?.[key]?.reduce((a, b) => far(b, y) < far(a, y) ? b : a);
const goLand = (key, y) => { const r = runAt(key, y); openCard({ land: key }, true); setYear(r ? Math.max(r[0], Math.min(r[1], y)) : y); };
const chips = (list, y) => { const box = make("dd", "", { className: "chips" }); for (const [key] of list) box.append(make("button", calledAt(key, y), { type: "button", onclick: () => goLand(key, y) })); return box; };
const yearBeside = (y, by) => fromLine(toLine(y) + by);
// Площадь по годам: ступени, как менялась карта. Нажатие ведёт в этот год
const areaChart = (run, colour) => {
  const [from, to, pts] = run, w = 300, h = 54, x0 = toLine(from), wide = Math.max(1, toLine(to) - x0), max = Math.max(...pts.filter((_, i) => i % 2)), X = y => (toLine(y) - x0) / wide * w, Y = s => h - s / max * (h - 6);
  let d = `M0 ${h}`; for (let i = 0; i < pts.length; i += 2) d += `V${Y(pts[i + 1]).toFixed(1)}H${(i + 2 < pts.length ? X(pts[i + 2]) : w).toFixed(1)}`;
  const box = make("div", "", { className: "area", title: "Площадь по годам" }), on = state.year >= from && state.year <= to;
  box.innerHTML = `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" width="100%" height="${h}" role="img" aria-label="Площадь по годам"><path d="${d}V${h}Z" fill="${colour}"/>${on ? `<path d="M${X(state.year).toFixed(1)} 0V${h}" stroke="#111" stroke-width="1.5" vector-effect="non-scaling-stroke"/>` : ""}</svg>`;
  box.onclick = e => { const b = box.getBoundingClientRect(); setYear(fromLine(Math.round(x0 + (e.clientX - b.left) / b.width * wide))); }; return box;
};
const fillPlace = p => {
  const facts = make("dl"), credit = make("p", "Источник: ", { className: "credit" }), owner = state.base && topLand(p.at[0], -merc(p.at[1]));
  for (const [name, value] of p.facts) facts.append(make("dt", name), make("dd", value));
  if (owner) { const dd = make("dd", "", { className: "chips" }); if (LAND_CARDS) dd.append(make("button", called(owner.key), { type: "button", onclick: () => openCard({ land: owner.key }) })); else { dd.className = ""; dd.textContent = called(owner.key); } facts.append(make("dt", "Чья земля"), dd); }
  credit.append(make("a", p.source[0], { href: p.source[1], target: "_blank", rel: "noopener" }));
  $("placeText").replaceChildren(make("h2", p.name), make("p", `${p.kind}, ${p.years}`, { className: "when" }), make("p", p.text), facts, credit);
};
const fillLand = key => {
  const now = landsNow().find(l => l.key === key), run = runAt(key, state.year), facts = make("dl"), parts = [make("h2", calledAt(key, state.year))];
  const row = (name, dd) => facts.append(make("dt", name), typeof dd === "string" ? make("dd", dd) : dd);
  if (run) parts.push(make("p", "На карте " + spanOf(run), { className: "when" })); else if (!lives) parts.push(make("p", "Загружаю…", { className: "when" }));
  const note = now && (RECENT.STATUS[key]?.find(q => q[0] <= state.year && state.year <= q[1])?.[2] ?? now.note ?? RECENT.REALMS.findLast(q => q[0] === key && q[1] <= state.year + 3 && state.shown <= q[2])?.[3]);
  if (note) parts.push(make("p", note + (/[.!?…]$/.test(note) ? "" : ".")));
  if (now) row("Площадь", km(now.area)); else if (run && far(run, state.year)) parts.push(make("p", `В этом году (${fmt(state.year)}) страны на карте нет.`));
  if (run) {
    let best = 0; for (let i = 2; i < run[2].length; i += 2) if (run[2][i + 1] > run[2][best + 1]) best = i;
    const top = run[2][best + 1], y = run[2][best];
    if (run[2].length > 2) {
      parts.push(areaChart(run, hueOf(key)));
      if (!now || top > now.area * 1.02) { const dd = make("dd", "", { className: "chips" }); dd.append(make("button", `${km(top)}, ${y < 1793 ? "около " + Math.abs(tens(y)) + (y < 0 ? " до н. э." : " года") : y + " год"}`, { type: "button", onclick: () => setYear(y) })); row("На пике", dd); }
    }
  }
  if (now) {
    // На Кавказе городов отмечено больше, чем в других краях; у большой страны они идут после остальных
    const small = ([lon, lat]) => lon > 38 && lon < 50 && lat > 38 && lat < 46;
    const live = p => p.from <= state.year && state.year <= p.to, mine = (lon, lat) => topLand(lon < -169 ? lon + 360 : lon, -merc(lat))?.key === key;
    const spots = PLACES.filter(p => live(p) && mine(...p.at)), towns = CITIES.map(([lon, lat, names]) => [lon, lat, names.findLast(n => n[0] <= state.year)?.[1]]).filter(([lon, lat, name]) => name && !spots.some(p => p.name === name) && mine(lon, lat)).sort((a, b) => small(a) - small(b)).map(q => q[2]);
    if (towns.length) row("Города", towns.slice(0, 8).join(", ") + (towns.length > 8 ? " и другие" : ""));
    if (spots.length) { const dd = make("dd", "", { className: "chips" }); for (const p of spots) dd.append(make("button", p.name, { type: "button", onclick: () => openCard({ place: p }) })); row("Места", dd); }
  }
  if (run?.[3].length) row("До неё", chips(run[3], yearBeside(run[0], -1)));
  if (run?.[4].length && run[1] < LAST) row("После", chips(run[4], yearBeside(run[1], 1)));
  const more = lives?.[key]?.filter(r => r !== run) ?? [];
  if (more.length) { const dd = make("dd", "", { className: "chips" }); for (const r of more.slice(0, 6)) dd.append(make("button", spanOf(r), { type: "button", onclick: () => setYear(far(r, state.year) ? (state.year < r[0] ? r[0] : r[1]) : state.year) })); row("Ещё на карте", dd); }
  $("placeText").replaceChildren(...parts, facts);
};
const fillCard = () => { if (state.place) fillPlace(state.place); else if (state.land) fillLand(state.land); };
// Панель выезжает слева; то, что она закрыла бы, карта отодвигает вправо. На телефоне панель внизу, карта стоит на месте
const SIDE = 360;
const uncover = (x, y) => {
  if (W <= 600) return false; const X = x < SIDE + 60 || x > W - 30 ? SIDE + (W - SIDE) * 0.3 : x, Y = y < 60 || y > H - 30 ? H / 2 : y;
  if (X === x && Y === y) return false; fly(hold({ x: view.x + (x - X) / view.k, y: view.y + (y - Y) / view.k, k: view.k })); return true;
};
const openCard = ({ place = null, land = null }, later, at) => {
  if (state.place === place && state.land === land) return; state.place = place; state.land = land;
  const open = !!(place || land), moved = $("stage").classList.contains("side") !== open; $("stage").classList.toggle("side", open); draw();
  if (place) at = [W / 2 + (((place.at[0] - view.x + 180) % 360 + 360) % 360 - 180) * view.k, H / 2 + (-merc(place.at[1]) - view.y) * view.k];
  if (!(open && at && uncover(...at)) && moved) settle(300);
  if (!open) return; $("place").classList.toggle("land", !!land); $("placePic").hidden = !place;
  $("place").setAttribute("aria-label", place ? "О месте" : "О стране");
  if (place) { $("placePic").src = `places/${place.id}.webp?v=${STAMP}`; $("placePic").alt = place.name + ", рисунок"; }
  if (land && !lives) livesJob ??= fetch(`lives.json?v=${STAMP}`).then(r => { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); }).then(v => { lives = v; fillCard(); }).catch(e => { console.error(e); livesJob = null; });
  if (!later) fillCard(); $("placeText").scrollTop = 0;
};
const openPlace = p => openCard({ place: p });
// Государство под указателем; занятые земли и племена остаются с подсказкой
const stateAt = (x, y) => { const [m, b] = toMap(x, y), a = wrapX(m); if (wetAt(a, b)) return null; const hit = topLand(a, b); return hit && !heldNow().some(h => (!h.trim || h.owner === hit.key) && inside(h.rings, a, b)) ? hit.key : null; };
const point = (x, y) => {
  const spot = placeAt(x, y, 11); canvas.style.cursor = spot ? "pointer" : "";
  if (spot) {
    if (state.hover) { state.hover = null; draw(); }
    const tip = $("tip"), name = document.createElement("b"), more = document.createElement("span"); name.textContent = spot.name; more.textContent = `${spot.kind}, ${spot.years}`; tip.replaceChildren(name, more); tip.hidden = false;
    tip.style.transform = `translate(${Math.max(6, x + 16 + tip.offsetWidth > W ? x - 12 - tip.offsetWidth : x + 16)}px, ${Math.max(6, y + 16 + tip.offsetHeight > H ? y - 12 - tip.offsetHeight : y + 16)}px)`; return;
  }
  const [m, b] = toMap(x, y), a = wrapX(m), under = l => a >= l.box[0] && a <= l.box[2] && b >= l.box[1] && b <= l.box[3] && inUnion(l.rings, a, b);
  let hit = landsNow().findLast(under) ?? ((state.coast ?? []).some(under) ? state.tribes.findLast(under) : undefined);
  if (hit?.tribe && cut) { const who = cut.who(hit, a, b); if (who !== hit.key) hit = who ? state.tribes.find(l => l.key === who) : undefined; }
  if (!hit && !landsNow().some(under) && shelfOf(state.year).some(under)) hit = { ...wildLand(EMPTY), empty: true };
  const wet = wetAt(a, b); if (wet) hit = undefined;
  if (wet && wet.kind !== "sea") {
    if (state.hover) { state.hover = null; draw(); }
    const tip = $("tip"), name = document.createElement("b"), more = document.createElement("span"); name.textContent = wet.name; more.textContent = wet.kind === "dry" ? wet.name === "Аралкум" ? "Высохшее дно Аральского моря" : "" : /озеро|море|пролив/i.test(wet.name) ? "" : "Озеро"; tip.replaceChildren(name, more); tip.hidden = false;
    tip.style.transform = `translate(${Math.max(6, x + 16 + tip.offsetWidth > W ? x - 12 - tip.offsetWidth : x + 16)}px, ${Math.max(6, y + 16 + tip.offsetHeight > H ? y - 12 - tip.offsetHeight : y + 16)}px)`; return;
  }
  const sunk = hit?.tribe && shelfOf(state.year).find(l => l.name !== "Дно озёр" && under(l)), lost = sunk && !(state.now ?? []).some(under) ? sunk : null;
  const held = hit && heldNow().find(h => (!h.trim || h.owner === hit.key) && inside(h.rings, a, b));
  const own = hit && !hit.tribe ? hit.key : null; if (own !== state.hover) { state.hover = own; draw(); } // выделяются только государства, у народов одно описание
  const tip = $("tip"); tip.hidden = !hit; if (!hit) return;
  const name = document.createElement("b"), more = document.createElement("span"); name.textContent = held ? held.name ?? held.owner : hit.tribe ? shown(hit.key) ?? hit.key : called(hit.key);
  more.textContent = (hit.area ? km(hit.area) : "") + (hit.known ? "" : (hit.area ? ". " : "") + "Русского названия нет, показано имя из источника"); tip.replaceChildren(name, more);
  if (hit.tribe) more.textContent = hit.empty ? "Земля ещё не заселена или заселяется лишь на время" : (kin.has(hit.key) && kin.get(hit.key).name !== hit.key ? kin.get(hit.key).name + ". " : "") + (isCulture(hit.key) ? "Археологическая культура" : hit.key === "Предки балтов" ? "Так считают по находкам и балтским названиям рек" : TRIBES.ABOUT.find(q => q[0] === hit.key && q[1] <= state.year && state.year <= q[2])?.[3] ?? (shown(hit.key) ? "Много отдельных племён" : kinds.get(hit.key) ?? "Народ"));
  if (lost) { if (hit.empty) name.textContent = lost.name; more.textContent = (hit.empty ? "" : more.textContent + ". ") + "Суша, которую потом затопило море"; }
  const claim = hit.tribe && !hit.empty && claims().find(([, , who, q]) => a >= q[0] && a <= q[2] && b >= -merc(q[3]) && b <= -merc(q[1]) && state.coast?.some(l => l.key === who && under(l)));
  if (claim) more.textContent += ". " + claim[4];
  const status = !held && !hit.tribe && (RECENT.STATUS[hit.key]?.find(q => q[0] <= state.year && state.year <= q[1])?.[2] ?? hit.note ?? RECENT.REALMS.findLast(q => q[0] === hit.key && q[1] <= state.year + 3 && state.shown <= q[2])?.[3]);
  if (status) more.textContent += (more.textContent ? ". " : "") + status;
  if (held) more.textContent = held.note ?? "Эта часть под контролем: " + held.by;
  tip.style.transform = `translate(${Math.max(6, x + 16 + tip.offsetWidth > W ? x - 12 - tip.offsetWidth : x + 16)}px, ${Math.max(6, y + 16 + tip.offsetHeight > H ? y - 12 - tip.offsetHeight : y + 16)}px)`;
};

// ---------- Год, регион ----------
const share = y => (toLine(y) - toLine(FIRST)) / (LAST - toLine(FIRST)) * 100;
const tell = () => {
  $("year").textContent = fmt(state.year);
  $("title").textContent = isToday() ? "Мир сейчас" : "";
  $("slider").value = toLine(state.year); $("slider").setAttribute("aria-valuetext", fmt(state.year));
  if (document.activeElement !== $("want")) $("want").value = Math.abs(state.year);
  $("era").value = state.year < 0 ? -1 : 1;
  for (const b of $("steps").querySelectorAll("button")) b.disabled = +b.dataset.by < 0 ? state.year === FIRST : state.year === LAST;
  $("held").hidden = !heldNow().some(h => h.by);
  canvas.setAttribute("aria-label", `Карта мира, ${fmt(state.year)}`);
  try { history.replaceState(null, "", `#${state.region}${state.year}`); } catch {}
};
const setYear = y => { state.year = clampYear(y); if (state.place && (state.year < state.place.from || state.year > state.place.to)) openPlace(null); tell(); fillCard(); const before = state.shown; load(); if (state.shown === before) { labels(); fresh(); } };
const setRegion = r => { state.region = r; tell(); fly(homeOf(r)); };
const step = by => { state.step = by; setYear(fromLine(Math.max(toLine(FIRST), Math.min(LAST, toLine(state.year) + by)))); };

$("steps").append(...STEPS.map(by => { const b = document.createElement("button"); b.dataset.by = by; b.textContent = (by < 0 ? "−" : "+") + Math.abs(by); b.setAttribute("aria-label", (by < 0 ? "Назад, лет: " : "Вперёд, лет: ") + Math.abs(by)); b.onclick = () => step(by); return b; }));
$("steps").children[3].after($("goto"));
$("home").onclick = () => setRegion("w");
$("marks").append(...[-14000, -13000, -12000, -11000, -10000, -9000, -8000, -7000, -6000, -5000, -4000, -3000, -2000, -1000, 1, 1000, 2000].map(y => { const s = document.createElement("span"); s.style.left = share(y) + "%"; s.textContent = y < 0 ? -y + " до н. э." : y; return s; }));
$("slider").min = toLine(FIRST); $("slider").max = LAST;
$("slider").addEventListener("input", e => setYear(fromLine(+e.target.value)));
const goYear = () => { const n = Math.round(+$("want").value); if (n > 0) setYear(n * +$("era").value); $("want").value = Math.abs(state.year); };
$("goto").addEventListener("submit", e => { e.preventDefault(); goYear(); $("want").blur(); });
$("goto").addEventListener("change", goYear);
$("want").addEventListener("focus", () => $("want").select());
// Источники поверх карты: закрывает та же кнопка, карта или Esc
const panel = id => { for (const b of document.querySelectorAll("[data-panel]")) { const on = b.dataset.panel === id && $(id).hidden; b.setAttribute("aria-expanded", on); $(b.dataset.panel).hidden = !on; } tell(); };
$("bar").addEventListener("click", e => { const id = e.target.dataset.panel; if (id) panel(id); });
canvas.addEventListener("pointerdown", () => panel(null));
addEventListener("keydown", e => { if (e.key === "Escape") { panel(null); openPlace(null); } });
$("placeClose").onclick = () => openPlace(null);
$("status").lastElementChild.onclick = () => { load(); if (!state.coast) loadCoast(); };
addEventListener("keydown", e => {
  if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName) || e.ctrlKey || e.metaKey || e.altKey) return;
  const by = { ArrowLeft: e.shiftKey ? -10 : -1, ArrowRight: e.shiftKey ? 10 : 1, PageUp: -100, PageDown: 100 }[e.key]; if (by) { e.preventDefault(); step(by); }
});

const saved = /^#([a-z])(-?\d+)$/.exec(location.hash);
if (saved && REGIONS[saved[1]] && +saved[2]) { state.region = saved[1]; state.year = clampYear(+saved[2]); }
let first = true;
new ResizeObserver(() => {
  const b = $("stage").getBoundingClientRect(), dpr = devicePixelRatio || 1; if (!b.width || !b.height) return;
  W = b.width; H = b.height; canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
  if (first) { first = false; Object.assign(view, homeOf(state.region)); tell(); loadCoast(); load(); } else hold(view);
  paint(); settle(100);
}).observe($("stage"));
})();
