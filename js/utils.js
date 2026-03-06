export const numberFormat = new Intl.NumberFormat("es-CO");

export const $ = (selector) => document.querySelector(selector);

export function setStatus(node, message, isError = false) {
  node.textContent = message;
  node.classList.toggle("error", isError);
}

export function truncate(text, max = 150) {
  if (!text) return "Sin descripción disponible.";
  return text.length > max ? `${text.slice(0, max).trim()}...` : text;
}

export function formatNumber(value) {
  return numberFormat.format(value || 0);
}

export function resetContent(elements) {
  elements.countryContent.innerHTML = "";
  elements.stats.innerHTML = "";
  elements.departmentsGrid.innerHTML = "";
}
