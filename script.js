(() => {
  "use strict";

  const STORAGE_KEY = "spendwise.transactions.v1";
  const THEME_KEY = "darkMode";
  const BUDGET_KEY = "spendwise.monthlyBudget.v1";
  const DELETED_KEY = "spendwise.deletedTransactions.v1";
  const CATEGORIES = {
    expense: ["Food & Dining", "Transport", "Shopping", "Bills", "Health", "Education", "Entertainment", "Home", "Other"],
    income: ["Salary", "Freelance", "Business", "Investment", "Gift", "Other"]
  };
  const state = { transactions: [], filter: "all", search: "", dateFrom: "", dateTo: "", type: "expense", toastTimer: null, editingId: null, monthlyBudget: 0 };

  const $ = (selector) => document.querySelector(selector);
  const els = {
    balance: $("#balanceValue"),
    income: $("#incomeValue"),
    expense: $("#expenseValue"),
    count: $("#transactionCount"),
    list: $("#transactionList"),
    breakdown: $("#categoryBreakdown"),
    form: $("#transactionForm"),
    description: $("#description"),
    amount: $("#amount"),
    category: $("#category"),
    date: $("#date"),
    type: $("#transactionType"),
    error: $("#formError"),
    search: $("#searchInput"),
    theme: $("#darkModeToggle"),
    themeIcon: $("#themeIcon"),
    today: $("#todayLabel"),
    toast: $("#toast"),
    exportButton: $("#exportCsv"),
    exportJson: $("#exportJson"),
    importJsonButton: $("#importJsonButton"),
    importJson: $("#importJson"),
    dateFrom: $("#dateFrom"),
    dateTo: $("#dateTo"),
    clearDateFilter: $("#clearDateFilter"),
    monthlyTrend: $("#monthlyTrend"),
    submitButton: $("#submitTransaction"),
    cancelEdit: $("#cancelEdit"),
    budgetForm: $("#budgetForm"),
    monthlyBudget: $("#monthlyBudget"),
    budgetSummary: $("#budgetSummary")
  };

  const money = (value) => new Intl.NumberFormat("en-NG", {
    style: "currency", currency: "NGN", minimumFractionDigits: 2, maximumFractionDigits: 2
  }).format(value);

  const MAX_MONEY = Number.MAX_SAFE_INTEGER / 100;
  const isValidDate = (value) => {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(`${value}T00:00:00`);
    return !Number.isNaN(date.getTime()) && localDateString(date) === value && value <= localDateString();
  };

  const localDateString = (date = new Date()) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  const formatDate = (value) => {
    const parts = String(value).split("-").map(Number);
    if (parts.length !== 3 || parts.some(Number.isNaN)) return "Date not set";
    return new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", year: "numeric" })
      .format(new Date(parts[0], parts[1] - 1, parts[2]));
  };

  const escapeHTML = (value) => String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);

  function loadTransactions() {
    try {
      const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      if (!Array.isArray(stored)) return [];
      return stored.filter((item) =>
        item && typeof item.id === "string" &&
        ["income", "expense"].includes(item.type) &&
        typeof item.description === "string" &&
        Number.isFinite(Number(item.amount)) && Number(item.amount) > 0 && Number(item.amount) <= MAX_MONEY &&
        typeof item.description === "string" && item.description.trim().length > 0 &&
        typeof item.category === "string" && item.category.trim().length > 0 && isValidDate(item.date)
      ).map((item) => ({ ...item, amount: Number(item.amount) }));
    } catch (error) {
      console.warn("Could not load saved transactions.", error);
      return [];
    }
  }

  function persistTransactions() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.transactions));
      return true;
    } catch (error) {
      console.error("Could not save transactions.", error);
      showToast("Could not save. Check your browser storage settings.");
      return false;
    }
  }

  function showToast(message) {
    els.toast.textContent = message;
    els.toast.classList.add("show");
    window.clearTimeout(state.toastTimer);
    state.toastTimer = window.setTimeout(() => els.toast.classList.remove("show"), 2600);
  }

  function updateSummary() {
    const income = state.transactions.reduce((sum, item) => sum + (item.type === "income" ? item.amount : 0), 0);
    const expenses = state.transactions.reduce((sum, item) => sum + (item.type === "expense" ? item.amount : 0), 0);
    els.balance.textContent = money(income - expenses);
    els.income.textContent = money(income);
    els.expense.textContent = money(expenses);
    els.count.textContent = `${state.transactions.length} ${state.transactions.length === 1 ? "record" : "records"}`;
  }

  function filteredTransactions() {
    const search = state.search.trim().toLocaleLowerCase();
    return [...state.transactions]
      .filter((item) => state.filter === "all" || item.type === state.filter)
      .filter((item) => !search || `${item.description} ${item.category} ${item.date}`.toLocaleLowerCase().includes(search))
      .filter((item) => (!state.dateFrom || item.date >= state.dateFrom) && (!state.dateTo || item.date <= state.dateTo))
      .sort((a, b) => b.date.localeCompare(a.date) || (b.createdAt || 0) - (a.createdAt || 0));
  }

  function renderTransactions() {
    const items = filteredTransactions();
    if (!items.length) {
      const hasTransactions = state.transactions.length > 0;
      const title = hasTransactions ? "No matching transactions" : "No transactions yet";
      const message = hasTransactions
        ? "Try a different search or filter to find what you need."
        : "Add your first income or expense to see your money activity here.";
      els.list.innerHTML = `<div class="empty-state"><span class="empty-icon" aria-hidden="true">↗</span><strong>${title}</strong><p>${message}</p></div>`;
      return;
    }

    els.list.innerHTML = items.map((item) => {
      const income = item.type === "income";
      const symbol = income ? "↙" : "↗";
      const amount = `${income ? "+" : "−"}${money(item.amount)}`;
      return `<article class="transaction-row">
        <span class="transaction-symbol ${item.type}" aria-hidden="true">${symbol}</span>
        <span class="transaction-copy"><strong>${escapeHTML(item.description)}</strong><small>${escapeHTML(item.category)} · ${formatDate(item.date)}</small></span>
        <span class="transaction-amount ${item.type}">${amount}</span>
        <span class="transaction-actions"><button class="edit-button" type="button" data-edit="${escapeHTML(item.id)}" aria-label="Edit ${escapeHTML(item.description)}" title="Edit transaction">Edit</button><button class="delete-button" type="button" data-delete="${escapeHTML(item.id)}" aria-label="Delete ${escapeHTML(item.description)}" title="Delete transaction">×</button></span>
      </article>`;
    }).join("");
  }

  function exportTransactions() {
    if (!state.transactions.length) {
      showToast("Add a transaction before exporting.");
      return;
    }
    const rows = [
      ["Date", "Type", "Description", "Category", "Amount (NGN)"],
      ...[...state.transactions]
        .sort((a, b) => a.date.localeCompare(b.date))
        .map((item) => [item.date, item.type, item.description, item.category, item.amount.toFixed(2)])
    ];
    const csv = rows.map((row) => row.map((value) => {
      const raw = String(value);
      const formulaSafe = /^[\u0000-\u0020]*[=+\-@]/.test(raw) ? "'" + raw : raw;
      const safe = formulaSafe.replace(/"/g, '""');
      return safe.includes(",") || safe.includes('"') || safe.includes("\r") || safe.includes("\n") ? '"' + safe + '"' : safe;
    }).join(",")).join("\r\n");
    const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `spendwise-transactions-${localDateString()}.csv`;
    link.style.display = "none";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast("CSV backup prepared for download.");
  }


  function exportJsonBackup() {
    const backup = { app: "Spendwise", schemaVersion: 1, exportedAt: new Date().toISOString(), transactions: state.transactions, monthlyBudget: state.monthlyBudget };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `spendwise-backup-${localDateString()}.json`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast("JSON backup downloaded.");
  }

  function importJsonBackup(file) {
    if (!file) return;
    if (!window.confirm("Restore this backup? It will replace the transactions and monthly budget currently saved in this browser.")) { els.importJson.value = ""; return; }
    if (file.size > 5 * 1024 * 1024) { showToast("Backup file is too large (maximum 5 MB)."); return; }
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const rows = Array.isArray(parsed) ? parsed : parsed?.transactions;
        if (!Array.isArray(rows) || rows.length > 10000) throw new Error("Invalid backup format.");
        const seenIds = new Set();
        const clean = rows.map((item) => {
          if (!item || !["income", "expense"].includes(item.type) ||
              typeof item.description !== "string" || !item.description.trim() ||
              !Number.isFinite(Number(item.amount)) || Number(item.amount) <= 0 || Number(item.amount) > MAX_MONEY ||
              typeof item.category !== "string" || !item.category.trim() ||
              !/^\d{4}-\d{2}-\d{2}$/.test(item.date) ||
              Number.isNaN(new Date(item.date + "T00:00:00").getTime()) || localDateString(new Date(item.date + "T00:00:00")) !== item.date || item.date > localDateString()) {
            throw new Error("Backup contains an invalid transaction.");
          }
          let id = typeof item.id === "string" && item.id.trim() ? item.id.trim() : "";
          if (!id || seenIds.has(id)) id = typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `tx-${Date.now()}-${Math.random().toString(16).slice(2)}`;
          seenIds.add(id);
          return {
            id,
            type: item.type, description: item.description.trim().slice(0, 80),
            amount: Math.round((Number(item.amount) + Number.EPSILON) * 100) / 100,
            category: item.category.trim().slice(0, 50), date: item.date,
            createdAt: Number(item.createdAt) || Date.now()
          };
        });
        const rawBudget = Array.isArray(parsed) ? state.monthlyBudget : Number(parsed.monthlyBudget ?? 0);
        if (!Number.isFinite(rawBudget) || rawBudget < 0 || rawBudget > MAX_MONEY) throw new Error("Backup contains an invalid monthly budget.");
        const nextBudget = Math.round((rawBudget + Number.EPSILON) * 100) / 100;
        const previous = state.transactions;
        const previousBudget = state.monthlyBudget;
        state.transactions = clean;
        state.monthlyBudget = nextBudget;
        if (!persistTransactions()) { state.transactions = previous; state.monthlyBudget = previousBudget; return; }
        try { localStorage.setItem(BUDGET_KEY, String(nextBudget)); }
        catch (error) {
          state.transactions = previous; state.monthlyBudget = previousBudget; persistTransactions();
          showToast("Could not restore budget. Existing data was kept."); return;
        }
        els.monthlyBudget.value = nextBudget || "";
        render();
        showToast(`Restored ${clean.length} transactions successfully.`);
      } catch (error) {
        showToast(error.message || "This backup file could not be read.");
      } finally {
        els.importJson.value = "";
      }
    };
    reader.onerror = () => showToast("Could not read the selected backup file.");
    reader.readAsText(file);
  }

  function renderMonthlyTrend() {
    const now = new Date();
    const months = [];
    for (let offset = 5; offset >= 0; offset -= 1) {
      const date = new Date(now.getFullYear(), now.getMonth() - offset, 1);
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
      const label = new Intl.DateTimeFormat("en-NG", { month: "short" }).format(date);
      const totals = state.transactions.filter((item) => item.date.slice(0, 7) === key)
        .reduce((acc, item) => { acc[item.type] += item.amount; return acc; }, { income: 0, expense: 0 });
      months.push({ key, label, ...totals });
    }
    const max = Math.max(1, ...months.flatMap((m) => [m.income, m.expense]));
    els.monthlyTrend.innerHTML = months.map((m) => {
      const incomeHeight = Math.max(m.income ? 4 : 0, (m.income / max) * 76);
      const expenseHeight = Math.max(m.expense ? 4 : 0, (m.expense / max) * 76);
      return `<div class="trend-month" title="${m.label}: income ${money(m.income)}, expenses ${money(m.expense)}">
        <div class="trend-bars" aria-hidden="true"><span class="trend-bar income-bar" style="height:${incomeHeight}%"></span><span class="trend-bar expense-bar" style="height:${expenseHeight}%"></span></div>
        <small>${m.label}</small></div>`;
    }).join("");
  }

  function renderCategoryBreakdown() {
    const totals = state.transactions
      .filter((item) => item.type === "expense")
      .reduce((result, item) => {
        result[item.category] = (result[item.category] || 0) + item.amount;
        return result;
      }, {});
    const categories = Object.entries(totals).sort((a, b) => b[1] - a[1]).slice(0, 5);
    if (!categories.length) {
      els.breakdown.innerHTML = '<div class="insight-empty">Your spending categories will appear here after you add an expense.</div>';
      return;
    }
    const maximum = categories[0][1];
    els.breakdown.innerHTML = categories.map(([category, total]) => {
      const width = maximum > 0 ? Math.max(4, (total / maximum) * 100) : 0;
      return `<div class="category-item"><div class="category-topline"><span>${escapeHTML(category)}</span><strong>${money(total)}</strong></div><div class="progress-track" role="progressbar" aria-label="${escapeHTML(category)} spending" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(width)}"><div class="progress-fill" style="width:${width}%"></div></div></div>`;
    }).join("");
  }

  function render() {
    updateSummary();
    renderTransactions();
    renderCategoryBreakdown();
    renderBudget();
  }

  function currentMonthExpenses() {
    const month = localDateString().slice(0, 7);
    return state.transactions
      .filter((item) => item.type === "expense" && item.date.slice(0, 7) === month)
      .reduce((sum, item) => sum + item.amount, 0);
  }

  function renderBudget() {
    if (!state.monthlyBudget) {
      els.budgetSummary.innerHTML = '<p class="insight-empty">Set a budget to track your spending this month.</p>';
      return;
    }
    const spent = currentMonthExpenses();
    const remaining = state.monthlyBudget - spent;
    const percentage = Math.min(100, (spent / state.monthlyBudget) * 100);
    const over = remaining < 0;
    els.budgetSummary.innerHTML = `<div class="budget-values"><span>Spent this month</span><strong>${money(spent)} / ${money(state.monthlyBudget)}</strong></div><div class="progress-track budget-track" role="progressbar" aria-label="Monthly budget used" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(percentage)}"><div class="progress-fill ${over ? "over-budget" : ""}" style="width:${percentage}%"></div></div><p class="budget-remaining ${over ? "over-budget-text" : ""}">${over ? `You are ${money(Math.abs(remaining))} over budget.` : `${money(remaining)} remaining this month.`}</p>`;
  }

  function resetEditor() {
    state.editingId = null;
    els.form.reset();
    els.date.value = localDateString();
    setType("expense");
    els.submitButton.innerHTML = 'Save transaction <span aria-hidden="true">↗</span>';
    els.cancelEdit.hidden = true;
    els.error.hidden = true;
  }

  function startEditing(id) {
    const item = state.transactions.find((transaction) => transaction.id === id);
    if (!item) return;
    state.editingId = id;
    els.description.value = item.description;
    els.amount.value = item.amount;
    els.date.value = item.date;
    setType(item.type);
    updateCategories(item.category);
    els.submitButton.textContent = "Update transaction";
    els.cancelEdit.hidden = false;
    els.error.hidden = true;
    $("#addTransaction").scrollIntoView({ behavior: "smooth", block: "start" });
    els.description.focus({ preventScroll: true });
  }

  function updateCategories(preferredValue) {
    const choices = CATEGORIES[state.type];
    els.category.innerHTML = choices.map((category) => `<option value="${escapeHTML(category)}">${escapeHTML(category)}</option>`).join("");
    if (preferredValue && choices.includes(preferredValue)) els.category.value = preferredValue;
  }

  function setType(type) {
    if (!["income", "expense"].includes(type)) return;
    state.type = type;
    els.type.value = type;
    document.querySelectorAll("[data-type]").forEach((button) => {
      const active = button.dataset.type === type;
      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", String(active));
    });
    updateCategories();
  }

  function setFilter(filter) {
    state.filter = filter;
    document.querySelectorAll("[data-filter]").forEach((button) => {
      const active = button.dataset.filter === filter;
      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", String(active));
    });
    renderTransactions();
  }

  function setTheme(isDark, save = true) {
    document.body.classList.toggle("dark-mode", isDark);
    els.theme.setAttribute("aria-pressed", String(isDark));
    els.theme.setAttribute("aria-label", isDark ? "Switch to light theme" : "Switch to dark theme");
    els.themeIcon.textContent = isDark ? "☀" : "☾";
    if (save) {
      try { localStorage.setItem(THEME_KEY, isDark ? "enabled" : "disabled"); } catch (error) {
        console.warn("Could not save theme preference.", error);
      }
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    const description = els.description.value.trim();
    const amount = Number(els.amount.value);
    const category = els.category.value;
    const date = els.date.value;
    if (!description) return showError("Please enter a description.");
    if (!Number.isFinite(amount) || amount <= 0 || amount > MAX_MONEY) return showError("Enter a valid amount within the supported limit.");
    if (!isValidDate(date)) return showError("Choose a valid date that is not in the future.");
    if (!category) return showError("Choose a category.");

    const roundedAmount = Math.round((amount + Number.EPSILON) * 100) / 100;
    const previous = state.transactions;
    if (state.editingId) {
      state.transactions = state.transactions.map((item) => item.id === state.editingId
        ? { ...item, description, amount: roundedAmount, category, date, type: state.type }
        : item);
    } else {
      state.transactions = [...state.transactions, {
        id: typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `tx-${Date.now()}-${Math.random().toString(16).slice(2)}`,
        description, amount: roundedAmount, category, date, type: state.type, createdAt: Date.now()
      }];
    }
    if (!persistTransactions()) {
      state.transactions = previous;
      return;
    }
    const wasEditing = Boolean(state.editingId);
    const savedType = state.type;
    resetEditor();
    render();
    showToast(wasEditing ? "Transaction updated." : `${savedType === "income" ? "Income" : "Expense"} saved successfully.`);
  }

  function showError(message) {
    els.error.textContent = message;
    els.error.hidden = false;
  }

  function handleDelete(id) {
    const transaction = state.transactions.find((item) => item.id === id);
    if (!transaction) return;
    const previous = state.transactions;
    let previousDeleted = [];
    try {
      previousDeleted = JSON.parse(localStorage.getItem(DELETED_KEY) || "[]");
      if (!Array.isArray(previousDeleted)) previousDeleted = [];
      if (!previousDeleted.includes(id)) localStorage.setItem(DELETED_KEY, JSON.stringify([...previousDeleted, id]));
    } catch (error) {
      showToast("Could not safely record this deletion. No changes were made.");
      return;
    }
    state.transactions = previous.filter((item) => item.id !== id);
    if (!persistTransactions()) {
      state.transactions = previous;
      try { localStorage.setItem(DELETED_KEY, JSON.stringify(previousDeleted)); } catch (error) { console.error(error); }
      return;
    }
    render();
    showToast("Transaction deleted. Cloud deletion will apply on your next sync.");
  }

  function initialize() {
    state.transactions = loadTransactions();
    try {
      const savedBudget = Number(localStorage.getItem(BUDGET_KEY));
      state.monthlyBudget = Number.isFinite(savedBudget) && savedBudget >= 0 && savedBudget <= MAX_MONEY ? savedBudget : 0;
    } catch (error) { console.warn("Budget preference unavailable.", error); }
    if (state.monthlyBudget) els.monthlyBudget.value = state.monthlyBudget;
    els.date.value = localDateString();
    els.today.textContent = new Intl.DateTimeFormat("en-NG", { weekday: "short", day: "numeric", month: "short", year: "numeric" }).format(new Date());
    updateCategories();
    render();

    let savedTheme = "disabled";
    try { savedTheme = localStorage.getItem(THEME_KEY) || "disabled"; } catch (error) { console.warn("Theme preference unavailable.", error); }
    setTheme(savedTheme === "enabled", false);

    els.form.addEventListener("submit", handleSubmit);
    els.cancelEdit.addEventListener("click", resetEditor);
    els.budgetForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const value = Number(els.monthlyBudget.value);
      if (!Number.isFinite(value) || value <= 0 || value > MAX_MONEY) return showToast("Enter a valid budget within the supported limit.");
      const nextBudget = Math.round((value + Number.EPSILON) * 100) / 100;
      try { localStorage.setItem(BUDGET_KEY, String(nextBudget)); }
      catch (error) { showToast("Could not save budget. Check browser storage settings."); return; }
      state.monthlyBudget = nextBudget;
      renderBudget();
      showToast("Monthly budget saved.");
    });
    els.description.addEventListener("input", () => { els.error.hidden = true; });
    els.amount.addEventListener("input", () => { els.error.hidden = true; });
    els.search.addEventListener("input", (event) => {
      state.search = event.target.value;
      renderTransactions();
    });
    document.querySelectorAll("[data-filter]").forEach((button) => button.addEventListener("click", () => setFilter(button.dataset.filter)));
    document.querySelectorAll("[data-type]").forEach((button) => button.addEventListener("click", () => setType(button.dataset.type)));
    els.list.addEventListener("click", (event) => {
      const editButton = event.target.closest("[data-edit]");
      const deleteButton = event.target.closest("[data-delete]");
      if (editButton) startEditing(editButton.dataset.edit);
      if (deleteButton) handleDelete(deleteButton.dataset.delete);
    });
    els.theme.addEventListener("click", () => setTheme(!document.body.classList.contains("dark-mode")));
    els.exportButton.addEventListener("click", exportTransactions);
    els.exportJson.addEventListener("click", exportJsonBackup);
    els.importJsonButton.addEventListener("click", () => els.importJson.click());
    els.importJson.addEventListener("change", (event) => importJsonBackup(event.target.files?.[0]));
    els.dateFrom.addEventListener("change", (event) => { state.dateFrom = event.target.value; renderTransactions(); });
    els.dateTo.addEventListener("change", (event) => { state.dateTo = event.target.value; renderTransactions(); });
    els.clearDateFilter.addEventListener("click", () => { state.dateFrom = ""; state.dateTo = ""; els.dateFrom.value = ""; els.dateTo.value = ""; renderTransactions(); });
    $("#jumpToForm").addEventListener("click", () => {
      $("#addTransaction").scrollIntoView({ behavior: "smooth", block: "start" });
      window.setTimeout(() => els.description.focus({ preventScroll: true }), 250);
    });
  }

  window.addEventListener("spendwise:cloud-updated", () => {
    // Cloud sync has already persisted the merged records; refresh the in-memory
    // view so the dashboard reflects them without a manual page reload.
    state.transactions = loadTransactions();
    try {
      const savedBudget = Number(localStorage.getItem(BUDGET_KEY));
      state.monthlyBudget = Number.isFinite(savedBudget) && savedBudget >= 0 && savedBudget <= MAX_MONEY ? savedBudget : 0;
    } catch (error) {
      console.warn("Budget preference unavailable after cloud sync.", error);
    }
    els.monthlyBudget.value = state.monthlyBudget || "";
    render();
  });

  document.addEventListener("DOMContentLoaded", initialize);
})();
