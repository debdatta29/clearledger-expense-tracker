// ClearLedger — Standalone Vanilla JavaScript Expense Tracker
// Uses LocalStorage so your data persists after refreshing the page.

const STORAGE_KEY = "clearledger_standalone_v1";
const THEME_KEY = "clearledger_standalone_theme";

const EXPENSE_CATEGORIES = [
  { name: "Food & Dining", color: "#0f766e" },
  { name: "Housing & Rent", color: "#1d4ed8" },
  { name: "Transport", color: "#b45309" },
  { name: "Utilities & Bills", color: "#4338ca" },
  { name: "Shopping", color: "#be123c" },
  { name: "Health & Fitness", color: "#15803d" },
  { name: "Entertainment", color: "#7e22ce" },
  { name: "Other", color: "#475569" },
];

const INCOME_CATEGORIES = [
  { name: "Salary", color: "#15803d" },
  { name: "Freelance", color: "#0f766e" },
  { name: "Investments", color: "#1d4ed8" },
  { name: "Bonus", color: "#b45309" },
  { name: "Refund", color: "#4338ca" },
  { name: "Other", color: "#475569" },
];

let currentType = "expense";
let transactions = loadTransactions();

// DOM references
const form = document.getElementById("transactionForm");
const amountInput = document.getElementById("amountInput");
const categorySelect = document.getElementById("categorySelect");
const dateInput = document.getElementById("dateInput");
const descriptionInput = document.getElementById("descriptionInput");
const formError = document.getElementById("formError");
const submitBtn = document.getElementById("submitBtn");
const segButtons = document.querySelectorAll(".seg-btn");

const totalBalanceEl = document.getElementById("totalBalance");
const totalIncomeEl = document.getElementById("totalIncome");
const totalExpensesEl = document.getElementById("totalExpenses");
const savingsRateEl = document.getElementById("savingsRate");
const incomeCountEl = document.getElementById("incomeCount");
const expenseCountEl = document.getElementById("expenseCount");

const donutChartEl = document.getElementById("donutChart");
const donutTotalEl = document.getElementById("donutTotal");
const categoryBreakdownEl = document.getElementById("categoryBreakdown");

const transactionBody = document.getElementById("transactionBody");
const historyCountEl = document.getElementById("historyCount");
const emptyStateEl = document.getElementById("emptyState");
const monthFilterEl = document.getElementById("monthFilter");
const searchInputEl = document.getElementById("searchInput");
const typeFilterEl = document.getElementById("typeFilter");
const clearAllBtn = document.getElementById("clearAllBtn");
const themeToggleBtn = document.getElementById("themeToggle");

function getTodayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatMoney(amount) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

function loadTransactions() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveTransactions() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
}

function populateCategories(type) {
  const list = type === "expense" ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;
  categorySelect.textContent = "";
  list.forEach((cat) => {
    const option = document.createElement("option");
    option.value = cat.name;
    option.textContent = cat.name;
    categorySelect.appendChild(option);
  });
}

function updateMonthDropdown() {
  const selected = monthFilterEl.value;
  const months = Array.from(new Set(transactions.map((t) => t.date.slice(0, 7)))).sort((a, b) =>
    b.localeCompare(a)
  );
  monthFilterEl.textContent = "";

  const allOpt = document.createElement("option");
  allOpt.value = "all";
  allOpt.textContent = "All time";
  monthFilterEl.appendChild(allOpt);

  months.forEach((key) => {
    const [y, m] = key.split("-").map(Number);
    const label = new Date(y, m - 1, 1).toLocaleDateString("en-US", {
      month: "short",
      year: "numeric",
    });
    const opt = document.createElement("option");
    opt.value = key;
    opt.textContent = label;
    monthFilterEl.appendChild(opt);
  });

  if (months.includes(selected)) {
    monthFilterEl.value = selected;
  } else {
    monthFilterEl.value = "all";
  }
}

function getCategoryColor(name) {
  const match = EXPENSE_CATEGORIES.find((c) => c.name === name);
  return match ? match.color : "#475569";
}

function renderSummaryAndChart(periodList) {
  let income = 0;
  let expenses = 0;
  let incomeCount = 0;
  let expenseCount = 0;
  const byCategory = new Map();

  periodList.forEach((tx) => {
    if (tx.type === "income") {
      income += tx.amount;
      incomeCount += 1;
    } else {
      expenses += tx.amount;
      expenseCount += 1;
      byCategory.set(tx.category, (byCategory.get(tx.category) || 0) + tx.amount);
    }
  });

  const balance = income - expenses;
  const savingsRate = income > 0 ? ((income - expenses) / income) * 100 : 0;

  totalBalanceEl.textContent = formatMoney(balance);
  totalBalanceEl.className = "card-value mono" + (balance < 0 ? " expense-text" : "");
  totalIncomeEl.textContent = "+" + formatMoney(income);
  totalExpensesEl.textContent = "-" + formatMoney(expenses);
  savingsRateEl.textContent = `${savingsRate.toFixed(1)}%`;
  incomeCountEl.textContent = `${incomeCount} ${incomeCount === 1 ? "entry" : "entries"}`;
  expenseCountEl.textContent = `${expenseCount} ${expenseCount === 1 ? "entry" : "entries"}`;

  // Render SVG Donut Chart
  donutTotalEl.textContent = formatMoney(expenses);
  donutChartEl.textContent = "";
  categoryBreakdownEl.textContent = "";

  const svgNS = "http://www.w3.org/2000/svg";
  const radius = 80;
  const strokeWidth = 24;
  const circumference = 2 * Math.PI * radius;

  const track = document.createElementNS(svgNS, "circle");
  track.setAttribute("cx", "100");
  track.setAttribute("cy", "100");
  track.setAttribute("r", String(radius));
  track.setAttribute("fill", "none");
  track.setAttribute("stroke", "var(--border)");
  track.setAttribute("stroke-width", String(strokeWidth));
  donutChartEl.appendChild(track);

  const slices = Array.from(byCategory.entries())
    .map(([category, amount]) => ({
      category,
      amount,
      percentage: expenses > 0 ? (amount / expenses) * 100 : 0,
      color: getCategoryColor(category),
    }))
    .sort((a, b) => b.amount - a.amount);

  if (slices.length === 0) {
    const emptyMsg = document.createElement("p");
    emptyMsg.className = "section-subtitle";
    emptyMsg.textContent = "Add an expense to see your category breakdown.";
    categoryBreakdownEl.appendChild(emptyMsg);
    return;
  }

  let offset = 0;
  slices.forEach((slice) => {
    const segLength = (slice.percentage / 100) * circumference;
    const gap = slices.length > 1 ? 2 : 0;
    const drawLength = Math.max(0, segLength - gap);

    const circle = document.createElementNS(svgNS, "circle");
    circle.setAttribute("cx", "100");
    circle.setAttribute("cy", "100");
    circle.setAttribute("r", String(radius));
    circle.setAttribute("fill", "none");
    circle.setAttribute("stroke", slice.color);
    circle.setAttribute("stroke-width", String(strokeWidth));
    circle.setAttribute("stroke-dasharray", `${drawLength} ${circumference}`);
    circle.setAttribute("stroke-dashoffset", String(-offset));
    donutChartEl.appendChild(circle);
    offset += segLength;

    const item = document.createElement("div");
    item.className = "legend-item";

    const left = document.createElement("div");
    left.className = "legend-left";
    const swatch = document.createElement("span");
    swatch.className = "legend-swatch";
    swatch.style.backgroundColor = slice.color;
    const name = document.createElement("span");
    name.className = "legend-name";
    name.textContent = slice.category;
    left.append(swatch, name);

    const right = document.createElement("div");
    right.className = "legend-right mono";
    const pct = document.createElement("span");
    pct.className = "legend-pct";
    pct.textContent = `${slice.percentage.toFixed(0)}%`;
    const val = document.createElement("span");
    val.textContent = formatMoney(slice.amount);
    right.append(pct, val);

    item.append(left, right);
    categoryBreakdownEl.appendChild(item);
  });
}

function renderTable(periodList) {
  const query = searchInputEl.value.trim().toLowerCase();
  const typeFilter = typeFilterEl.value;

  const filtered = periodList
    .filter((tx) => {
      if (typeFilter !== "all" && tx.type !== typeFilter) return false;
      if (query) {
        const hay = `${tx.description} ${tx.category} ${tx.date}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    })
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);

  transactionBody.textContent = "";
  historyCountEl.textContent = `${filtered.length} ${filtered.length === 1 ? "entry" : "entries"}`;

  if (filtered.length === 0) {
    emptyStateEl.hidden = false;
    return;
  }

  emptyStateEl.hidden = true;
  filtered.forEach((tx) => {
    const tr = document.createElement("tr");

    const tdDesc = document.createElement("td");
    tdDesc.textContent = tx.description;

    const tdCat = document.createElement("td");
    tdCat.textContent = tx.category;

    const tdDate = document.createElement("td");
    tdDate.className = "mono";
    tdDate.textContent = tx.date;

    const tdAmount = document.createElement("td");
    tdAmount.className =
      "align-right mono " + (tx.type === "income" ? "income-text" : "expense-text");
    tdAmount.textContent = `${tx.type === "income" ? "+" : "-"}${formatMoney(tx.amount)}`;

    const tdAction = document.createElement("td");
    tdAction.className = "align-right";
    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "btn btn-danger";
    delBtn.textContent = "Delete";
    delBtn.addEventListener("click", () => {
      transactions = transactions.filter((item) => item.id !== tx.id);
      saveTransactions();
      renderApp();
    });
    tdAction.appendChild(delBtn);

    tr.append(tdDesc, tdCat, tdDate, tdAmount, tdAction);
    transactionBody.appendChild(tr);
  });
}

function renderApp() {
  updateMonthDropdown();
  const month = monthFilterEl.value;
  const periodList =
    month === "all" ? transactions : transactions.filter((t) => t.date.startsWith(month));

  renderSummaryAndChart(periodList);
  renderTable(periodList);
}

// Event Listeners
segButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    currentType = btn.dataset.type || "expense";
    segButtons.forEach((b) => b.classList.toggle("active", b === btn));
    populateCategories(currentType);
    submitBtn.textContent = currentType === "expense" ? "Add Expense" : "Add Income";
    formError.hidden = true;
  });
});

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const amount = parseFloat(amountInput.value);
  const category = categorySelect.value;
  const date = dateInput.value;
  const description = descriptionInput.value.trim();

  if (!Number.isFinite(amount) || amount <= 0) {
    formError.textContent = "Please enter an amount greater than zero.";
    formError.hidden = false;
    return;
  }
  if (!date) {
    formError.textContent = "Please choose a valid date.";
    formError.hidden = false;
    return;
  }
  if (!description) {
    formError.textContent = "Please add a short description.";
    formError.hidden = false;
    return;
  }

  formError.hidden = true;
  transactions.unshift({
    id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    type: currentType,
    amount: Math.round(amount * 100) / 100,
    category,
    date,
    description,
    createdAt: Date.now(),
  });

  saveTransactions();
  amountInput.value = "";
  descriptionInput.value = "";
  dateInput.value = getTodayISO();
  renderApp();
});

monthFilterEl.addEventListener("change", renderApp);
searchInputEl.addEventListener("input", renderApp);
typeFilterEl.addEventListener("change", renderApp);

clearAllBtn.addEventListener("click", () => {
  if (transactions.length === 0) return;
  transactions = [];
  saveTransactions();
  renderApp();
});

themeToggleBtn.addEventListener("click", () => {
  const isDark = document.body.classList.toggle("dark");
  localStorage.setItem(THEME_KEY, isDark ? "dark" : "light");
  themeToggleBtn.textContent = isDark ? "Light mode" : "Dark mode";
});

// Initialize
if (localStorage.getItem(THEME_KEY) === "dark") {
  document.body.classList.add("dark");
  themeToggleBtn.textContent = "Light mode";
}
dateInput.value = getTodayISO();
populateCategories(currentType);
renderApp();
