# Spendwise — Personal Finance Workspace

Spendwise is a responsive personal-finance dashboard for tracking income, expenses, monthly spending limits, and cash-flow patterns in Nigerian naira (NGN).

**Live app:** https://expense-tracker-git-main-deejayjohnkay-1047s-projects.vercel.app/  
**Portfolio:** https://johnkay-fundz-showcase.vercel.app/  
**Source:** https://github.com/JohnkayFundz/expense-tracker

## Product features

- At-a-glance balance, total income, and total expenses
- Add, edit, search, filter, and delete transactions
- Transaction date-range filtering
- Expense categories and six-month income-versus-expense trends
- Monthly spending limit with remaining/over-budget feedback
- CSV export and validated JSON backup/restore
- Responsive desktop and mobile layouts
- Light/dark theme preference
- Keyboard skip navigation and accessible status announcements
- Local-first storage: the app works without creating an account
- Optional Supabase sign-in and **manual** cross-device sync

## Data and privacy model

Spendwise starts with an empty workspace in a new browser. It does not seed demo income, expenses, or budgets.

- Transactions and the monthly budget are stored in that browser's local storage by default.
- Signing in does not automatically upload local financial records. The user must select **Sync this device**.
- Signing out does not erase the browser's local records.
- CSV export is for spreadsheet/reporting use. JSON backup includes transactions and the monthly budget and can be restored after validation and confirmation.
- JSON backups are not encrypted by the app. Keep downloaded backups private.
- Clearing browser storage or changing browsers/devices can make local-only records unavailable. Export a backup regularly.
- Optional cloud sync uses Supabase Auth and the transactions and monthly_budgets tables. The SQL migrations enable row-level security and user-scoped policies. The browser contains only the Supabase publishable/anon key; never place a service-role key or other privileged secret in client code.
- Cloud sync is a manual merge, not a real-time bank feed. Transaction deletions are synchronized using tombstones to prevent an older device from silently restoring a deleted row.

Spendwise is a personal tracking tool, not a bank, accounting service, or official financial statement.

## Run locally

No build step is required. Serve the repository root with any static web server, for example:

```bash
python -m http.server 4173
```

Then open http://127.0.0.1:4173.

Opening index.html directly may work for local-only use, but a local HTTP server is recommended for browser storage and Supabase authentication flows.

## Optional Supabase setup

1. Create or select the dedicated Supabase project for Spendwise.
2. Apply the SQL files in supabase/migrations/ in filename order.
3. Configure the Supabase project URL and publishable/anon key in cloud.js.
4. Configure the Supabase Auth site URL and allowed redirect URLs for the local and production app origins.
5. Verify the table policies with two separate user accounts before enabling cloud sync for real financial records.

Do not use a service-role key in cloud.js, HTML, GitHub, or any browser-delivered asset. Keep database access protected by the included row-level security policies.

## Quality checks

The Playwright suite covers transaction creation/editing/deletion, search, date filtering, budget calculations, JSON backup/restore, CSV formula-injection protection, keyboard navigation, and mobile viewport overflow.

```bash
npm install --no-save --package-lock=false @playwright/test@1.56.1
npx playwright install chromium
npm run test:e2e
```

GitHub Actions runs syntax checks and desktop/mobile browser tests on pushes and pull requests to main.

## Project structure

```text
expense-tracker/
├── index.html
├── style.css
├── script.js
├── cloud.js
├── supabase/
│   └── migrations/
├── tests/
│   └── spendwise.spec.js
├── playwright.config.js
├── vercel.json
└── README.md
```

## Technology

- HTML5, CSS3, vanilla JavaScript
- Browser localStorage
- Supabase Auth and Postgres (optional manual sync)
- Playwright for end-to-end testing
- GitHub Actions for validation
- Vercel for static hosting

## License

MIT
