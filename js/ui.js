import { calculateStats } from "./data.js";
import { formatNumber } from "./utils.js";

export function renderCountry(elements, country) {
  elements.countryContent.innerHTML = `
    <article class="country-card">
      <h3>${country.name}</h3>
      <p>${country.description || "Sin descripción disponible."}</p>
      <div class="country-grid">
        <div class="kpi"><small>Capital</small><strong>${country.stateCapital || "Bogotá"}</strong></div>
        <div class="kpi"><small>Población</small><strong>${formatNumber(country.population)}</strong></div>
        <div class="kpi"><small>Superficie</small><strong>${formatNumber(country.surface)} km²</strong></div>
        <div class="kpi"><small>Prefijo</small><strong>+${country.phonePrefix || "57"}</strong></div>
      </div>
    </article>
  `;
}

export function renderStats(elements, departments) {
  const stats = calculateStats(departments);

  elements.stats.innerHTML = `
    <article class="stats-card"><p>Total departamentos</p><strong>${stats.departmentsCount}</strong></article>
    <article class="stats-card"><p>Población acumulada</p><strong>${formatNumber(stats.totalPopulation)}</strong></article>
    <article class="stats-card"><p>Total municipios</p><strong>${formatNumber(stats.totalMunicipalities)}</strong></article>
    <article class="stats-card"><p>Top 3 población</p><strong>${stats.topByPopulation || "Sin datos"}</strong></article>
  `;
}

export function renderDepartments(elements, departments) {
  elements.departmentsGrid.innerHTML = "";

  if (!departments.length) {
    elements.departmentsGrid.innerHTML = "<p>No hay departamentos para mostrar con ese filtro.</p>";
    return;
  }

  const fragment = document.createDocumentFragment();

  departments.forEach((dep, index) => {
    const clone = elements.cardTemplate.content.cloneNode(true);
    clone.querySelector(".card-title").textContent = dep.name;
    clone.querySelector(".chip").textContent = `#${index + 1}`;

    const descEl = clone.querySelector(".card-desc");
    const readMoreBtn = clone.querySelector(".btn-read-more");
    const isTruncated = dep.fullDescription && dep.fullDescription !== dep.description;

    descEl.textContent = dep.description;

    if (isTruncated) {
      readMoreBtn.hidden = false;
      let expanded = false;
      readMoreBtn.addEventListener("click", () => {
        expanded = !expanded;
        descEl.textContent = expanded ? dep.fullDescription : dep.description;
        readMoreBtn.textContent = expanded ? "Leer menos" : "Leer más";
      });
    }

    clone.querySelector('[data-field="capital"]').textContent = dep.capital;
    clone.querySelector('[data-field="population"]').textContent = formatNumber(dep.population);
    clone.querySelector('[data-field="municipalities"]').textContent = formatNumber(dep.municipalities);

    fragment.appendChild(clone);
  });

  elements.departmentsGrid.appendChild(fragment);
}
