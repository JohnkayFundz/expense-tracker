# Spendwise — Expense Tracker

A responsive, mobile-friendly personal finance dashboard built with HTML, CSS, and vanilla JavaScript. Track income and expenses in Nigerian naira (NGN), understand your balance, and review spending categories.

## Features

- Dashboard summary for total balance, income, and expenses
- Add income or expense transactions with description, amount, category, and date
- Search and filter transaction history
- Edit and delete transactions
- Export all transactions to a CSV file for a personal backup or spreadsheet review
- Automatic spending breakdown by category\n- Six-month income-versus-expense trend visualization\n- Transaction date-range filtering\n- Downloadable JSON backup and validated restore for transactions and budget
- Set a monthly spending budget and track progress against expenses in the current month
- Light and dark themes with a saved preference
- Responsive layout for phones, tablets, and desktops
- Browser local storage for transactions and theme preferences
- No account, backend, external API, or paid service required

## Run locally

1. Download or clone this repository.
2. Open `index.html` in a modern browser.

The project uses plain HTML, CSS, and JavaScript, so there is no package installation or build step.

## Deploy with GitHub Pages

1. Open the repository's **Settings → Pages**.
2. Choose **Deploy from a branch**.
3. Select the `main` branch and `/(root)`, then save.
4. Wait for GitHub Pages to publish the site.

## Privacy

Transaction records are stored in this browser using `localStorage`; the app does not send transaction records to a backend. The page loads web fonts from Google Fonts when internet access is available. Use **Export CSV** for spreadsheet analysis or **Backup** to download a restorable JSON copy of transactions and the monthly budget. **Restore** replaces the current browser data after confirmation; keep a backup before restoring. Clearing browser storage or switching browsers/devices may remove or hide saved transactions. This is a personal tracking tool, not a bank account or official financial record.

## Data portability\n\nSpendwise supports CSV export for reporting and JSON backup/restore for portability. Backups are user-managed files and are not encrypted by the app; store them somewhere private. Restoring a JSON backup replaces the current local transaction list and budget after validation and confirmation.\n\n## Project files

```text
expense-tracker/
├── index.html   # Dashboard and transaction form
├── style.css    # Responsive layout, themes, and components
├── script.js    # Transaction logic, storage, and summaries
├── README.md
└── LICENSE
```

## Technology

- HTML5
- CSS3
- Vanilla JavaScript (ES6+)
- Browser localStorage

## License

MIT
