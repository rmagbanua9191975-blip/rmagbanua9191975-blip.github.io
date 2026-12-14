import { DataService } from "../data/service.js";
import { watermark } from "../app.js";

export async function renderHome() {
  const milestones = (await DataService.all("milestones"))
    .filter((item) => item.visible)
    .sort((a, b) => b.order - a.order)
    .slice(0, 4);

  const targetRows = [
    ["Security Force Member attendance", "99.8%", "Daily report"],
    ["Initial incident report", "100% within 30 minutes", "Real time"],
    ["Full investigation report", "Within 24 hours", "Per incident"],
    ["Client satisfaction", "At least 95%", "Quarterly survey"],
    ["Training compliance", "100%", "Annual verification"]
  ];

  return `
    <section class="public-hero public-band band-gray-1">
      <div class="container public-hero-inner">
        ${watermark("top-right", "260px")}
        <div>
          <p class="eyebrow">Cross Industry Business Protection Services</p>
          <h1 id="page-heading" tabindex="-1">Comprehensive risk, security and emergency management services</h1>
          <p>Delivered by trained and licensed Security Force Members.</p>
          <div class="row">
            <a class="button" href="#/services">Request Services</a>
            <a class="button secondary" href="#/careers">Join Our Team</a>
          </div>
        </div>
      </div>
    </section>
    <section class="public-section band-gray-2">
      <div class="container">
        <h2 class="section-heading">What we provide</h2>
        <div class="public-grid four">
          <article class="card"><h3>Security Personnel</h3><p>Deployment, supervision and emergency response support.</p></article>
          <article class="card"><h3>Monitoring and Alarms</h3><p>CCTV monitoring, operations center support and communications.</p></article>
          <article class="card"><h3>Risk and Compliance</h3><p>Security assessments, surveys, investigations and compliance support.</p></article>
          <article class="card"><h3>Emergency Management</h3><p>Planning, drills, liaison and advisory support.</p></article>
        </div>
      </div>
    </section>
    <section class="public-section band-gray-1">
      <div class="container">
        <h2 class="section-heading">People, Process, Technology</h2>
        <p>We do not apply one standard program to every client. We study your operations, risks and compliance obligations, then build a Security and Emergency Management Program around three elements: <strong>People</strong>, <strong>Process</strong> and <strong>Technology</strong>.</p>
        <div class="public-grid three">
          <article><h3>People</h3><p>Trained, licensed and motivated security practitioners.</p></article>
          <article><h3>Process</h3><p>Defined procedures, post orders and escalation matrices.</p></article>
          <article><h3>Technology</h3><p>CCTV, video analytics, guard-tour systems and digital dashboards.</p></article>
        </div>
        <p>Service levels and performance indicators are agreed with you in writing before the contract is signed.</p>
      </div>
    </section>
    <section class="public-section band-gray-3">
      <div class="container">
        <h2 class="section-heading">Service targets</h2>
        <div class="table-wrap">
          <table>
            <caption>Targets are agreed per client before contract signing.</caption>
            <thead><tr><th scope="col">Area</th><th scope="col">Target</th><th scope="col">Frequency</th></tr></thead>
            <tbody>${targetRows.map((row) => `<tr>${row.map((cell) => `<td>${cell}</td>`).join("")}</tr>`).join("")}</tbody>
          </table>
        </div>
      </div>
    </section>
    <section class="public-section band-gray-2">
      <div class="container">
        <h2 class="section-heading">Statistics</h2>
        <div class="stat-grid">
          <article><strong>69</strong><span>Years of service, since 1957</span></article>
          <article><strong>3,700</strong><span>Active personnel</span></article>
          <article><strong>20.0 million</strong><span>Service hours delivered</span></article>
        </div>
        <p class="footnote">Figures reported by the company as of October 2026. Reporting period for service hours to be confirmed.</p>
      </div>
    </section>
    <section class="public-section band-gray-1">
      <div class="container">
        <h2 class="section-heading">Milestones</h2>
        ${milestones.length ? `<div class="milestone-preview">${milestones.map((item) => `<article><strong>${item.year}</strong><p>${item.statement}</p></article>`).join("")}</div>` : '<div class="empty-state">No items yet.</div>'}
        <a class="button secondary" href="#/milestones">View all milestones</a>
      </div>
    </section>
    <section class="public-section careers-band band-gray-3">
      <div class="container careers-callout">
        ${watermark("top-right", "200px")}
        <h2 class="section-heading">Join Our Team</h2>
        <p>Join a security and business protection organization built on discipline, training and integrity. Create an account to apply and follow every step of your application.</p>
        <a class="button" href="#/careers">Explore careers</a>
      </div>
    </section>
  `;
}
