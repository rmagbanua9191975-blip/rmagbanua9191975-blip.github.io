import { watermark } from "../app.js";

export async function renderAbout() {
  return `
    <section class="public-section band-gray-1">
      <div class="container">
        ${watermark("top-right", "220px")}
        <h1 id="page-heading" tabindex="-1">About</h1>
        <h2 class="section-heading">Approach</h2>
        <p>We do not apply one standard program to every client. We study your operations, risks and compliance obligations, then build a Security and Emergency Management Program around three elements: <strong>People</strong>, <strong>Process</strong> and <strong>Technology</strong>.</p>
        <div class="public-grid three">
          <article><h3>People</h3><p>Trained, licensed and motivated security practitioners.</p></article>
          <article><h3>Process</h3><p>Defined procedures, post orders and escalation matrices.</p></article>
          <article><h3>Technology</h3><p>CCTV, video analytics, guard-tour systems and digital dashboards.</p></article>
        </div>
        <p>Service levels and performance indicators are agreed with you in writing before the contract is signed.</p>
        <h2 class="section-heading">Core duties</h2>
        <p>Our Security Force Members perform security and emergency duties only. We do not assign them to parking, service crew, lost-and-found, key control or package checking. This follows the PNP-SOSIA Memorandum Advisory dated December 14, 2023.</p>
        <h2 class="section-heading">Emergency preparedness</h2>
        <p>We support clients through typhoons, earthquakes, floods and transport strikes with manpower contingency plans and site-specific support. We assist with fire, earthquake, workplace-threat and evacuation drills, coordinate with police and fire services, and support your emergency and crisis management teams. Where required, we issue monthly scam and fraud advisories, weather alerts and threat analysis tailored to your needs.</p>
        <h2 class="section-heading">Industries served</h2>
        <p>Diplomatic and international organizations · Education · Logistics and manufacturing · Pharma and power · BPO (24/7 coverage)</p>
        <h2 class="section-heading">Organization</h2>
        <p>Soliman Security Services, Inc. provides the core security and emergency management services. The wider group includes specialized security operations, training, manpower and fleet support entities. Entity names and roles are presented without personal staff information.</p>
      </div>
    </section>
  `;
}
