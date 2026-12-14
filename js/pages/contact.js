export async function renderContact() {
  return `
    <section class="public-section band-gray-1">
      <div class="container">
        <h1 id="page-heading" tabindex="-1">Contact</h1>
        <div class="public-grid three">
          <article class="card"><h2>General inquiries</h2><p><a href="mailto:info@demo.local">info@</a></p></article>
          <article class="card"><h2>Recruitment</h2><p><a href="mailto:recruitment@demo.local">recruitment@</a></p></article>
          <article class="card"><h2>Phone</h2><p>Phone number to be confirmed.</p></article>
        </div>
        <p>For security service requests, visit <a href="#/services">Services</a>.</p>
        <p>For job opportunities, visit <a href="#/careers">Careers</a>.</p>
      </div>
    </section>
  `;
}
