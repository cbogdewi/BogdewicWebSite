const byId = id => document.getElementById(id);
const status = byId("status");
const NS = "http://www.w3.org/2000/svg";

// Tile map: [column, row] on a 12-wide grid, so small states are as easy to read and tap as large ones.
const TILES = {
  AK: [1, 1], ME: [12, 1], VT: [11, 2], NH: [12, 2],
  WA: [2, 3], ID: [3, 3], MT: [4, 3], ND: [5, 3], MN: [6, 3], IL: [7, 3], WI: [8, 3], MI: [9, 3], NY: [10, 3], RI: [11, 3], MA: [12, 3],
  OR: [2, 4], NV: [3, 4], WY: [4, 4], SD: [5, 4], IA: [6, 4], IN: [7, 4], OH: [8, 4], PA: [9, 4], NJ: [10, 4], CT: [11, 4],
  CA: [2, 5], UT: [3, 5], CO: [4, 5], NE: [5, 5], MO: [6, 5], KY: [7, 5], WV: [8, 5], VA: [9, 5], MD: [10, 5], DE: [11, 5],
  AZ: [3, 6], NM: [4, 6], KS: [5, 6], AR: [6, 6], TN: [7, 6], NC: [8, 6], SC: [9, 6], DC: [10, 6],
  OK: [5, 7], LA: [6, 7], MS: [7, 7], AL: [8, 7], GA: [9, 7],
  HI: [1, 8], TX: [5, 8], FL: [10, 8],
  AS: [1, 9], GU: [2, 9], MP: [3, 9], FM: [4, 9], MH: [5, 9], PW: [6, 9], PR: [11, 9], VI: [12, 9],
};
const names = new Intl.DisplayNames(["en"], { type: "region" });
const STATES = { AL: "Alabama", AK: "Alaska", AZ: "Arizona", AR: "Arkansas", CA: "California", CO: "Colorado", CT: "Connecticut", DE: "Delaware", DC: "District of Columbia", FL: "Florida", GA: "Georgia", HI: "Hawaii", ID: "Idaho", IL: "Illinois", IN: "Indiana", IA: "Iowa", KS: "Kansas", KY: "Kentucky", LA: "Louisiana", ME: "Maine", MD: "Maryland", MA: "Massachusetts", MI: "Michigan", MN: "Minnesota", MS: "Mississippi", MO: "Missouri", MT: "Montana", NE: "Nebraska", NV: "Nevada", NH: "New Hampshire", NJ: "New Jersey", NM: "New Mexico", NY: "New York", NC: "North Carolina", ND: "North Dakota", OH: "Ohio", OK: "Oklahoma", OR: "Oregon", PA: "Pennsylvania", RI: "Rhode Island", SC: "South Carolina", SD: "South Dakota", TN: "Tennessee", TX: "Texas", UT: "Utah", VT: "Vermont", VA: "Virginia", WA: "Washington", WV: "West Virginia", WI: "Wisconsin", WY: "Wyoming" };
const place = code => STATES[code] || (["AS", "GU", "MP", "FM", "MH", "PW", "PR", "VI"].includes(code) ? names.of(code) : code);
const number = value => Number(value).toLocaleString();
const titled = text => (text || "").toLowerCase().replace(/(^|[\s-])([a-z])/g, (m, gap, letter) => gap + letter.toUpperCase()).replace(/ (And|Of|The) /g, m => m.toLowerCase());
const day = value => new Date(value).toLocaleDateString(undefined, { timeZone: "UTC", year: "numeric", month: "short", day: "numeric" });

function make(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function drawYears(rows, generatedAt) {
  const years = rows.map(row => ({ year: Number(row.year), count: Number(row.count) })).sort((a, b) => a.year - b.year);
  const chart = byId("year-chart");
  const readout = byId("year-readout");
  const thisYear = new Date(generatedAt).getUTCFullYear();
  const peak = years.reduce((a, b) => (b.count > a.count ? b : a));
  const wide = years.length * 10;
  chart.setAttribute("viewBox", `0 0 ${wide} 300`);
  const say = row => { readout.textContent = `${row.year}${row.year === thisYear ? " so far" : ""}: ${number(row.count)} declarations`; };
  const rest = () => { readout.textContent = `Busiest year: ${peak.year}, with ${number(peak.count)}`; };
  const bars = years.map((row, i) => {
    const bar = document.createElementNS(NS, "rect");
    const height = row.count / peak.count * 298;
    for (const [key, value] of Object.entries({ x: i * 10 + 1, y: 300 - height, width: 8, height })) bar.setAttribute(key, value);
    if (row.year === thisYear) bar.classList.add("now");
    chart.append(bar);
    return bar;
  });
  let current = -1;
  function pick(i) {
    if (bars[current]) bars[current].classList.remove("on");
    current = i;
    if (i < 0) return rest();
    bars[i].classList.add("on");
    say(years[i]);
  }
  chart.addEventListener("pointermove", event => {
    const box = chart.getBoundingClientRect();
    pick(Math.min(years.length - 1, Math.max(0, Math.floor((event.clientX - box.left) / box.width * years.length))));
  });
  chart.addEventListener("pointerleave", () => pick(-1));
  chart.addEventListener("keydown", event => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    pick(current < 0 ? years.length - 1 : Math.min(years.length - 1, Math.max(0, current + step)));
  });
  const axis = byId("year-axis");
  years.forEach((row, i) => {
    if (row.year % 10) return;
    const tick = make("span", "", row.year);
    tick.style.left = `${(i + 0.5) / years.length * 100}%`;
    axis.append(tick);
  });
  rest();
}

function drawMap(rows) {
  const map = byId("map");
  const readout = byId("map-readout");
  const counts = new Map(rows.map(row => [row.name, Number(row.count)]));
  const steps = [50, 100, 150, 250];
  const level = count => steps.filter(step => count >= step).length + 1;
  let chosen;
  function choose(button, code) {
    if (chosen) chosen.setAttribute("aria-pressed", "false");
    chosen = button;
    button.setAttribute("aria-pressed", "true");
    readout.textContent = `${place(code)}: ${number(counts.get(code) || 0)}`;
  }
  for (const [code, [column, row]] of Object.entries(TILES)) {
    const count = counts.get(code) || 0;
    const tile = make("button", `q${level(count)}`, code);
    tile.type = "button";
    tile.style.gridArea = `${row} / ${column}`;
    tile.setAttribute("aria-pressed", "false");
    tile.setAttribute("aria-label", `${place(code)}, ${number(count)} declarations`);
    tile.addEventListener("click", () => choose(tile, code));
    tile.addEventListener("pointerenter", event => { if (event.pointerType === "mouse") choose(tile, code); });
    map.append(tile);
    if (code === rows[0].name) choose(tile, code);
  }
  const key = byId("map-key");
  ["Under 50", "50 to 99", "100 to 149", "150 to 249", "250 or more"].forEach((label, i) => {
    const item = make("li");
    item.append(make("i", `q${i + 1}`), label);
    key.append(item);
  });
}

function drawTypes(rows) {
  const target = byId("types");
  const max = Math.max(...rows.map(row => Number(row.count)));
  target.replaceChildren(...rows.slice(0, 9).map(row => {
    const line = make("div", "bar-row");
    const track = make("span", "track");
    const fill = make("span", "fill");
    fill.style.width = `${Number(row.count) / max * 100}%`;
    track.append(fill);
    line.append(make("span", "", row.name), make("strong", "", number(row.count)), track);
    return line;
  }));
}

function drawNumbers(id, rows, label) {
  byId(id).replaceChildren(...rows.map(row => {
    const item = make("li");
    item.append(make("span", "", label(row)), make("span", "", number(row.count)));
    return item;
  }));
}

function drawLatest(rows) {
  byId("latest").replaceChildren(...rows.map(row => {
    const line = make("tr");
    const area = [titled(row.declarationTitle), row.designatedArea].filter(Boolean).join(", ");
    for (const text of [day(row.declarationDate), place(row.state), row.incidentType, area]) line.append(make("td", "", text || "Not given"));
    return line;
  }));
}

async function loadReport() {
  try {
    const response = await fetch("data/fema-disasters.json", { cache: "no-store" });
    if (!response.ok) throw new Error("The report hasn’t been generated yet. It is rebuilt every morning, so check back tomorrow.");
    const data = await response.json();
    drawYears(data.declarationYears, data.generatedAt);
    drawMap(data.states);
    drawTypes(data.incidentTypes);
    drawLatest(data.latest);
    drawNumbers("all-states", data.states, row => place(row.name));
    drawNumbers("all-years", data.declarationYears, row => row.year);
    status.textContent = `${number(data.recordCount)} declarations across ${number(data.states.length)} states and territories. ${number(data.rejectedCount)} records rejected. Updated ${day(data.generatedAt)}.`;
  } catch (error) {
    status.classList.add("error");
    status.textContent = error.message;
  }
}

loadReport();
