import { truncate } from "./utils.js";

export function transformDepartments(rawDepartments) {
  return rawDepartments
    .map((dep) => ({
      name: dep.name,
      description: truncate(dep.description, 150),
      fullDescription: dep.description || "",
      capital: dep.cityCapital?.name || "Sin dato",
      population: Number(dep.population) || 0,
      municipalities: Number(dep.municipalities) || 0,
    }))
    .filter((dep) => dep.name)
    .sort((a, b) => a.name.localeCompare(b.name, "es"));
}

export function calculateStats(departments) {
  const totalPopulation = departments.reduce((acc, dep) => acc + dep.population, 0);
  const totalMunicipalities = departments.reduce((acc, dep) => acc + dep.municipalities, 0);
  const topByPopulation = [...departments]
    .sort((a, b) => b.population - a.population)
    .slice(0, 3)
    .map((dep) => dep.name)
    .join(", ");

  return {
    departmentsCount: departments.length,
    totalPopulation,
    totalMunicipalities,
    topByPopulation,
  };
}

export function filterAndSortDepartments(departments, term, sortMode) {
  let result = departments.filter((dep) => dep.name.toLowerCase().includes(term));

  if (sortMode === "population-desc") {
    result = [...result].sort((a, b) => b.population - a.population);
  } else if (sortMode === "municipalities-desc") {
    result = [...result].sort((a, b) => b.municipalities - a.municipalities);
  } else {
    result = [...result].sort((a, b) => a.name.localeCompare(b.name, "es"));
  }

  return result;
}
