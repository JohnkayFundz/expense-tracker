# Spendwise — Portfolio Case Study

## Project overview

Spendwise is a responsive personal expense-tracking dashboard designed to help individuals understand their income, expenses, available balance, and monthly spending.

**Live demo:** https://expense-tracker-git-main-deejayjohnkay-1047s-projects.vercel.app  
**Source code:** https://github.com/JohnkayFundz/expense-tracker

## The problem

People who track their money in notes or scattered spreadsheets can find it difficult to see how much they earn, where their money goes, and whether their spending is within a monthly limit.

## The solution

I built Spendwise as a lightweight browser-based finance tracker. It provides a single dashboard for recording transactions, reviewing spending categories, setting a monthly expense limit, and exporting records for backup.

## Core features

- Financial overview showing income, expenses, and calculated balance.
- Add, edit, and delete income and expense transactions.
- Transaction search and filtering.
- Spending totals grouped by category.
- Monthly expense budget and current-month progress.
- CSV export for backup and spreadsheet review.
- Light and dark appearance modes.
- Responsive interface for desktop, tablet, and mobile layouts.
- Browser-based persistence using localStorage.

## Technology

- HTML5 for structure.
- CSS3 for styling, responsive layouts, and themes.
- Vanilla JavaScript (ES6+) for application logic and calculations.
- Browser localStorage for local persistence.
- Vercel for production hosting and deployment from GitHub.

## Validation

The live application was manually tested in a browser. The following user flows were verified:

| Test | Result |
|---|---|
| Add an income transaction | Passed |
| Add an expense transaction | Passed |
| Recalculate income, expenses, and balance | Passed |
| Edit a transaction and recalculate totals | Passed |
| Update category spending breakdown | Passed |
| Save and display a monthly budget | Passed |
| Retain records after a page refresh | Passed |
| Export transaction records as CSV | Passed |
| Delete a transaction and recalculate totals | Passed |
| Open the production deployment | Passed |

## Important product limitation

Spendwise is currently a single-browser personal tracking tool, not a multi-user cloud finance service. Transactions and the budget are stored locally in the user's browser. They are not synchronized across devices and are not stored in a server database. Clearing browser storage or changing browsers/devices can make the records unavailable. Users should export CSV backups.

The application is not a bank account, payment service, accounting system, or source of regulated financial advice.

## What I learned

This project demonstrates practical frontend development: building a responsive interface, managing application state, validating user input, calculating derived financial totals, persisting data locally, and supporting export workflows.

## Potential next improvements

- Add automated tests for transaction calculations and storage.
- Improve accessibility and keyboard navigation.
- Add optional account-based cloud synchronization with secure authentication and a database.
- Add import and restore from CSV.
- Add richer date-range reports and budget history.

## Developer

**John Kalumba — JohnKay Fundz**  
Frontend / JavaScript Developer  
GitHub: https://github.com/JohnkayFundz
