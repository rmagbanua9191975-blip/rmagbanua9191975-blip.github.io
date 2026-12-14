import { DataService } from "../data/service.js";
import { watermark } from "../app.js";

export async function renderServices() {
  const services = (await DataService.all("services"))
    .filter((service) => service.active)
    .sort((a, b) => a.order - b.order);
  const groups = [...new Set(services.map((service) => service.group))];

  return `
    <section class="public-section band-gray-1">
      <div class="container">
        ${watermark("top-right", "220px")}
        <h1 id="page-heading" tabindex="-1">Services</h1>
        <p>Tell us about your site and requirements. We review every request and respond with a clear next step.</p>
        ${groups.map((group) => `
          <section class="service-group" aria-labelledby="group-${group.replace(/[^a-z0-9]/gi, "-").toLowerCase()}">
            <h2 class="section-heading" id="group-${group.replace(/[^a-z0-9]/gi, "-").toLowerCase()}">${group}</h2>
            <div class="public-grid three">
              ${services.filter((service) => service.group === group).map((service) => `
                <article class="card service-card">
                  <h3>${service.name}</h3>
                  <p>${service.description}</p>
                  <a class="button secondary" href="#/services/apply/${encodeURIComponent(service.id)}">Request this service</a>
                </article>
              `).join("")}
            </div>
          </section>
        `).join("")}
      </div>
    </section>
  `;
}
