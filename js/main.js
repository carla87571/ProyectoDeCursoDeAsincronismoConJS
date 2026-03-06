import { fetchDashboardDataParallel } from "./api.js";
import { filterAndSortDepartments, transformDepartments } from "./data.js";
import { generateChatResponse } from "./llm.js";
import { renderCountry, renderDepartments, renderStats } from "./ui.js";
import { $, resetContent, setStatus } from "./utils.js";

const state = {
  country: null,
  rawDepartments: [],
  allDepartments: [],
  filteredDepartments: [],
};

const elements = {
  countryStatus: $("#countryStatus"),
  countryContent: $("#countryContent"),
  departmentsStatus: $("#departmentsStatus"),
  stats: $("#stats"),
  departmentsGrid: $("#departmentsGrid"),
  searchInput: $("#searchInput"),
  sortSelect: $("#sortSelect"),
  chatbotInput: $("#chatbotInput"),
  chatbotBtn: $("#chatbotBtn"),
  chatbotStatus: $("#chatbotStatus"),
  chatbotResponse: $("#chatbotResponse"),
  reloadBtn: $("#reloadBtn"),
  cardTemplate: $("#departmentCardTemplate"),
};

function applyFiltersAndRender() {
  const term = elements.searchInput.value.trim().toLowerCase();
  const sortMode = elements.sortSelect.value;

  const result = filterAndSortDepartments(state.allDepartments, term, sortMode);
  state.filteredDepartments = result;

  setStatus(elements.departmentsStatus, `${result.length} departamentos encontrados.`);
  renderStats(elements, result);
  renderDepartments(elements, result);
}

async function hydrateData() {
  const { country, departments } = await fetchDashboardDataParallel();
  const transformed = transformDepartments(departments);

  state.country = country;
  state.rawDepartments = departments;
  state.allDepartments = transformed;
  state.filteredDepartments = transformed;

  renderCountry(elements, country);
  applyFiltersAndRender();
  setStatus(elements.countryStatus, `País cargado: ${country.name}`);
}

async function loadData() {
  setStatus(elements.countryStatus, "Cargando información de Colombia...");
  setStatus(elements.departmentsStatus, "Cargando departamentos...");
  setStatus(elements.chatbotStatus, "");
  elements.chatbotResponse.textContent = "Escribe una pregunta para generar un resumen en lenguaje natural con los datos cargados.";
  resetContent(elements);

  try {
    await hydrateData();
  } catch (error) {
    setStatus(elements.countryStatus, `No fue posible cargar datos: ${error.message}`, true);
    setStatus(elements.departmentsStatus, "", false);
    resetContent(elements);
  }
}

async function handleReload() {
  await loadData();
}

async function handleChatbotQuestion() {
  const question = elements.chatbotInput.value.trim();
  if (!question) {
    setStatus(elements.chatbotStatus, "Escribe una pregunta para consultar al chatbot.", true);
    return;
  }

  elements.chatbotBtn.disabled = true;
  setStatus(elements.chatbotStatus, "Generando respuesta con módulo LLM...");

  try {
    const answer = await generateChatResponse({
      question,
      country: state.country,
      departments: state.rawDepartments,
    });

    elements.chatbotResponse.textContent = answer;
    setStatus(elements.chatbotStatus, "Respuesta generada.");
  } catch (error) {
    setStatus(elements.chatbotStatus, error.message, true);
  } finally {
    elements.chatbotBtn.disabled = false;
  }
}

function bindEvents() {
  elements.searchInput.addEventListener("input", applyFiltersAndRender);
  elements.sortSelect.addEventListener("change", applyFiltersAndRender);
  elements.reloadBtn.addEventListener("click", handleReload);
  elements.chatbotBtn.addEventListener("click", handleChatbotQuestion);
  elements.chatbotInput.addEventListener("keydown", async (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      await handleChatbotQuestion();
    }
  });
}

async function init() {
  bindEvents();
  await loadData();
}

init();
