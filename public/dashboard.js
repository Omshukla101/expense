// ========================================
// EXPENSE TRACKER DASHBOARD
// ========================================

const API_URL = window.location.origin;

// ========================================
// DOM ELEMENTS
// ========================================

const expenseForm = document.getElementById("expenseForm");
const expenseList = document.getElementById("listOfExpence");
const expenseMessage = document.getElementById("expenseMessage");

const amountInput = document.getElementById("expenceamount");
const descriptionInput = document.getElementById("description");
const categorySelect = document.getElementById("category");
const aiCategoryHint = document.getElementById("aiCategoryHint");

const getInsightsBtn = document.getElementById("getInsightsBtn");
const aiInsightResult = document.getElementById("aiInsightResult");

const paymentButton = document.getElementById("paymentBtn");
const paymentMessage = document.getElementById("paymentMessage");

const logoutButton = document.getElementById("logoutBtn");
const premiumBanner = document.getElementById("premiumBanner");

const showLeaderboardBtn = document.getElementById("showLeaderboardBtn");
const leaderboardSection = document.getElementById("leaderboardSection");
const leaderboardList = document.getElementById("leaderboardList");
const leaderboardMessage = document.getElementById("leaderboardMessage");

const addExpenseBtn = document.getElementById("addExpenseBtn");

let suggestTimer = null;
let userPickedCategory = false;

// ========================================
// AUTHENTICATION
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

function formatCurrency(amount) {
    return Number(amount || 0).toLocaleString("en-IN", {
        style: "currency",
        currency: "INR"
    });
}

// ========================================
// AI AUTO-SUGGEST CATEGORY
// ========================================

descriptionInput.addEventListener("input", function () {
    clearTimeout(suggestTimer);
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
            if (!suggested) return;

            aiCategoryHint.textContent = `🧠 AI Suggested Category: ${suggested}`;

            if (!userPickedCategory || categorySelect.value === "auto") {
                categorySelect.value = suggested;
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
// PREMIUM STATUS UI
// ========================================

function updatePremiumUI(isPremium) {
    premiumBanner.hidden = !isPremium;
    paymentButton.hidden = isPremium;
}

// ========================================
// CREATE CASHFREE PAYMENT
// ========================================

paymentButton.addEventListener("click", async function () {
    try {
        paymentButton.disabled = true;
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

        paymentMessage.className = "message error";
        paymentMessage.textContent =
            error.response?.data?.message || "Unable to check Premium status.";
    }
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

        const expenses = response.data.expenses;
        expenseList.innerHTML = "";
        expenseMessage.textContent = "";

        if (!Array.isArray(expenses) || expenses.length === 0) {
            const li = document.createElement("li");
            li.textContent = "No expenses found.";
            expenseList.appendChild(li);
            return;
        }

        expenses.forEach((expense) => {
            const li = document.createElement("li");
            li.className = "expense-item";

            const expenseDetails = document.createElement("span");
            expenseDetails.className = "expense-details";
            expenseDetails.textContent =
                `${formatCurrency(expense.expenseamount)} - ${expense.description} - ${expense.category}`;

            const deleteButton = document.createElement("button");
            deleteButton.type = "button";
            deleteButton.textContent = "Delete";
            deleteButton.className = "delete-btn";
            deleteButton.addEventListener("click", function () {
                deleteExpense(expense.id);
            });

            li.appendChild(expenseDetails);
            li.appendChild(deleteButton);
            expenseList.appendChild(li);
        });
    } catch (error) {
        console.error("GET EXPENSES ERROR:", error);
        if (handleError(error)) return;

        expenseMessage.className = "message error";
        expenseMessage.textContent =
            error.response?.data?.message || "Failed to fetch expenses.";
    }
}

// ========================================
// CREATE EXPENSE
// ========================================

expenseForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const expenseamount = Number(amountInput.value);
    const description = descriptionInput.value.trim();
    const category = categorySelect.value;

    try {
        addExpenseBtn.disabled = true;

        const response = await axios.post(
            `${API_URL}/api/expenses`,
            { expenseamount, description, category },
            getAuthConfig()
        );

        expenseMessage.className = "message success";
        expenseMessage.textContent =
            response.data.message || "Expense added successfully.";

        expenseForm.reset();
        categorySelect.value = "auto";
        userPickedCategory = false;
        aiCategoryHint.hidden = true;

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

// ========================================
// DELETE EXPENSE
// ========================================

async function deleteExpense(id) {
    const confirmDelete = confirm("Are you sure you want to delete this expense?");
    if (!confirmDelete) return;

    try {
        const response = await axios.delete(
            `${API_URL}/api/expenses/${id}`,
            getAuthConfig()
        );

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

// ========================================
// LOAD ALL USERS LEADERBOARD
// ========================================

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

    await verifyReturnedPayment();
    await loadPremiumStatus();
    await getExpenses();
}

initializeDashboard();
