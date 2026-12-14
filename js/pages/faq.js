import { DataService } from "../data/service.js";

export async function renderFaq() {
  const items = (await DataService.all("faq"))
    .filter((item) => item.active)
    .sort((a, b) => (a.order || 0) - (b.order || 0));

  setTimeout(() => {
    document.querySelectorAll(".faq-button").forEach((button) => {
      button.addEventListener("click", () => {
        const expanded = button.getAttribute("aria-expanded") === "true";
        button.setAttribute("aria-expanded", String(!expanded));
        document.getElementById(button.getAttribute("aria-controls")).hidden = expanded;
      });
    });
  }, 0);

  return `
    <section class="public-section band-gray-1">
      <div class="container">
        <h1 id="page-heading" tabindex="-1">Frequently Asked Questions</h1>
        ${items.length ? `<div class="faq-list">${items.map((item, index) => `
          <div class="faq-item">
            <h2><button type="button" class="faq-button" aria-expanded="false" aria-controls="faq-answer-${index}" id="faq-question-${index}">
              ${item.question}
            </button></h2>
            <div class="faq-answer" id="faq-answer-${index}" role="region" aria-labelledby="faq-question-${index}" hidden>${item.answer}</div>
          </div>
        `).join("")}</div>` : '<div class="empty-state">No items yet.</div>'}
      </div>
    </section>
  `;
}
