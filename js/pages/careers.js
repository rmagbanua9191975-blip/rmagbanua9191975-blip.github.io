import { DataService } from "../data/service.js";

export async function renderCareers() {
  setTimeout(bindFilters, 0);
  const positions = (await DataService.all("positions")).filter((position) =>
    position.status === "open" && (!position.closes || new Date(position.closes).getTime() >= Date.now())
  );
  return `
    <section class="public-section band-gray-1">
      <div class="container">
        <h1 id="page-heading" tabindex="-1">Careers</h1>
        <p>Join a security and business protection organization built on discipline, training and integrity. Create an account to apply and follow every step of your application.</p>
        <div class="row" aria-label="Career filters">
          <div class="field"><label for="career-search">Search</label><input id="career-search" type="search" placeholder="Position title"></div>
          <div class="field"><label for="career-group">Group</label><select id="career-group"><option value="">All groups</option>${[...new Set(positions.map((item) => item.group))].map((group) => `<option>${escapeHtml(group)}</option>`).join("")}</select></div>
          <div class="field"><label for="career-location">Location</label><select id="career-location"><option value="">All locations</option>${[...new Set(positions.map((item) => item.location))].map((location) => `<option>${escapeHtml(location)}</option>`).join("")}</select></div>
          <div class="field"><label for="career-type">Type</label><select id="career-type"><option value="">All types</option>${[...new Set(positions.map((item) => item.type))].map((type) => `<option>${escapeHtml(type)}</option>`).join("")}</select></div>
        </div>
        <div id="career-results" class="public-grid three">${positionCards(positions)}</div>
      </div>
    </section>
  `;

  function bindFilters() {
    ["career-search", "career-group", "career-location", "career-type"].forEach((id) => {
      document.getElementById(id)?.addEventListener(id === "career-search" ? "input" : "change", applyFilters);
    });
    async function applyFilters() {
      const all = await DataService.all("positions");
      const search = document.getElementById("career-search").value.trim().toLowerCase();
      const group = document.getElementById("career-group").value;
      const location = document.getElementById("career-location").value;
      const type = document.getElementById("career-type").value;
      const filtered = all.filter((position) =>
        position.status === "open" &&
        (!position.closes || new Date(position.closes).getTime() >= Date.now()) &&
        (!search || position.title.toLowerCase().includes(search)) &&
        (!group || position.group === group) &&
        (!location || position.location === location) &&
        (!type || position.type === type)
      );
      document.getElementById("career-results").innerHTML = positionCards(filtered);
    }
  }
}

function positionCards(positions) {
  if (!positions.length) return '<div class="empty-state">No items yet.</div>';
  return positions.map((position) => `
    <article class="card">
      <h2><a href="#/careers/${encodeURIComponent(position.id)}">${escapeHtml(position.title)}</a></h2>
      <p>${escapeHtml(position.group)}</p>
      <p>${escapeHtml(position.location)} · ${escapeHtml(position.type)}</p>
      ${position.closes ? `<p>Closing date: ${escapeHtml(position.closes)}</p>` : ""}
      <a class="button secondary" href="#/careers/${encodeURIComponent(position.id)}">View position</a>
    </article>
  `).join("");
}

export async function renderPosition({ params }) {
  const position = await DataService.get("positions", params.positionId);
  if (!position || position.status !== "open" || (position.closes && new Date(position.closes).getTime() < Date.now())) {
    return `<section class="container card"><h1 id="page-heading" tabindex="-1">Position unavailable</h1><p>This position is not accepting applications.</p></section>`;
  }
  return `
    <section class="container public-section">
      <h1 id="page-heading" tabindex="-1">${escapeHtml(position.title)}</h1>
      <p>${escapeHtml(position.group)} · ${escapeHtml(position.location)} · ${escapeHtml(position.type)}</p>
      <article class="card">
        <h2>Summary</h2><p>${escapeHtml(position.summary)}</p>
        <h2>Responsibilities</h2>${position.responsibilities?.length ? `<ul>${position.responsibilities.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>` : "<p>Details to be provided by HR.</p>"}
        <h2>Qualifications</h2>${position.qualifications?.length ? `<ul>${position.qualifications.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>` : "<p>Details to be provided by HR.</p>"}
        <h2>Required documents</h2><ul>${position.requiredDocs.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>
        <h2>Background checks</h2><ul>${position.requiredChecks.map((item) => `<li>${escapeHtml(formatCheck(item))}</li>`).join("")}</ul>
        <h2>Hiring steps</h2><ol><li>Application received</li><li>Under review</li><li>Shortlisted</li><li>Interview</li><li>Documents and pre-employment checks</li><li>Final review</li><li>Job offer and onboarding</li></ol>
      </article>
      <a class="button" href="#/careers/${encodeURIComponent(position.id)}/apply">Apply</a>
    </section>
  `;
}

function formatCheck(value) {
  return value.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpper());
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  })[character]);
}
