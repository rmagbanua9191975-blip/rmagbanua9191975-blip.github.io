import { DataService } from "../data/service.js";

function statusLabel(status) {
  if (status === "achieved") return ["achieved", "✓", "Achieved"];
  if (status === "inprogress") return ["in-progress", "◷", "In progress"];
  return ["planned", "○", "Planned"];
}

export async function renderMilestones() {
  const milestones = (await DataService.all("milestones"))
    .filter((item) => item.visible)
    .sort((a, b) => a.order - b.order);

  return `
    <section class="public-section band-gray-1">
      <div class="container">
        <h1 id="page-heading" tabindex="-1">Milestones</h1>
        ${milestones.length ? `
          <div class="timeline">
            ${milestones.map((item) => {
              const [className, icon, label] = statusLabel(item.status);
              return `
                <article class="timeline-entry">
                  <div class="timeline-node" aria-hidden="true"></div>
                  <strong class="timeline-year">${item.year}</strong>
                  <div class="timeline-card card">
                    <p>${item.statement}</p>
                    <span class="status-chip ${className}"><span aria-hidden="true">${icon}</span>${label}</span>
                  </div>
                </article>
              `;
            }).join("")}
          </div>
        ` : '<div class="empty-state">No items yet.</div>'}
        <p class="footnote">Figures as reported by the company. Reporting period for service hours to be confirmed.</p>
      </div>
    </section>
  `;
}
