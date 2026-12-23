/* =========================================================
   Income & Expense Tracker - script.js
   Plain JavaScript (ES6+), no frameworks.
   ========================================================= */

// ---------- 1. Constants ----------

// Keys used to store data in localStorage
const STORAGE_KEY = "moneytrack-transactions";
const THEME_KEY = "moneytrack-theme";

// Categories shown in the dropdown, depending on the type
const CATEGORIES = {
  income: ["Salary", "Freelance", "Business", "Investment", "Gift", "Other"],
  expense: ["Food", "Rent", "Transport", "Shopping", "Bills", "Health", "Entertainment", "Education", "Other"],
};

// Formats numbers as Indian Rupees, e.g. 2500 -> ₹2,500.00
const currencyFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
});

// ---------- 2. Grab elements from the page ----------
const form = document.getElementById("transactionForm");
const descriptionInput = document.getElementById("description");
const amountInput = document.getElementById("amount");
const categorySelect = document.getElementById("category");
const dateInput = document.getElementById("date");
const typeRadios = document.querySelectorAll('input[name="type"]');

const balanceEl = document.getElementById("balance");
const totalIncomeEl = document.getElementById("totalIncome");
const totalExpenseEl = document.getElementById("totalExpense");

const listEl = document.getElementById("transactionList");
const emptyStateEl = document.getElementById("emptyState");
const countEl = document.getElementById("transactionCount");

const themeToggle = document.getElementById("themeToggle");

// ---------- 3. App state ----------
// All transactions live in this array. It is loaded from localStorage.
let transactions = loadTransactions();

// ---------- 4. Helper functions ----------

/** Returns today's date as "YYYY-MM-DD" in the user's local time. */
function getToday() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now - offset).toISOString().split("T")[0];
}

/** Returns the selected type: "income" or "expense". */
function getSelectedType() {
  return document.querySelector('input[name="type"]:checked').value;
}

/** Formats "2026-12-11" as "11 Dec 2026". */
function formatDate(dateString) {
  const [year, month, day] = dateString.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/** Creates a simple unique id for each transaction. */
function createId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

// ---------- 5. localStorage ----------

/** Reads transactions from localStorage (or returns an empty list). */
function loadTransactions() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(saved) ? saved : [];
  } catch (error) {
    console.warn("Could not load saved transactions:", error);
    return [];
  }
}

/** Saves the current transactions to localStorage. */
function saveTransactions() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
  } catch (error) {
    console.warn("Could not save transactions:", error);
  }
}

// ---------- 6. Category dropdown ----------

/** Fills the category dropdown with options for the chosen type. */
function populateCategories(type) {
  categorySelect.innerHTML = '<option value="">Select a category</option>';

  CATEGORIES[type].forEach((category) => {
    const option = document.createElement("option");
    option.value = category;
    option.textContent = category;
    categorySelect.appendChild(option);
  });
}

// ---------- 7. Validation ----------

/** Shows an error message under a field and marks it red. */
function showError(input, message) {
  input.classList.add("is-invalid");
  document.getElementById(`${input.id}Error`).textContent = message;
}

/** Clears the error message for a field. */
function clearError(input) {
  input.classList.remove("is-invalid");
  document.getElementById(`${input.id}Error`).textContent = "";
}

/** Checks every field. Returns true if the form is valid. */
function validateForm() {
  let isValid = true;

  const description = descriptionInput.value.trim();
  const amount = parseFloat(amountInput.value);
  const date = dateInput.value;

  // Description
  if (description === "") {
    showError(descriptionInput, "Please enter a description.");
    isValid = false;
  } else if (description.length < 3) {
    showError(descriptionInput, "Description must be at least 3 characters.");
    isValid = false;
  } else {
    clearError(descriptionInput);
  }

  // Amount
  if (amountInput.value.trim() === "" || isNaN(amount)) {
    showError(amountInput, "Please enter an amount.");
    isValid = false;
  } else if (amount <= 0) {
    showError(amountInput, "Amount must be greater than 0.");
    isValid = false;
  } else if (amount > 100000000) {
    showError(amountInput, "Amount is too large.");
    isValid = false;
  } else {
    clearError(amountInput);
  }

  // Category
  if (categorySelect.value === "") {
    showError(categorySelect, "Please choose a category.");
    isValid = false;
  } else {
    clearError(categorySelect);
  }

  // Date
  if (date === "") {
    showError(dateInput, "Please pick a date.");
    isValid = false;
  } else if (date > getToday()) {
    showError(dateInput, "Date cannot be in the future.");
    isValid = false;
  } else {
    clearError(dateInput);
  }

  return isValid;
}

// ---------- 8. Rendering ----------

/** Updates the Balance, Income and Expense cards. */
function updateSummary() {
  const income = transactions
    .filter((t) => t.type === "income")
    .reduce((sum, t) => sum + t.amount, 0);

  const expense = transactions
    .filter((t) => t.type === "expense")
    .reduce((sum, t) => sum + t.amount, 0);

  const balance = income - expense;

  totalIncomeEl.textContent = currencyFormatter.format(income);
  totalExpenseEl.textContent = currencyFormatter.format(expense);
  balanceEl.textContent = currencyFormatter.format(balance);
}

/** Builds one <li> for a transaction. */
function createTransactionItem(transaction) {
  const { id, description, amount, category, type, date } = transaction;
  const sign = type === "income" ? "+" : "−";

  const li = document.createElement("li");
  li.className = `item item--${type}`;

  // Icon (first letter of the category)
  const icon = document.createElement("span");
  icon.className = "item__icon";
  icon.setAttribute("aria-hidden", "true");
  icon.textContent = category.charAt(0);

  // Description + category/date
  const info = document.createElement("div");
  info.className = "item__info";

  const desc = document.createElement("p");
  desc.className = "item__desc";
  desc.textContent = description; // textContent keeps user text safe

  const meta = document.createElement("p");
  meta.className = "item__meta";
  meta.textContent = `${category} • ${formatDate(date)}`;

  info.append(desc, meta);

  // Amount
  const amountEl = document.createElement("span");
  amountEl.className = "item__amount";
  amountEl.textContent = `${sign}${currencyFormatter.format(amount)}`;

  // Delete button
  const deleteBtn = document.createElement("button");
  deleteBtn.className = "item__delete";
  deleteBtn.type = "button";
  deleteBtn.dataset.id = id;
  deleteBtn.setAttribute("aria-label", `Delete ${description}`);
  deleteBtn.textContent = "✕";

  li.append(icon, info, amountEl, deleteBtn);
  return li;
}

/** Re-draws the whole list, the counter, the empty state and the cards. */
function render() {
  listEl.innerHTML = "";

  // Newest date first; if dates match, newest added first
  const sorted = [...transactions].sort(
    (a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt
  );

  sorted.forEach((transaction) => {
    listEl.appendChild(createTransactionItem(transaction));
  });

  // Show the empty-state message only when the list is empty
  const isEmpty = transactions.length === 0;
  emptyStateEl.classList.toggle("hidden", !isEmpty);
  listEl.classList.toggle("hidden", isEmpty);

  const count = transactions.length;
  countEl.textContent = `${count} ${count === 1 ? "item" : "items"}`;

  updateSummary();
}

// ---------- 9. Add & delete ----------

/** Runs when the form is submitted. */
function handleSubmit(event) {
  event.preventDefault(); // stop the page from reloading

  if (!validateForm()) return;

  const newTransaction = {
    id: createId(),
    description: descriptionInput.value.trim(),
    amount: Math.round(parseFloat(amountInput.value) * 100) / 100,
    category: categorySelect.value,
    type: getSelectedType(),
    date: dateInput.value,
    createdAt: Date.now(),
  };

  transactions.push(newTransaction);
  saveTransactions();
  render();
  resetForm();
}

/** Clears the form but keeps the selected type. */
function resetForm() {
  descriptionInput.value = "";
  amountInput.value = "";
  categorySelect.value = "";
  dateInput.value = getToday();
  [descriptionInput, amountInput, categorySelect, dateInput].forEach(clearError);
  descriptionInput.focus();
}

/** Removes a transaction by its id. */
function deleteTransaction(id) {
  const transaction = transactions.find((t) => t.id === id);
  if (!transaction) return;

  const confirmed = confirm(`Delete "${transaction.description}"?`);
  if (!confirmed) return;

  transactions = transactions.filter((t) => t.id !== id);
  saveTransactions();
  render();
}

// ---------- 10. Dark / light mode ----------

/** Applies a theme ("light" or "dark") to the page. */
function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  const isDark = theme === "dark";
  themeToggle.querySelector(".theme-toggle__icon").textContent = isDark ? "☀️" : "🌙";
  themeToggle.setAttribute("aria-label", isDark ? "Switch to light mode" : "Switch to dark mode");
}

/** Loads the saved theme, or follows the device setting. */
function initTheme() {
  let saved = null;
  try {
    saved = localStorage.getItem(THEME_KEY);
  } catch (error) {
    /* localStorage may be blocked - ignore */
  }

  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  applyTheme(saved || (prefersDark ? "dark" : "light"));
}

/** Switches between light and dark. */
function toggleTheme() {
  const current = document.documentElement.getAttribute("data-theme");
  const next = current === "dark" ? "light" : "dark";
  applyTheme(next);
  try {
    localStorage.setItem(THEME_KEY, next);
  } catch (error) {
    /* ignore */
  }
}

// ---------- 11. Event listeners ----------
form.addEventListener("submit", handleSubmit);

// Change the category list when the type changes
typeRadios.forEach((radio) => {
  radio.addEventListener("change", () => {
    populateCategories(getSelectedType());
    clearError(categorySelect);
  });
});

// Clear a field's error as soon as the user fixes it
[descriptionInput, amountInput, dateInput].forEach((input) => {
  input.addEventListener("input", () => clearError(input));
});
categorySelect.addEventListener("change", () => clearError(categorySelect));

// One listener for all delete buttons (event delegation)
listEl.addEventListener("click", (event) => {
  const button = event.target.closest(".item__delete");
  if (button) deleteTransaction(button.dataset.id);
});

themeToggle.addEventListener("click", toggleTheme);

// ---------- 12. Start the app ----------
function init() {
  initTheme();
  populateCategories(getSelectedType());
  dateInput.value = getToday();
  dateInput.max = getToday(); // no future dates in the picker
  render();
}

init();
