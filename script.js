/*
  REINVIKA – ENKEL KONFIGURASJON

  Endre lenkene og tallene under.
  For å legge til flere jobber: kopier et objekt i JOBS-listen og endre teksten/lenkene.
*/

const CONFIG = {
  robloxGameUrl: "https://www.roblox.com/games/15394759732/Reinvika-Kommune",
  robloxGroupUrl: "https://www.roblox.com/communities/17368300/Reinvika-Kommune#!/about",
  discordUrl: "https://discord.gg/norgerp",
  placeId: "15394759732",
  universeId: "5311159931",
  groupId: "17368300",
  statsRefreshMs: 60_000
};

// Stillinger med egne Discord- og søknadslenker.
const JOBS = [
  {
    title: "PolitiHøgskolen",
    category: "Politi",
    description: "Bli med i PolitiHøgskolen og søk om plass gjennom søknadsskjemaet.",
    status: "Søk her",
    applicationUrl: "https://docs.google.com/forms/d/e/1FAIpQLSfNtPWmm55zQdMG3Tl1BTVwNyv9Xk5-4Yg3osWXdBLEyV7E4w/viewform?usp=header",
    discordUrl: "https://discord.gg/eRpyBx7BTg"
  },
  {
    title: "Brannskolen",
    category: "Brannvesen",
    description: "Vil du bli med i brannvesenet? Bli med på Discord og send inn søknaden.",
    status: "Søk her",
    applicationUrl: "https://forms.gle/tWwgm8v5GdADn2Lr5",
    discordUrl: "https://discord.gg/V7HRyEXkKH"
  },
  {
    title: "Avarn Security",
    category: "Sikkerhet",
    description: "Bli med i Avarn Security sitt Discord-fellesskap for mer informasjon.",
    status: "Se Discord",
    applicationUrl: "https://discord.gg/5FeDEqWcwb",
    discordUrl: "https://discord.gg/5FeDEqWcwb"
  }
];

function setLink(id, url) {
  const element = document.getElementById(id);
  if (element) element.href = url;
}

// Roblox-statistikk hentes via en CORS-proxy.
const ROBLOX_PROXY = "https://proxy.cors.dev/";

async function fetchRobloxJson(url) {
  const response = await fetch(ROBLOX_PROXY + url, {
    method: "GET",
    headers: { "Accept": "application/json" }
  });
  if (!response.ok) throw new Error(`Roblox API svarte ${response.status}`);
  return response.json();
}

function formatNumber(value) {
  return new Intl.NumberFormat("nb-NO").format(value);
}

function setStat(id, value) {
  const element = document.getElementById(id);
  if (element) element.textContent = typeof value === "number" ? formatNumber(value) : value;
}

async function updateGameStats() {
  try {
    const universe = await fetchRobloxJson(
      `https://apis.roblox.com/universes/v1/places/${CONFIG.placeId}/universe`
    );
    if (!universe.universeId) throw new Error("Fant ikke universeId for Roblox-spillet.");

    const result = await fetchRobloxJson(
      `https://games.roblox.com/v1/games?universeIds=${universe.universeId}`
    );
    const game = result.data && result.data[0];
    if (!game) throw new Error("Roblox returnerte ingen spillstatistikk.");

    setStat("playersStat", `${formatNumber(game.playing ?? 0)}/${formatNumber(game.maxPlayers ?? 0)}`);
    setStat("visitsStat", game.visits ?? "—");
  } catch (error) {
    console.warn("Kunne ikke hente Roblox-spillstatistikk:", error);
  }
}

async function updateGroupStats() {
  try {
    const group = await fetchRobloxJson(
      `https://groups.roblox.com/v1/groups/${CONFIG.groupId}`
    );
    if (typeof group.memberCount !== "number") throw new Error("Roblox returnerte ikke medlemstall.");
    setStat("membersStat", group.memberCount);
  } catch (error) {
    console.warn("Kunne ikke hente Roblox-gruppestatistikk:", error);
  }
}

async function refreshRobloxStats() {
  await Promise.allSettled([updateGameStats(), updateGroupStats()]);
}

function initStats() {
  setStat("playersStat", "Laster …");
  setStat("membersStat", "Laster …");
  setStat("visitsStat", "Laster …");
  refreshRobloxStats();
  window.setInterval(refreshRobloxStats, CONFIG.statsRefreshMs);
}


function renderJobs() {
  const container = document.getElementById("jobsGrid");

  if (!JOBS.length) {
    container.innerHTML = '<div class="empty-jobs">Det er ingen ledige stillinger akkurat nå. Følg med senere!</div>';
    return;
  }

  container.innerHTML = JOBS.map((job) => `
    <article class="job-card">
      <div class="job-top">
        <span class="job-category">${escapeHTML(job.category)}</span>
        <span class="job-status">${escapeHTML(job.status || "Åpen")}</span>
      </div>
      <h3>${escapeHTML(job.title)}</h3>
      <p>${escapeHTML(job.description)}</p>
      <div class="job-links">
        <a href="${safeUrl(job.applicationUrl)}" target="_blank" rel="noopener noreferrer">Søk her ↗</a>
        <a href="${safeUrl(job.discordUrl || CONFIG.discordUrl)}" target="_blank" rel="noopener noreferrer">Discord ↗</a>
      </div>
    </article>
  `).join("");
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  })[char]);
}

function safeUrl(value) {
  try {
    const url = new URL(value, window.location.href);
    return ["https:", "http:"].includes(url.protocol) ? escapeHTML(url.href) : "#";
  } catch {
    return "#";
  }
}

function setupMobileMenu() {
  const toggle = document.getElementById("menuToggle");
  const nav = document.getElementById("navLinks");

  toggle.addEventListener("click", () => {
    const isOpen = nav.classList.toggle("open");
    toggle.setAttribute("aria-expanded", String(isOpen));
  });

  nav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      nav.classList.remove("open");
      toggle.setAttribute("aria-expanded", "false");
    });
  });
}

function setupActiveNavigation() {
  const links = document.querySelectorAll('.nav-link[href^="#"]');
  const sections = [...links].map((link) => document.querySelector(link.getAttribute("href"))).filter(Boolean);

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        links.forEach((link) => {
          link.classList.toggle("active", link.getAttribute("href") === `#${entry.target.id}`);
        });
      }
    });
  }, { rootMargin: "-35% 0px -55% 0px" });

  sections.forEach((section) => observer.observe(section));
}

function init() {
  [
    "playButton", "bottomPlay"
  ].forEach((id) => setLink(id, CONFIG.robloxGameUrl));

  [
    "navDiscord", "discordButton", "aboutDiscord", "bottomDiscord", "generalApplication"
  ].forEach((id) => setLink(id, CONFIG.discordUrl));
  setLink("groupLink", CONFIG.robloxGroupUrl);

  initStats();
  renderJobs();
  setupMobileMenu();
  setupActiveNavigation();
  document.getElementById("year").textContent = new Date().getFullYear();
}

init();
