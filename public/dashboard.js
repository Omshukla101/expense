// ========================================
// EXPENSE TRACKER DASHBOARD (FRONTEND)
// ========================================

const API_URL = window.location.origin;

const EXPENSE_CATEGORIES = [
    { value: "auto", label: "🧠 Auto (AI Suggests)" },
    { value: "Food", label: "Food" },
    { value: "Fuel", label: "Fuel" },
    { value: "Electricity", label: "Electricity" },
    { value: "Movie", label: "Movie" },
    { value: "Travel", label: "Travel" },
    { value: "Groceries", label: "Groceries" },
    { value: "Shopping", label: "Shopping" },
    { value: "Health", label: "Health" },
    { value: "Bills", label: "Bills" },
    { value: "Education", label: "Education" },
    { value: "Birthday Treat", label: "Birthday Treat" },
    { value: "Auto And Transport", label: "Auto And Transport" },
    { value: "Fruits", label: "Fruits" },
    { value: "Milk", label: "Milk" },
    { value: "Other", label: "Other" }
];

const INCOME_CATEGORIES = [
    { value: "Salary", label: "Salary" },
    { value: "Freelance", label: "Freelance" },
    { value: "Business", label: "Business" },
    { value: "Investment", label: "Investment" },
    { value: "Bonus", label: "Bonus" },
    { value: "Gift", label: "Gift" },
    { value: "Other", label: "Other" }
];

const MONTH_NAMES = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
];

// ========================================
// DOM ELEMENTS
// ========================================

const expenseForm = document.getElementById("expenseForm");
const expenseMessage = document.getElementById("expenseMessage");
const entryFormHeading = document.getElementById("entryFormHeading");
const amountLabel = document.getElementById("amountLabel");
const amountInput = document.getElementById("expenceamount");
const descriptionInput = document.getElementById("description");
const categorySelect = document.getElementById("category");
const entryDateInput = document.getElementById("entryDate");
const aiCategoryHint = document.getElementById("aiCategoryHint");
const addExpenseBtn = document.getElementById("addExpenseBtn");
const typeToggleButtons = document.querySelectorAll(".type-toggle-btn");

const viewTabs = document.querySelectorAll(".view-tab");
const prevPeriodBtn = document.getElementById("prevPeriodBtn");
const nextPeriodBtn = document.getElementById("nextPeriodBtn");
const monthlyInput = document.getElementById("monthlyInput");
const dailyDateInput = document.getElementById("dailyDateInput");
const weeklyDateInput = document.getElementById("weeklyDateInput");
const allYearSelect = document.getElementById("allYearSelect");
const sampleDataBtn = document.getElementById("sampleDataBtn");

const reportTimestamp = document.getElementById("reportTimestamp");
const reportYear = document.getElementById("reportYear");
const reportPeriodHeading = document.getElementById("reportPeriodHeading");
const ledgerTableBody = document.getElementById("ledgerTableBody");
const ledgerPagination = document.getElementById("ledgerPagination");
const yearlyTableBody = document.getElementById("yearlyTableBody");
const notesReportTitle = document.getElementById("notesReportTitle");
const notesTableBody = document.getElementById("notesTableBody");
const noteForm = document.getElementById("noteForm");
const noteDateInput = document.getElementById("noteDate");
const noteTextInput = document.getElementById("noteText");

const getInsightsBtn = document.getElementById("getInsightsBtn");
const aiInsightResult = document.getElementById("aiInsightResult");

const paymentButton = document.getElementById("paymentBtn");
const paymentMessage = document.getElementById("paymentMessage");
const premiumBanner = document.getElementById("premiumBanner");
const premiumPill = document.getElementById("premiumPill");
const logoutButton = document.getElementById("logoutBtn");

const showLeaderboardBtn = document.getElementById("showLeaderboardBtn");
const leaderboardSection = document.getElementById("leaderboardSection");
const leaderboardList = document.getElementById("leaderboardList");
const leaderboardMessage = document.getElementById("leaderboardMessage");

const downloadExpensesBtn = document.getElementById("downloadExpensesBtn");
const downloadStatusChip = document.getElementById("downloadStatusChip");

// ========================================
// APPLICATION STATE
// ========================================

let suggestTimer = null;
let userPickedCategory = false;
let selectedType = "expense";
let activeView = "monthly"; // "monthly" | "weekly" | "daily" | "all"
const EXPENSES_PER_PAGE = 10;
let currentPage = 1;
let isPremiumUser = false;

let backendExpenses = [];
let localIncomes = [];
let localNotes = [];
let sampleState = { enabled: false, transactions: [], notes: [] };

const todayDate = new Date();
let selectedDateISO = toLocalDateISO(todayDate);
let selectedMonth = selectedDateISO.slice(0, 7);
let selectedAllYear = String(todayDate.getFullYear());

// ========================================
// AUTHENTICATION & STORAGE HELPERS
// ========================================

const token = localStorage.getItem("token");

if (!token) {
    window.location.href = "/index.html";
}

function getAuthConfig() {
    const currentToken = localStorage.getItem("token");
    return {
        headers: {
            Authorization: `Bearer ${currentToken}`
        }
    };
}

function handleError(error) {
    if (error.response?.status === 401) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        window.location.href = "/index.html";
        return true;
    }
    return false;
}

function getCurrentUserId() {
    try {
        const storedUser = localStorage.getItem("user");
        if (storedUser) {
            const parsed = JSON.parse(storedUser);
            if (parsed?.id) return String(parsed.id);
            if (parsed?.email) return String(parsed.email);
        }
    } catch (_) {
        // Ignore invalid stored JSON
    }

    try {
        const currentToken = localStorage.getItem("token");
        if (currentToken && currentToken.includes(".")) {
            const payloadPart = currentToken.split(".")[1];
            const decoded = JSON.parse(atob(payloadPart.replace(/-/g, "+").replace(/_/g, "/")));
            if (decoded?.userId) return String(decoded.userId);
            if (decoded?.id) return String(decoded.id);
        }
    } catch (_) {
        // Ignore malformed JWT
    }

    return "default";
}

function storageKey(name) {
    return `expense_tracker_${name}_${getCurrentUserId()}`;
}

function readJSON(key, fallback) {
    try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
    } catch (_) {
        return fallback;
    }
}

function writeJSON(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
}

// ========================================
// DATE & NUMBER FORMATTERS
// ========================================

function pad2(n) {
    return String(n).padStart(2, "0");
}

function toLocalDateISO(dateInput) {
    if (typeof dateInput === "string" && /^\d{4}-\d{2}-\d{2}$/.test(dateInput)) {
        return dateInput;
    }
    const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
    if (Number.isNaN(d.getTime())) {
        const now = new Date();
        return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
    }
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function parseLocalDate(isoDate) {
    const [y, m, d] = isoDate.split("-").map(Number);
    return new Date(y, m - 1, d);
}

function formatDisplayDate(isoDate) {
    const [y, m, d] = isoDate.split("-");
    return `${d}-${m}-${y}`;
}

function formatLongDate(isoDate) {
    const d = parseLocalDate(isoDate);
    return `${d.getDate()} ${MONTH_NAMES[d.getMonth()]} ${d.getFullYear()}`;
}

function formatShortDate(isoDate) {
    const d = parseLocalDate(isoDate);
    return `${d.getDate()} ${MONTH_NAMES[d.getMonth()].slice(0, 3)} ${d.getFullYear()}`;
}

function formatMonthTitle(monthStr) {
    const [y, m] = monthStr.split("-").map(Number);
    return `${MONTH_NAMES[m - 1]} ${y}`;
}

function formatTimestamp(date) {
    const day = date.getDate();
    const month = MONTH_NAMES[date.getMonth()];
    const year = date.getFullYear();
    let hours = date.getHours();
    const minutes = pad2(date.getMinutes());
    const ampm = hours >= 12 ? "PM" : "AM";
    hours = hours % 12 || 12;
    return `${day} ${month} ${year} , ${pad2(hours)}:${minutes} ${ampm}`;
}

function formatPlainAmount(amount) {
    return Number(amount || 0).toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

function formatCurrency(amount) {
    return `₹ ${formatPlainAmount(amount)}`;
}

function getWeekBounds(isoDate) {
    const d = parseLocalDate(isoDate);
    const dayOfWeek = d.getDay(); // 0 = Sun, 1 = Mon...
    const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const start = new Date(d.getFullYear(), d.getMonth(), d.getDate() + diffToMonday);
    const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6);
    return {
        startISO: toLocalDateISO(start),
        endISO: toLocalDateISO(end)
    };
}

// ========================================
// CATEGORY & TYPE TOGGLE
// ========================================

function populateCategoryOptions(type) {
    const options = type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    categorySelect.innerHTML = "";
    options.forEach((opt) => {
        const optionEl = document.createElement("option");
        optionEl.value = opt.value;
        optionEl.textContent = opt.label;
        categorySelect.appendChild(optionEl);
    });
}

function setTransactionType(type) {
    selectedType = type === "income" ? "income" : "expense";
    userPickedCategory = false;
    aiCategoryHint.hidden = true;

    typeToggleButtons.forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.type === selectedType);
    });

    populateCategoryOptions(selectedType);

    if (selectedType === "income") {
        entryFormHeading.textContent = "Add New Income";
        amountLabel.textContent = "Income Amount (₹):";
        descriptionInput.placeholder = "e.g., Monthly Salary";
        addExpenseBtn.textContent = "Add Income";
    } else {
        entryFormHeading.textContent = "Add New Expense";
        amountLabel.textContent = "Expense Amount (₹):";
        descriptionInput.placeholder = "e.g., Lunch at Domino's";
        addExpenseBtn.textContent = "Add Expense";
    }
}

typeToggleButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
        setTransactionType(btn.dataset.type);
    });
});

// ========================================
// AI AUTO-SUGGEST CATEGORY (EXPENSES)
// ========================================

descriptionInput.addEventListener("input", function () {
    clearTimeout(suggestTimer);
    if (selectedType !== "expense") {
        aiCategoryHint.hidden = true;
        return;
    }

    const text = descriptionInput.value.trim();
    if (text.length < 3) {
        aiCategoryHint.hidden = true;
        return;
    }

    suggestTimer = setTimeout(async () => {
        try {
            aiCategoryHint.textContent = "🧠 AI is suggesting a category...";
            aiCategoryHint.hidden = false;

            const response = await axios.post(
                `${API_URL}/api/expenses/suggest-category`,
                { description: text },
                getAuthConfig()
            );

            const suggested = response.data.category;
            if (!suggested || selectedType !== "expense") return;

            aiCategoryHint.textContent = `🧠 AI Suggested Category: ${suggested}`;

            if (!userPickedCategory || categorySelect.value === "auto") {
                const hasOption = Array.from(categorySelect.options).some(
                    (opt) => opt.value === suggested
                );
                if (hasOption) {
                    categorySelect.value = suggested;
                }
            }
        } catch (error) {
            if (handleError(error)) return;
            aiCategoryHint.hidden = true;
        }
    }, 500);
});

categorySelect.addEventListener("change", function () {
    userPickedCategory = categorySelect.value !== "auto";
});

// ========================================
// AI SPENDING INSIGHTS
// ========================================

getInsightsBtn.addEventListener("click", async function () {
    try {
        getInsightsBtn.disabled = true;
        getInsightsBtn.textContent = "Analyzing...";
        aiInsightResult.hidden = false;
        aiInsightResult.textContent = "🧠 Gemini AI is analyzing your expenses...";

        const response = await axios.get(
            `${API_URL}/api/expenses/ai-insights`,
            getAuthConfig()
        );

        aiInsightResult.textContent = response.data.insight || "No insights available.";
    } catch (error) {
        if (handleError(error)) return;
        aiInsightResult.textContent =
            error.response?.data?.message || "Failed to get AI insights.";
    } finally {
        getInsightsBtn.disabled = false;
        getInsightsBtn.textContent = "Get AI Insights";
    }
});

// ========================================
// PREMIUM STATUS UI & DOWNLOAD GATING
// ========================================

function updatePremiumUI(isPremium) {
    isPremiumUser = Boolean(isPremium);

    premiumBanner.hidden = !isPremiumUser;
    premiumPill.hidden = !isPremiumUser;
    paymentButton.hidden = isPremiumUser;

    // Download button must be disabled for non-premium users
    downloadExpensesBtn.disabled = !isPremiumUser;

    if (isPremiumUser) {
        downloadExpensesBtn.title = "Download Expenses & Incomes Report (CSV)";
        downloadStatusChip.textContent = "Download Expenses (CSV)";
    } else {
        downloadExpensesBtn.title = "Upgrade to Premium to download expenses";
        downloadStatusChip.textContent = "🔒 Premium required to download";
    }
}

// ========================================
// DOWNLOAD REPORT AS FILE (PREMIUM ONLY)
// ========================================

function csvEscape(value) {
    const str = String(value ?? "");
    if (/[",\n\r]/.test(str)) {
        return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
}

downloadExpensesBtn.addEventListener("click", function () {
    if (!isPremiumUser || downloadExpensesBtn.disabled) {
        return;
    }

    const { rows, totalIncome, totalExpense, savings, periodLabel } = getFilteredReportData();
    const exportRows = rows.length > 0 ? rows : getAllTransactions();

    if (exportRows.length === 0) {
        expenseMessage.className = "message error";
        expenseMessage.textContent = "No expenses or incomes available to download.";
        return;
    }

    const lines = [
        ["Day to Day Expenses Report", periodLabel].map(csvEscape).join(","),
        ["Generated At", formatTimestamp(new Date())].map(csvEscape).join(","),
        "",
        ["Date", "Type", "Description", "Category", "Income (INR)", "Expense (INR)"].join(",")
    ];

    let exportIncome = 0;
    let exportExpense = 0;

    exportRows
        .slice()
        .sort((a, b) => a.dateISO.localeCompare(b.dateISO))
        .forEach((tx) => {
            const isIncome = tx.type === "income";
            if (isIncome) exportIncome += tx.amount;
            else exportExpense += tx.amount;

            lines.push(
                [
                    formatDisplayDate(tx.dateISO),
                    isIncome ? "Income" : "Expense",
                    tx.description,
                    tx.category,
                    isIncome ? tx.amount.toFixed(2) : "",
                    !isIncome ? tx.amount.toFixed(2) : ""
                ]
                    .map(csvEscape)
                    .join(",")
            );
        });

    const finalIncome = rows.length > 0 ? totalIncome : exportIncome;
    const finalExpense = rows.length > 0 ? totalExpense : exportExpense;
    const finalSavings = rows.length > 0 ? savings : exportIncome - exportExpense;

    lines.push("");
    lines.push(["Total", "", "", "", finalIncome.toFixed(2), finalExpense.toFixed(2)].map(csvEscape).join(","));
    lines.push(["Savings", "", "", "", "", finalSavings.toFixed(2)].map(csvEscape).join(","));

    const csvContent = "\uFEFF" + lines.join("\r\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = `day-to-day-expenses-${activeView}-${toLocalDateISO(new Date())}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    expenseMessage.className = "message success";
    expenseMessage.textContent = "Report downloaded successfully.";
});

// ========================================
// CREATE CASHFREE PAYMENT
// ========================================

paymentButton.addEventListener("click", async function () {
    try {
        paymentButton.disabled = true;
        paymentMessage.hidden = false;
        paymentMessage.className = "message";
        paymentMessage.textContent = "Creating payment order...";

        if (typeof window.Cashfree !== "function") {
            throw new Error("Cashfree SDK not loaded. Please refresh the page.");
        }

        const response = await axios.post(
            `${API_URL}/api/payment/create-order`,
            {},
            getAuthConfig()
        );

        const paymentSessionId = response.data.paymentSessionId;
        if (!paymentSessionId) {
            throw new Error("Payment session ID not received from backend");
        }

        const cashfree = window.Cashfree({ mode: "sandbox" });
        paymentMessage.textContent = "Opening Cashfree checkout...";

        const result = await cashfree.checkout({
            paymentSessionId,
            redirectTarget: "_self"
        });

        if (result?.error) {
            paymentMessage.className = "message error";
            paymentMessage.textContent =
                result.error.message || "Unable to open payment checkout.";
            paymentButton.disabled = false;
            return;
        }

        paymentMessage.textContent =
            "Complete your payment. We will verify it after you return.";
    } catch (error) {
        console.error("PAYMENT ERROR:", error);
        if (handleError(error)) return;

        paymentMessage.hidden = false;
        paymentMessage.className = "message error";
        paymentMessage.textContent =
            error.response?.data?.message ||
            error.message ||
            "Payment could not be started.";
        paymentButton.disabled = false;
    }
});

// ========================================
// VERIFY PAYMENT AFTER CASHFREE REDIRECT
// ========================================

async function verifyReturnedPayment() {
    const url = new URL(window.location.href);
    const orderId = url.searchParams.get("order_id");
    if (!orderId) return;

    paymentMessage.hidden = false;
    paymentMessage.className = "message";
    paymentMessage.textContent = "Verifying your payment. Please wait...";

    try {
        const response = await axios.post(
            `${API_URL}/api/payment/verify`,
            { orderId },
            getAuthConfig()
        );

        if (response.data.success && response.data.isPremium) {
            updatePremiumUI(true);
            paymentMessage.className = "message success";
            paymentMessage.textContent =
                "Payment successful! You are now a Premium User!";

            url.searchParams.delete("order_id");
            window.history.replaceState(
                {},
                document.title,
                url.pathname + url.search + url.hash
            );
        } else {
            paymentMessage.className = "message error";
            paymentMessage.textContent =
                "Payment has not been verified as successful yet.";
        }
    } catch (error) {
        console.error("PAYMENT VERIFICATION ERROR:", error);
        if (handleError(error)) return;

        paymentMessage.className = "message error";
        paymentMessage.textContent =
            error.response?.data?.message ||
            "Payment verification failed. You can refresh and try again.";
    }
}

// ========================================
// GET PREMIUM STATUS FROM DATABASE
// ========================================

async function loadPremiumStatus() {
    try {
        const response = await axios.get(
            `${API_URL}/api/payment/premium-status`,
            getAuthConfig()
        );
        updatePremiumUI(response.data.isPremium);
    } catch (error) {
        console.error("PREMIUM STATUS ERROR:", error);
        if (handleError(error)) return;

        paymentMessage.hidden = false;
        paymentMessage.className = "message error";
        paymentMessage.textContent =
            error.response?.data?.message || "Unable to check Premium status.";
    }
}

// ========================================
// LOCAL STORAGE DATA (INCOMES, OVERRIDES, NOTES, SAMPLE)
// ========================================

function loadLocalCollections() {
    localIncomes = readJSON(storageKey("incomes"), []);
    localNotes = readJSON(storageKey("notes"), []);
    sampleState = readJSON(storageKey("sample"), { enabled: false, transactions: [], notes: [] });
    updateSampleButtonUI();
}

function getDateOverrides() {
    return readJSON(storageKey("expense_dates"), {});
}

function setDateOverride(expenseId, dateISO) {
    const overrides = getDateOverrides();
    overrides[String(expenseId)] = dateISO;
    writeJSON(storageKey("expense_dates"), overrides);
}

function removeDateOverride(expenseId) {
    const overrides = getDateOverrides();
    if (Object.prototype.hasOwnProperty.call(overrides, String(expenseId))) {
        delete overrides[String(expenseId)];
        writeJSON(storageKey("expense_dates"), overrides);
    }
}

function updateSampleButtonUI() {
    sampleDataBtn.textContent = sampleState.enabled
        ? "Clear Sample Data"
        : "Load Sample Data";
}

function buildDemoSampleData() {
    return {
        enabled: true,
        transactions: [
            { id: "sample_1", source: "sample", type: "expense", dateISO: "2021-03-01", description: "Milk", category: "Milk", amount: 60 },
            { id: "sample_2", source: "sample", type: "income", dateISO: "2021-03-04", description: "Salary", category: "Salary", amount: 40000 },
            { id: "sample_3", source: "sample", type: "expense", dateISO: "2021-03-04", description: "Fruits", category: "Fruits", amount: 500 },
            { id: "sample_4", source: "sample", type: "expense", dateISO: "2021-03-04", description: "Medicines", category: "Health", amount: 50 },
            { id: "sample_5", source: "sample", type: "income", dateISO: "2021-03-05", description: "Salary", category: "Salary", amount: 20000 },
            { id: "sample_6", source: "sample", type: "expense", dateISO: "2021-03-05", description: "Milk", category: "Milk", amount: 60 },
            { id: "sample_7", source: "sample", type: "expense", dateISO: "2021-03-05", description: "Fees", category: "Education", amount: 4000 },
            { id: "sample_8", source: "sample", type: "expense", dateISO: "2021-03-05", description: "Party", category: "Birthday Treat", amount: 500 },
            { id: "sample_9", source: "sample", type: "expense", dateISO: "2021-03-05", description: "Travel -#card", category: "Auto And Transport", amount: 500 }
        ],
        notes: [
            { id: "sample_note_1", source: "sample", dateISO: "2021-02-11", text: "Gave advance to construction." },
            { id: "sample_note_2", source: "sample", dateISO: "2021-02-16", text: "Electricity bill reminder" },
            { id: "sample_note_3", source: "sample", dateISO: "2021-02-17", text: "Monthly budget review" },
            { id: "sample_note_4", source: "sample", dateISO: "2021-02-18", text: "School fees due" }
        ]
    };
}

sampleDataBtn.addEventListener("click", () => {
    if (sampleState.enabled) {
        sampleState = { enabled: false, transactions: [], notes: [] };
        writeJSON(storageKey("sample"), sampleState);
        selectedDateISO = toLocalDateISO(new Date());
        selectedMonth = selectedDateISO.slice(0, 7);
        selectedAllYear = String(new Date().getFullYear());
    } else {
        sampleState = buildDemoSampleData();
        writeJSON(storageKey("sample"), sampleState);
        activeView = "monthly";
        selectedMonth = "2021-03";
        selectedDateISO = "2021-03-05";
        selectedAllYear = "2021";
    }
    currentPage = 1;
    updateSampleButtonUI();
    syncFilterInputs();
    renderAllReports();
});

// ========================================
// COMBINED TRANSACTIONS & NOTES ACCESSORS
// ========================================

function getAllTransactions() {
    const overrides = getDateOverrides();
    const expenses = backendExpenses.map((expense) => ({
        id: expense.id,
        source: "backend",
        type: "expense",
        amount: Number(expense.expenseamount) || 0,
        description: expense.description || "",
        category: expense.category || "Other",
        dateISO: overrides[String(expense.id)] || toLocalDateISO(expense.createdAt || new Date()),
        createdAt: expense.createdAt
    }));

    const incomes = localIncomes.map((inc) => ({
        ...inc,
        source: "local",
        type: "income",
        amount: Number(inc.amount) || 0
    }));

    const sampleTx = sampleState.enabled ? sampleState.transactions : [];
    return [...expenses, ...incomes, ...sampleTx];
}

function getAllNotes() {
    const sampleNotes = sampleState.enabled ? sampleState.notes : [];
    return [...localNotes, ...sampleNotes];
}

// ========================================
// GET ALL EXPENSES OF LOGGED-IN USER
// ========================================

async function getExpenses() {
    try {
        const response = await axios.get(
            `${API_URL}/api/expenses`,
            getAuthConfig()
        );

        backendExpenses = Array.isArray(response.data.expenses)
            ? response.data.expenses
            : [];

        renderAllReports();
    } catch (error) {
        console.error("GET EXPENSES ERROR:", error);
        if (handleError(error)) return;

        expenseMessage.className = "message error";
        expenseMessage.textContent =
            error.response?.data?.message || "Failed to fetch expenses.";
        renderAllReports();
    }
}

// ========================================
// CREATE EXPENSE OR INCOME
// ========================================

expenseForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const amount = Number(amountInput.value);
    const description = descriptionInput.value.trim();
    const category = categorySelect.value;
    const dateISO = entryDateInput.value || toLocalDateISO(new Date());

    if (!Number.isFinite(amount) || amount <= 0 || !description) {
        expenseMessage.className = "message error";
        expenseMessage.textContent = "Please enter a valid amount and description.";
        return;
    }

    if (selectedType === "income") {
        const newIncome = {
            id: `inc_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
            source: "local",
            type: "income",
            amount,
            description,
            category: category || "Salary",
            dateISO
        };

        localIncomes.push(newIncome);
        writeJSON(storageKey("incomes"), localIncomes);

        expenseMessage.className = "message success";
        expenseMessage.textContent = "Income added successfully.";

        expenseForm.reset();
        entryDateInput.value = dateISO;
        focusPeriodForDate(dateISO);
        renderAllReports();
        return;
    }

    // Backend Expense creation
    try {
        addExpenseBtn.disabled = true;

        const response = await axios.post(
            `${API_URL}/api/expenses`,
            { expenseamount: amount, description, category },
            getAuthConfig()
        );

        const created = response.data.expense;
        if (created?.id && dateISO !== toLocalDateISO(created.createdAt || new Date())) {
            setDateOverride(created.id, dateISO);
        }

        expenseMessage.className = "message success";
        expenseMessage.textContent =
            response.data.message || "Expense added successfully.";

        expenseForm.reset();
        entryDateInput.value = dateISO;
        categorySelect.value = "auto";
        userPickedCategory = false;
        aiCategoryHint.hidden = true;

        focusPeriodForDate(dateISO);
        await getExpenses();

        if (!leaderboardSection.hidden) {
            await loadLeaderboard();
        }
    } catch (error) {
        console.error("CREATE EXPENSE ERROR:", error);
        if (!handleError(error)) {
            expenseMessage.className = "message error";
            expenseMessage.textContent =
                error.response?.data?.message || "Failed to add expense.";
        }
    } finally {
        addExpenseBtn.disabled = false;
    }
});

function focusPeriodForDate(dateISO) {
    selectedDateISO = dateISO;
    selectedMonth = dateISO.slice(0, 7);
    selectedAllYear = dateISO.slice(0, 4);
    currentPage = 1;
    syncFilterInputs();
}

// ========================================
// DELETE EXPENSE / INCOME / SAMPLE
// ========================================

async function deleteTransaction(tx) {
    const label = tx.type === "income" ? "income" : "expense";
    if (!confirm(`Are you sure you want to delete this ${label}?`)) {
        return;
    }

    if (tx.source === "sample") {
        sampleState.transactions = sampleState.transactions.filter((item) => item.id !== tx.id);
        writeJSON(storageKey("sample"), sampleState);
        renderAllReports();
        return;
    }

    if (tx.source === "local") {
        localIncomes = localIncomes.filter((item) => item.id !== tx.id);
        writeJSON(storageKey("incomes"), localIncomes);
        expenseMessage.className = "message success";
        expenseMessage.textContent = "Income deleted successfully.";
        renderAllReports();
        return;
    }

    try {
        const response = await axios.delete(
            `${API_URL}/api/expenses/${tx.id}`,
            getAuthConfig()
        );

        removeDateOverride(tx.id);
        expenseMessage.className = "message success";
        expenseMessage.textContent =
            response.data.message || "Expense deleted successfully.";

        await getExpenses();

        if (!leaderboardSection.hidden) {
            await loadLeaderboard();
        }
    } catch (error) {
        console.error("DELETE EXPENSE ERROR:", error);
        if (!handleError(error)) {
            expenseMessage.className = "message error";
            expenseMessage.textContent =
                error.response?.data?.message || "Failed to delete expense.";
        }
    }
}

// ========================================
// FILTERING: ALL / DAILY / WEEKLY / MONTHLY
// ========================================

function getActiveYear() {
    if (activeView === "monthly") return selectedMonth.slice(0, 4);
    if (activeView === "daily" || activeView === "weekly") return selectedDateISO.slice(0, 4);
    return selectedAllYear;
}

function getFilteredReportData() {
    const allTx = getAllTransactions();
    let rows = [];
    let periodLabel = "";
    const activeYear = getActiveYear();

    if (activeView === "daily") {
        rows = allTx.filter((tx) => tx.dateISO === selectedDateISO);
        periodLabel = formatLongDate(selectedDateISO);
    } else if (activeView === "weekly") {
        const { startISO, endISO } = getWeekBounds(selectedDateISO);
        rows = allTx.filter((tx) => tx.dateISO >= startISO && tx.dateISO <= endISO);
        periodLabel = `Week: ${formatShortDate(startISO)} – ${formatShortDate(endISO)}`;
    } else if (activeView === "monthly") {
        rows = allTx.filter((tx) => tx.dateISO.startsWith(selectedMonth));
        periodLabel = formatMonthTitle(selectedMonth);
    } else {
        rows = allTx.slice();
        periodLabel = "All Expenses & Incomes";
    }

    rows.sort((a, b) => a.dateISO.localeCompare(b.dateISO));

    let totalIncome = 0;
    let totalExpense = 0;
    rows.forEach((tx) => {
        if (tx.type === "income") totalIncome += tx.amount;
        else totalExpense += tx.amount;
    });

    return {
        rows,
        totalIncome,
        totalExpense,
        savings: totalIncome - totalExpense,
        activeYear,
        periodLabel
    };
}

function populateYearSelect() {
    const years = new Set([String(new Date().getFullYear()), selectedAllYear]);
    getAllTransactions().forEach((tx) => years.add(tx.dateISO.slice(0, 4)));
    getAllNotes().forEach((n) => years.add(n.dateISO.slice(0, 4)));

    const sortedYears = Array.from(years).sort((a, b) => b.localeCompare(a));
    allYearSelect.innerHTML = "";
    sortedYears.forEach((y) => {
        const opt = document.createElement("option");
        opt.value = y;
        opt.textContent = `Year: ${y}`;
        allYearSelect.appendChild(opt);
    });
    allYearSelect.value = selectedAllYear;
}

function syncFilterInputs() {
    viewTabs.forEach((tab) => {
        const isActive = tab.dataset.view === activeView;
        tab.classList.toggle("active", isActive);
        tab.setAttribute("aria-selected", String(isActive));
    });

    monthlyInput.hidden = activeView !== "monthly";
    dailyDateInput.hidden = activeView !== "daily";
    weeklyDateInput.hidden = activeView !== "weekly";
    allYearSelect.hidden = activeView !== "all";
    prevPeriodBtn.hidden = activeView === "all";
    nextPeriodBtn.hidden = activeView === "all";

    monthlyInput.value = selectedMonth;
    dailyDateInput.value = selectedDateISO;
    weeklyDateInput.value = selectedDateISO;
    populateYearSelect();
}

viewTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
        activeView = tab.dataset.view;
        currentPage = 1;
        syncFilterInputs();
        renderAllReports();
    });
});

monthlyInput.addEventListener("change", () => {
    if (monthlyInput.value) {
        selectedMonth = monthlyInput.value;
        selectedAllYear = selectedMonth.slice(0, 4);
        currentPage = 1;
        renderAllReports();
    }
});

dailyDateInput.addEventListener("change", () => {
    if (dailyDateInput.value) {
        selectedDateISO = dailyDateInput.value;
        selectedMonth = selectedDateISO.slice(0, 7);
        selectedAllYear = selectedDateISO.slice(0, 4);
        currentPage = 1;
        renderAllReports();
    }
});

weeklyDateInput.addEventListener("change", () => {
    if (weeklyDateInput.value) {
        selectedDateISO = weeklyDateInput.value;
        selectedMonth = selectedDateISO.slice(0, 7);
        selectedAllYear = selectedDateISO.slice(0, 4);
        currentPage = 1;
        renderAllReports();
    }
});

allYearSelect.addEventListener("change", () => {
    selectedAllYear = allYearSelect.value;
    currentPage = 1;
    renderAllReports();
});

function stepPeriod(delta) {
    if (activeView === "monthly") {
        const [y, m] = selectedMonth.split("-").map(Number);
        const shifted = new Date(y, m - 1 + delta, 1);
        selectedMonth = `${shifted.getFullYear()}-${pad2(shifted.getMonth() + 1)}`;
        selectedAllYear = String(shifted.getFullYear());
    } else if (activeView === "daily") {
        const d = parseLocalDate(selectedDateISO);
        d.setDate(d.getDate() + delta);
        selectedDateISO = toLocalDateISO(d);
        selectedMonth = selectedDateISO.slice(0, 7);
        selectedAllYear = selectedDateISO.slice(0, 4);
    } else if (activeView === "weekly") {
        const d = parseLocalDate(selectedDateISO);
        d.setDate(d.getDate() + delta * 7);
        selectedDateISO = toLocalDateISO(d);
        selectedMonth = selectedDateISO.slice(0, 7);
        selectedAllYear = selectedDateISO.slice(0, 4);
    }
    currentPage = 1;
    syncFilterInputs();
    renderAllReports();
}

prevPeriodBtn.addEventListener("click", () => stepPeriod(-1));
nextPeriodBtn.addEventListener("click", () => stepPeriod(1));

// ========================================
// RENDER REPORT SHEET (MAIN, YEARLY, NOTES)
// ========================================

function renderAllReports() {
    populateYearSelect();
    reportTimestamp.textContent = formatTimestamp(new Date());

    const { rows, totalIncome, totalExpense, savings, activeYear, periodLabel } =
        getFilteredReportData();

    reportYear.textContent = activeYear;
    reportPeriodHeading.textContent = periodLabel;

    renderMainLedgerTable(rows, totalIncome, totalExpense, savings);
    renderYearlyReportTable(activeYear);
    renderNotesReportTable(activeYear);
}

function showPagination({
    currentPage: page,
    hasNextPage,
    nextPage,
    hasPreviousPage,
    previousPage,
    lastPage,
    totalItems
}, onPageSelect) {
    const pagination = ledgerPagination;
    pagination.innerHTML = "";

    if (totalItems === 0) {
        pagination.hidden = true;
        return;
    }

    pagination.hidden = false;

    const infoEl = document.createElement("span");
    infoEl.className = "pagination-info";
    infoEl.textContent = `Total: ${totalItems} entries • Last Page: ${lastPage}`;
    pagination.appendChild(infoEl);

    const controlsEl = document.createElement("div");
    controlsEl.className = "pagination-controls";

    if (hasPreviousPage) {
        const btn2 = document.createElement("button");
        btn2.type = "button";
        btn2.className = "page-btn";
        btn2.innerHTML = previousPage;
        btn2.addEventListener("click", () => onPageSelect(previousPage));
        controlsEl.appendChild(btn2);
    }

    const btn1 = document.createElement("button");
    btn1.type = "button";
    btn1.className = "page-btn active";
    btn1.innerHTML = `<h3>${page}</h3>`;
    btn1.addEventListener("click", () => onPageSelect(page));
    controlsEl.appendChild(btn1);

    if (hasNextPage) {
        const btn3 = document.createElement("button");
        btn3.type = "button";
        btn3.className = "page-btn";
        btn3.innerHTML = nextPage;
        btn3.addEventListener("click", () => onPageSelect(nextPage));
        controlsEl.appendChild(btn3);
    }

    if (lastPage > 1 && lastPage !== page && lastPage !== nextPage) {
        const ellipsis = document.createElement("span");
        ellipsis.className = "page-ellipsis";
        ellipsis.textContent = "…";
        controlsEl.appendChild(ellipsis);

        const btn4 = document.createElement("button");
        btn4.type = "button";
        btn4.className = "page-btn";
        btn4.title = `Last page (${lastPage})`;
        btn4.innerHTML = lastPage;
        btn4.addEventListener("click", () => onPageSelect(lastPage));
        controlsEl.appendChild(btn4);
    }

    pagination.appendChild(controlsEl);
}

function renderMainLedgerTable(rows, totalIncome, totalExpense, savings) {
    ledgerTableBody.innerHTML = "";

    const totalItems = rows.length;
    const totalPages = Math.max(1, Math.ceil(totalItems / EXPENSES_PER_PAGE));
    if (currentPage > totalPages) currentPage = totalPages;
    if (currentPage < 1) currentPage = 1;

    if (totalItems === 0) {
        const tr = document.createElement("tr");
        const td = document.createElement("td");
        td.colSpan = 6;
        td.className = "empty-cell";
        td.textContent =
            "No expenses or incomes found for this period. Add an entry above or click 'Load Sample Data' to preview.";
        tr.appendChild(td);
        ledgerTableBody.appendChild(tr);
    } else {
        const startIdx = (currentPage - 1) * EXPENSES_PER_PAGE;
        const pagedRows = rows.slice(startIdx, startIdx + EXPENSES_PER_PAGE);

        // Group current page rows by dateISO
        const grouped = new Map();
        pagedRows.forEach((tx) => {
            if (!grouped.has(tx.dateISO)) {
                grouped.set(tx.dateISO, []);
            }
            grouped.get(tx.dateISO).push(tx);
        });

        let rowIndex = 0;

        grouped.forEach((dayRows, dateISO) => {
            let dayIncome = 0;
            let dayExpense = 0;

            dayRows.forEach((tx) => {
                const isIncome = tx.type === "income";
                if (isIncome) dayIncome += tx.amount;
                else dayExpense += tx.amount;

                const tr = document.createElement("tr");
                tr.className = rowIndex % 2 === 0 ? "tx-row-even" : "tx-row-odd";
                rowIndex += 1;

                const dateCell = document.createElement("td");
                dateCell.className = "col-date";
                dateCell.textContent = formatDisplayDate(dateISO);

                const descCell = document.createElement("td");
                descCell.textContent = tx.description;
                const badge = document.createElement("span");
                badge.className = `type-badge ${isIncome ? "income" : "expense"}`;
                badge.textContent = isIncome ? "Income" : "Expense";
                descCell.appendChild(badge);

                const catCell = document.createElement("td");
                catCell.textContent = tx.category;

                const incomeCell = document.createElement("td");
                incomeCell.className = "col-amount";
                incomeCell.textContent = isIncome ? formatPlainAmount(tx.amount) : "";

                const expenseCell = document.createElement("td");
                expenseCell.className = "col-amount";
                expenseCell.textContent = !isIncome ? formatPlainAmount(tx.amount) : "";

                const actionCell = document.createElement("td");
                actionCell.className = "col-action";
                const delBtn = document.createElement("button");
                delBtn.type = "button";
                delBtn.className = "btn-danger-ghost";
                delBtn.title = "Delete entry";
                delBtn.textContent = "Delete";
                delBtn.addEventListener("click", () => deleteTransaction(tx));
                actionCell.appendChild(delBtn);

                tr.appendChild(dateCell);
                tr.appendChild(descCell);
                tr.appendChild(catCell);
                tr.appendChild(incomeCell);
                tr.appendChild(expenseCell);
                tr.appendChild(actionCell);
                ledgerTableBody.appendChild(tr);
            });

            // Daily subtotal row (matching mockup)
            const subTr = document.createElement("tr");
            subTr.className = "subtotal-row";

            for (let i = 0; i < 3; i += 1) {
                subTr.appendChild(document.createElement("td"));
            }

            const subIncome = document.createElement("td");
            subIncome.className = "col-amount";
            subIncome.textContent = formatPlainAmount(dayIncome);

            const subExpense = document.createElement("td");
            subExpense.className = "col-amount";
            subExpense.textContent = formatPlainAmount(dayExpense);

            subTr.appendChild(subIncome);
            subTr.appendChild(subExpense);
            subTr.appendChild(document.createElement("td"));
            ledgerTableBody.appendChild(subTr);
        });
    }

    // Grand Total Row
    const totalTr = document.createElement("tr");
    totalTr.className = "grand-total-row";
    for (let i = 0; i < 3; i += 1) {
        totalTr.appendChild(document.createElement("td"));
    }

    const totalIncCell = document.createElement("td");
    totalIncCell.className = "col-amount income-text";
    totalIncCell.textContent = formatCurrency(totalIncome);

    const totalExpCell = document.createElement("td");
    totalExpCell.className = "col-amount expense-text";
    totalExpCell.textContent = formatCurrency(totalExpense);

    totalTr.appendChild(totalIncCell);
    totalTr.appendChild(totalExpCell);
    totalTr.appendChild(document.createElement("td"));
    ledgerTableBody.appendChild(totalTr);

    // Savings Row
    const savingsTr = document.createElement("tr");
    savingsTr.className = "savings-row";
    const savingsCell = document.createElement("td");
    savingsCell.colSpan = 6;
    savingsCell.className = savings >= 0 ? "savings-text" : "expense-text";
    savingsCell.textContent = `Savings = ${formatCurrency(savings)}`;
    savingsTr.appendChild(savingsCell);
    ledgerTableBody.appendChild(savingsTr);

    showPagination(
        {
            currentPage,
            hasNextPage: currentPage < totalPages,
            nextPage: currentPage + 1,
            hasPreviousPage: currentPage > 1,
            previousPage: currentPage - 1,
            lastPage: totalPages,
            totalItems
        },
        (targetPage) => {
            currentPage = targetPage;
            renderMainLedgerTable(rows, totalIncome, totalExpense, savings);
        }
    );
}

function renderYearlyReportTable(activeYear) {
    yearlyTableBody.innerHTML = "";
    const allTx = getAllTransactions().filter((tx) => tx.dateISO.startsWith(`${activeYear}-`));

    const monthlyMap = new Map();
    allTx.forEach((tx) => {
        const monthIdx = Number(tx.dateISO.slice(5, 7)) - 1;
        if (!monthlyMap.has(monthIdx)) {
            monthlyMap.set(monthIdx, { income: 0, expense: 0 });
        }
        const entry = monthlyMap.get(monthIdx);
        if (tx.type === "income") entry.income += tx.amount;
        else entry.expense += tx.amount;
    });

    const sortedMonths = Array.from(monthlyMap.keys()).sort((a, b) => a - b);

    let yearIncome = 0;
    let yearExpense = 0;

    if (sortedMonths.length === 0) {
        const tr = document.createElement("tr");
        const td = document.createElement("td");
        td.colSpan = 4;
        td.className = "empty-cell";
        td.textContent = `No transactions recorded in ${activeYear}.`;
        tr.appendChild(td);
        yearlyTableBody.appendChild(tr);
    } else {
        sortedMonths.forEach((monthIdx, idx) => {
            const { income, expense } = monthlyMap.get(monthIdx);
            const savings = income - expense;
            yearIncome += income;
            yearExpense += expense;

            const tr = document.createElement("tr");
            tr.className = idx % 2 === 0 ? "tx-row-even" : "tx-row-odd";

            const monthCell = document.createElement("td");
            monthCell.textContent = MONTH_NAMES[monthIdx];

            const incCell = document.createElement("td");
            incCell.className = "col-amount";
            incCell.textContent = formatPlainAmount(income);

            const expCell = document.createElement("td");
            expCell.className = "col-amount";
            expCell.textContent = formatPlainAmount(expense);

            const savCell = document.createElement("td");
            savCell.className = "col-amount";
            savCell.textContent = formatPlainAmount(savings);

            tr.appendChild(monthCell);
            tr.appendChild(incCell);
            tr.appendChild(expCell);
            tr.appendChild(savCell);
            yearlyTableBody.appendChild(tr);
        });
    }

    const yearSavings = yearIncome - yearExpense;
    const totalTr = document.createElement("tr");
    totalTr.className = "grand-total-row";

    totalTr.appendChild(document.createElement("td"));

    const yIncCell = document.createElement("td");
    yIncCell.className = "col-amount income-text";
    yIncCell.textContent = formatCurrency(yearIncome);

    const yExpCell = document.createElement("td");
    yExpCell.className = "col-amount expense-text";
    yExpCell.textContent = formatCurrency(yearExpense);

    const ySavCell = document.createElement("td");
    ySavCell.className = `col-amount ${yearSavings >= 0 ? "savings-text" : "expense-text"}`;
    ySavCell.textContent = formatCurrency(yearSavings);

    totalTr.appendChild(yIncCell);
    totalTr.appendChild(yExpCell);
    totalTr.appendChild(ySavCell);
    yearlyTableBody.appendChild(totalTr);
}

function renderNotesReportTable(activeYear) {
    notesReportTitle.textContent = `Notes Report ${activeYear}`;
    notesTableBody.innerHTML = "";

    const yearNotes = getAllNotes()
        .filter((n) => n.dateISO.startsWith(`${activeYear}-`))
        .sort((a, b) => a.dateISO.localeCompare(b.dateISO));

    if (yearNotes.length === 0) {
        const tr = document.createElement("tr");
        const td = document.createElement("td");
        td.colSpan = 3;
        td.className = "empty-cell";
        td.textContent = `No notes for ${activeYear}. Add a note below.`;
        tr.appendChild(td);
        notesTableBody.appendChild(tr);
        return;
    }

    yearNotes.forEach((note, idx) => {
        const tr = document.createElement("tr");
        tr.className = idx % 2 === 0 ? "tx-row-even" : "tx-row-odd";

        const dateCell = document.createElement("td");
        dateCell.className = "col-date";
        dateCell.textContent = formatDisplayDate(note.dateISO);

        const textCell = document.createElement("td");
        textCell.textContent = note.text;

        const actionCell = document.createElement("td");
        actionCell.className = "col-action";
        const delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "btn-danger-ghost";
        delBtn.textContent = "Delete";
        delBtn.addEventListener("click", () => deleteNote(note));
        actionCell.appendChild(delBtn);

        tr.appendChild(dateCell);
        tr.appendChild(textCell);
        tr.appendChild(actionCell);
        notesTableBody.appendChild(tr);
    });
}

noteForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const dateISO = noteDateInput.value || toLocalDateISO(new Date());
    const text = noteTextInput.value.trim();
    if (!text) return;

    localNotes.push({
        id: `note_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        source: "local",
        dateISO,
        text
    });
    writeJSON(storageKey("notes"), localNotes);
    noteTextInput.value = "";
    renderNotesReportTable(getActiveYear());
});

function deleteNote(note) {
    if (note.source === "sample") {
        sampleState.notes = sampleState.notes.filter((n) => n.id !== note.id);
        writeJSON(storageKey("sample"), sampleState);
    } else {
        localNotes = localNotes.filter((n) => n.id !== note.id);
        writeJSON(storageKey("notes"), localNotes);
    }
    renderNotesReportTable(getActiveYear());
}

// ========================================
// SHOW / HIDE LEADERBOARD
// ========================================

showLeaderboardBtn.addEventListener("click", async function () {
    if (!leaderboardSection.hidden) {
        leaderboardSection.hidden = true;
        showLeaderboardBtn.textContent = "Show Leaderboard";
        return;
    }

    leaderboardSection.hidden = false;
    showLeaderboardBtn.disabled = true;
    showLeaderboardBtn.textContent = "Loading...";

    await loadLeaderboard();

    showLeaderboardBtn.disabled = false;
    showLeaderboardBtn.textContent = "Hide Leaderboard";
});

async function loadLeaderboard() {
    try {
        leaderboardMessage.className = "message";
        leaderboardMessage.textContent = "Loading leaderboard...";
        leaderboardList.innerHTML = "";

        const response = await axios.get(
            `${API_URL}/api/expenses/leaderboard`,
            getAuthConfig()
        );

        const users = response.data.leaderboard;
        if (!Array.isArray(users) || users.length === 0) {
            leaderboardMessage.textContent = "No leaderboard data available.";
            return;
        }

        leaderboardMessage.textContent = "";

        users.forEach((user) => {
            const tr = document.createElement("tr");

            const rankCell = document.createElement("td");
            if (user.rank === 1) rankCell.textContent = "🥇 1";
            else if (user.rank === 2) rankCell.textContent = "🥈 2";
            else if (user.rank === 3) rankCell.textContent = "🥉 3";
            else rankCell.textContent = user.rank;

            const nameCell = document.createElement("td");
            nameCell.textContent = user.name;

            const amountCell = document.createElement("td");
            amountCell.textContent = formatCurrency(user.totalExpense);

            tr.appendChild(rankCell);
            tr.appendChild(nameCell);
            tr.appendChild(amountCell);
            leaderboardList.appendChild(tr);
        });
    } catch (error) {
        console.error("LEADERBOARD ERROR:", error);
        if (handleError(error)) return;

        leaderboardMessage.className = "message error";
        leaderboardMessage.textContent =
            error.response?.data?.message || "Failed to load leaderboard.";
    }
}

// ========================================
// LOGOUT
// ========================================

logoutButton.addEventListener("click", function () {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.href = "/index.html";
});

// ========================================
// INITIALIZE DASHBOARD
// ========================================

async function initializeDashboard() {
    if (!token) return;

    entryDateInput.value = selectedDateISO;
    noteDateInput.value = selectedDateISO;
    setTransactionType("expense");
    updatePremiumUI(false);
    loadLocalCollections();
    syncFilterInputs();
    renderAllReports();

    await verifyReturnedPayment();
    await loadPremiumStatus();
    await getExpenses();
}

initializeDashboard();
