const API_BASE = "https://api-colombia.com/api/v1";
const COUNTRY_URL = `${API_BASE}/Country/Colombia`;
const DEPARTMENTS_URL = `${API_BASE}/Department`;

export async function getJSON(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Error HTTP ${response.status} en ${url}`);
  }
  return response.json();
}

export async function fetchCountry() {
  return getJSON(COUNTRY_URL);
}

export async function fetchDepartments() {
  return getJSON(DEPARTMENTS_URL);
}

export async function fetchDashboardData() {
  const country = await fetchCountry();
  const departments = await fetchDepartments();
  return { country, departments };
}

export async function fetchDashboardDataParallel() {
  const [country, departments] = await Promise.all([
    fetchCountry(),
    fetchDepartments(),
  ]);

  return { country, departments };
}
