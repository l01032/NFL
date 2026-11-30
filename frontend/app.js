// Colores oficiales reales de cada equipo (dato publico, no un logo).
const TEAM_COLORS = {
  ARI: ["#97233F", "#000000"], ATL: ["#A71930", "#000000"], BAL: ["#241773", "#000000"],
  BUF: ["#00338D", "#C60C30"], CAR: ["#0085CA", "#101820"], CHI: ["#0B162A", "#C83803"],
  CIN: ["#FB4F14", "#000000"], CLE: ["#311D00", "#FF3C00"], DAL: ["#041E42", "#869397"],
  DEN: ["#FB4F14", "#002244"], DET: ["#0076B6", "#B0B7BC"], GB: ["#203731", "#FFB612"],
  HOU: ["#03202F", "#A71930"], IND: ["#002C5F", "#A2AAAD"], JAX: ["#101820", "#D7A22A"],
  KC: ["#E31837", "#FFB81C"], LAC: ["#0080C6", "#FFC20E"], LAR: ["#003594", "#FFA300"],
  LV: ["#000000", "#A5ACAF"], MIA: ["#008E97", "#FC4C02"], MIN: ["#4F2683", "#FFC62F"],
  NE: ["#002244", "#C60C30"], NO: ["#D3BC8D", "#101820"], NYG: ["#0B2265", "#A71930"],
  NYJ: ["#125740", "#000000"], PHI: ["#004C54", "#A5ACAF"], PIT: ["#FFB612", "#101820"],
  SEA: ["#002244", "#69BE28"], SF: ["#AA0000", "#B3995D"], TB: ["#D50A0A", "#34302B"],
  TEN: ["#0C2340", "#4B92DB"], WAS: ["#5A1414", "#FFB612"],
};

function colorsFor(abbr) {
  return TEAM_COLORS[abbr] || ["#f0a500", "#1a1a1a"];
}

// Info de referencia sobre el techo/clima de cada estadio. ESTO NO VIENE DE
// LA API (la API solo da el nombre del estadio por partido) - es informacion
// publica que investigamos aparte y puede quedar desactualizada si un equipo
// estrena estadio nuevo (por ejemplo, Tennessee esta construyendo un domo
// nuevo que aun no abre; Washington, Chicago, Denver y Kansas City tienen
// proyectos de estadio nuevo anunciados pero no construidos todavia).
const VENUE_INFO = {
  ARI: "Techo retráctil",
  ATL: "Techo retráctil",
  BAL: "Aire libre · frío moderado, lluvia ocasional",
  BUF: "Aire libre con canopy parcial (estadio nuevo 2026) · frío, nieve, viento",
  CAR: "Aire libre · templado y húmedo",
  CHI: "Aire libre · frío, viento y nieve",
  CIN: "Aire libre · frío en invierno",
  CLE: "Aire libre · frío, viento y nieve",
  DAL: "Techo retráctil",
  DEN: "Aire libre · frío, seco, posible nieve (altitud)",
  ARI: "Techo retráctil (se abre o cierra según el clima de ese día, no sabemos cuál para cada partido)",
  ATL: "Techo retráctil (se abre o cierra según el clima de ese día, no sabemos cuál para cada partido)",
  BAL: "Siempre al aire libre · frío moderado, lluvia ocasional",
  BUF: "Siempre al aire libre, con canopy parcial (estadio nuevo 2026) · frío, nieve, viento",
  CAR: "Siempre al aire libre · templado y húmedo",
  CHI: "Siempre al aire libre · frío, viento y nieve",
  CIN: "Siempre al aire libre · frío en invierno",
  CLE: "Siempre al aire libre · frío, viento y nieve",
  DAL: "Techo retráctil (se abre o cierra según el clima de ese día, no sabemos cuál para cada partido)",
  DEN: "Siempre al aire libre · frío, seco, posible nieve (altitud)",
  DET: "Siempre techo cerrado (domo fijo)",
  GB: "Siempre al aire libre · frío extremo y nieve",
  HOU: "Techo retráctil (se abre o cierra según el clima de ese día, no sabemos cuál para cada partido)",
  IND: "Techo retráctil (se abre o cierra según el clima de ese día, no sabemos cuál para cada partido)",
  JAX: "Siempre al aire libre · caluroso y húmedo",
  KC: "Siempre al aire libre · frío, viento y nieve",
  LV: "Siempre techo cerrado (domo fijo)",
  LAC: "Siempre techo cerrado (techo fijo tipo claraboya)",
  LAR: "Siempre techo cerrado (techo fijo tipo claraboya)",
  MIA: "Siempre al aire libre · caluroso, húmedo y lluvioso",
  MIN: "Siempre techo cerrado (techo fijo tipo claraboya)",
  NE: "Siempre al aire libre · frío, viento y nieve",
  NO: "Siempre techo cerrado (domo fijo)",
  NYG: "Siempre al aire libre · frío, viento y lluvia",
  NYJ: "Siempre al aire libre · frío, viento y lluvia",
  PHI: "Siempre al aire libre · frío, lluvia y nieve",
  PIT: "Siempre al aire libre · frío, lluvia y nieve",
  SEA: "Siempre al aire libre · fresco, lluvioso y húmedo",
  SF: "Siempre al aire libre · templado, seco o fresco",
  TB: "Siempre al aire libre · caluroso y húmedo",
  TEN: "Siempre al aire libre · templado, frío en invierno (domo nuevo en construcción, aún no abre)",
  WAS: "Siempre al aire libre · frío moderado y lluvia",
};

let currentTeam = null;
let nextBefore = null;
let hasMore = true;
let loadingPage = false;

const teamGridView = document.getElementById("team-grid-view");
const teamGamesView = document.getElementById("team-games-view");
const teamGrid = document.getElementById("team-grid");
const gamesList = document.getElementById("games-list");
const teamTitle = document.getElementById("team-title");
const loadingEl = document.getElementById("loading");
const noMoreEl = document.getElementById("no-more");
const syncStatusEl = document.getElementById("sync-status");

async function init() {
  await loadSyncStatus();
  await loadTeams();
  window.addEventListener("scroll", onScroll);
}

async function loadSyncStatus() {
  try {
    const res = await fetch("/api/sync-status");
    const data = await res.json();
    syncStatusEl.textContent = data.last_update_date
      ? `Datos actualizados hasta: ${data.last_update_date}`
      : "Sin datos aún — corre sync.py";
  } catch (e) {
    syncStatusEl.textContent = "";
  }
}

async function loadTeams() {
  const res = await fetch("/api/teams");
  const teams = await res.json();
  if (!teams.length) {
    teamGrid.innerHTML = `<p>No hay equipos guardados todavía. Corre <code>python sync.py teams</code> primero.</p>`;
    return;
  }
  teamGrid.innerHTML = "";
  teams.forEach((t) => {
    const [primary, secondary] = colorsFor(t.abbreviation);
    const card = document.createElement("div");
    card.className = "team-card";
    card.style.setProperty("--team-primary", primary);
    card.style.setProperty("--team-secondary", secondary);
    card.onclick = () => openTeam(t);
    card.innerHTML = `
      <div class="team-badge"><span class="team-badge-abbr">${t.abbreviation}</span></div>
      <div class="team-name">${t.full_name}</div>
      <div class="team-conf">${t.conference ?? ""} ${t.division ? "· " + t.division : ""}</div>
    `;
    teamGrid.appendChild(card);
  });
}

function showTeamGrid() {
  teamGamesView.classList.add("hidden");
  teamGridView.classList.remove("hidden");
  currentTeam = null;
}

async function openTeam(team) {
  currentTeam = team;
  nextBefore = null;
  hasMore = true;
  gamesList.innerHTML = "";
  noMoreEl.classList.add("hidden");
  teamTitle.textContent = team.full_name;
  const venueNote = VENUE_INFO[team.abbreviation];
  document.getElementById("venue-info").textContent = venueNote
    ? `🏟️ ${venueNote} (info de referencia, no de la API — puede cambiar si el equipo estrena estadio)`
    : "";
  const [primary, secondary] = colorsFor(team.abbreviation);
  teamGamesView.style.setProperty("--team-primary", primary);
  teamGamesView.style.setProperty("--team-secondary", secondary);
  teamGridView.classList.add("hidden");
  teamGamesView.classList.remove("hidden");
  window.scrollTo(0, 0);
  await loadMoreGames();
}

function quarterTableHTML(g) {
  if (!g.has_quarters) {
    return `<div class="quarters-empty">No hay desglose por cuarto para este partido.</div>`;
  }
  const labels = ["T1", "T2", "T3", "T4"];
  const teamRow = [...g.team_quarters];
  const oppRow = [...g.opponent_quarters];
  if (g.team_ot !== null || g.opponent_ot !== null) {
    labels.push("OT");
    teamRow.push(g.team_ot);
    oppRow.push(g.opponent_ot);
  }
  const headerCells = labels.map((l) => `<th>${l}</th>`).join("");
  const teamCells = teamRow.map((v) => `<td>${v ?? "-"}</td>`).join("");
  const oppCells = oppRow.map((v) => `<td>${v ?? "-"}</td>`).join("");

  return `
    <table class="quarters-table">
      <thead><tr><th></th>${headerCells}<th>F</th></tr></thead>
      <tbody>
        <tr><td>${g.is_home ? "Local" : "Visita"}</td>${teamCells}<td><b>${g.team_score}</b></td></tr>
        <tr><td>${g.opponent_abbr}</td>${oppCells}<td><b>${g.opponent_score}</b></td></tr>
      </tbody>
    </table>
    ${g.venue ? `<div class="venue-line">📍 ${g.venue}</div>` : ""}
  `;
}

function renderGame(g) {
  const row = document.createElement("div");
  row.className = "game-row-wrap";
  const vs = g.is_home ? "vs" : "@";
  const resultClass = g.result === "W" ? "badge-win" : g.result === "L" ? "badge-loss" : "";
  const weekLabel = g.postseason ? "Playoffs" : (g.week ? `Semana ${g.week}` : "");

  row.innerHTML = `
    <div class="game-row" role="button" tabindex="0">
      <div class="game-left">
        <span class="game-date">${g.date}${weekLabel ? " · " + weekLabel : ""}</span>
        <span class="game-opp">${vs} ${g.opponent_abbr} — ${g.opponent_name}</span>
      </div>
      <div class="game-right">
        <span class="game-score">${g.team_score ?? "-"} : ${g.opponent_score ?? "-"}</span>
        ${g.result ? `<span class="badge-result ${resultClass}">${g.result}</span>` : ""}
        <span class="expand-arrow">▾</span>
      </div>
    </div>
    <div class="quarters-panel hidden">${quarterTableHTML(g)}</div>
  `;

  const header = row.querySelector(".game-row");
  const panel = row.querySelector(".quarters-panel");
  header.addEventListener("click", () => panel.classList.toggle("hidden"));

  gamesList.appendChild(row);
}

async function loadMoreGames() {
  if (!currentTeam || loadingPage || !hasMore) return;
  loadingPage = true;
  loadingEl.classList.remove("hidden");

  const params = new URLSearchParams({ limit: 15 });
  if (nextBefore) params.set("before", nextBefore);

  const res = await fetch(`/api/teams/${currentTeam.id}/games?${params}`);
  const data = await res.json();

  data.games.forEach(renderGame);
  nextBefore = data.next_before;
  hasMore = data.has_more;

  loadingEl.classList.add("hidden");
  if (!hasMore) noMoreEl.classList.remove("hidden");
  loadingPage = false;
}

function onScroll() {
  if (teamGamesView.classList.contains("hidden")) return;
  const scrolledToBottom = window.innerHeight + window.scrollY >= document.body.offsetHeight - 300;
  if (scrolledToBottom) loadMoreGames();
}

init();
