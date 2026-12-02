export function renderErrorPage(): string {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Service Interrupted — LabSync</title>
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
    <style>
      body { font: 15px/1.6 Inter, system-ui, -apple-system, sans-serif; background: #F5F2EB; color: #242C27; display: grid; place-items: center; min-height: 100vh; margin: 0; padding: 1.5rem; }
      .card { max-width: 30rem; width: 100%; background: #FFFFFF; border: 1px solid #DEDBD1; border-radius: 0.75rem; padding: 2.25rem; text-align: center; box-shadow: 0 2px 12px rgba(16, 42, 67, 0.06); }
      .brand { display: inline-flex; align-items: center; gap: 0.5rem; font-weight: 800; font-size: 1.125rem; letter-spacing: -0.02em; margin-bottom: 1.25rem; color: #26352F; }
      .brand span { color: #315B49; }
      h1 { font-size: 1.25rem; margin: 0 0 0.5rem; color: #26352F; }
      p { color: #526375; margin: 0 0 1.5rem; font-size: 0.9375rem; }
      .actions { display: flex; gap: 0.625rem; justify-content: center; flex-wrap: wrap; }
      a, button { padding: 0.5625rem 1.125rem; border-radius: 0.5rem; font: 500 0.875rem/1.25 inherit; cursor: pointer; text-decoration: none; border: 1px solid transparent; }
      .primary { background: #315B49; color: #FFFFFF; }
      .secondary { background: #FFFFFF; color: #26352F; border-color: #D2CEC2; }
    </style>
  </head>
  <body>
    <div class="card">
      <div class="brand">Lab<span>Sync</span></div>
      <h1>Unable to complete request</h1>
      <p>An unexpected error occurred while loading this page. No internal details have been exposed. Please refresh or return to the equipment directory.</p>
      <div class="actions">
        <button class="primary" onclick="location.reload()">Try again</button>
        <a class="secondary" href="/">Return to Discover</a>
      </div>
    </div>
  </body>
</html>`;
}
