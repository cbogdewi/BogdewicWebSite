// Draws the FEMA preview in the projects section from the same data the report uses.
(async function () {
  const holder = document.getElementById("fema-spark");
  if (!holder) return;
  try {
    const response = await fetch("data/fema-disasters.json");
    if (!response.ok) return;
    const years = (await response.json()).declarationYears
      .map(row => ({ year: Number(row.year), count: Number(row.count) })).sort((a, b) => a.year - b.year);
    if (!years.length) return;
    const NS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(NS, "svg");
    const max = Math.max(...years.map(row => row.count));
    const last = years[years.length - 1].year;
    svg.setAttribute("viewBox", `0 0 ${years.length * 10} 200`);
    svg.setAttribute("preserveAspectRatio", "none");
    svg.setAttribute("aria-hidden", "true");
    years.forEach((row, i) => {
      const bar = document.createElementNS(NS, "rect");
      const h = row.count / max * 198;
      bar.setAttribute("x", i * 10 + 1);
      bar.setAttribute("y", 200 - h);
      bar.setAttribute("width", 8);
      bar.setAttribute("height", h);
      if (row.year === last) bar.setAttribute("class", "now");
      svg.append(bar);
    });
    const axis = document.createElement("div");
    axis.className = "spark-axis";
    for (const text of [years[0].year, "Disaster declarations per year", `${last} so far`]) {
      const span = document.createElement("span");
      span.textContent = text;
      axis.append(span);
    }
    holder.replaceChildren(svg, axis);
  } catch { /* The card still reads and links without its preview. */ }
})();
