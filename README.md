# Spendwise — Expense Tracker

A responsive personal finance dashboard built with HTML, CSS, and vanilla JavaScript. Track income and expenses in Nigerian naira (NGN), understand your balance, review spending categories, and monitor a monthly expense budget.

**Live demo:** https://expense-tracker-git-main-deejayjohnkay-1047s-projects.vercel.app  
**Portfolio case study:** [docs/PORTFOLIO-CASE-STUDY.md](docs/PORTFOLIO-CASE-STUDY.md)

## Features

- Dashboard summary for total balance, income, and expenses
- Add income or expense transactions with description, amount, category, and date
- Search and filter transaction history
- Edit and delete transactions
- Export transactions to CSV for backup or spreadsheet review
- Automatic spending breakdown by category
- Monthly spending budget with current-month progress
- Light and dark themes with a saved preference
- Responsive layout for phones, tablets, and desktops
- Browser local storage for transactions and preferences
- No account, backend, external API, or paid service required

## Run locally

1. Clone or download this repository.
2. Open `index.html` in a modern browser.

The project uses plain HTML, CSS, and JavaScript, so there is no package installation or build step.

## Deployment

The production demo is hosted on Vercel and connected to this GitHub repository. Updates pushed to the configured production branch can trigger a new deployment.

## Privacy and data storage

Transaction records are stored in the current browser using `localStorage`; the app does not send transaction records to a backend. The page loads web fonts from Google Fonts when internet access is available.

Use **Export CSV** to make a local backup. Clearing browser storage or switching browsers/devices may remove or hide saved transactions. Records are not synchronized across devices. This is a personal tracking tool, not a bank account or official financial record.

## Project files

```text
expense-tracker/
├── index.html
├── style.css
├── script.js
├── docs/
│   └── PORTFOLIO-CASE-STUDY.md
├── README.md
└── LICENSE
```

## Technology

- HTML5
- CSS3
- Vanilla JavaScript (ES6+)
- Browser localStorage
- Vercel

## License

MIT
