
const API_URL = window.location.origin;

const expenseForm = document.getElementById("expenseForm");
const expenseList = document.getElementById("listOfExpence");

const paymentButton = document.getElementById("paymentBtn");
const logoutButton = document.getElementById("logoutBtn");

const premiumBanner = document.getElementById("premiumBanner");
const paymentMessage = document.getElementById("paymentMessage");

const leaderboardSection =
    document.getElementById("leaderboardSection");

const leaderboardLocked =
    document.getElementById("leaderboardLocked");

const leaderboardList =
    document.getElementById("leaderboardList");

const leaderboardMessage =
    document.getElementById("leaderboardMessage");


// ================= AUTHENTICATION =================

const token = localStorage.getItem("token");

if (!token) {
    window.location.href = "/index.html";
}

function getAuthConfig() {
    return {
        headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`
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


// ================= PREMIUM UI =================

function updatePremiumUI(isPremium) {

    premiumBanner.hidden = !isPremium;

    paymentButton.hidden = isPremium;

    leaderboardSection.hidden = !isPremium;

    leaderboardLocked.hidden = isPremium;

}


// ================= CREATE PAYMENT =================

paymentButton.addEventListener("click", async function () {

    try {

        paymentButton.disabled = true;

        paymentMessage.textContent = "Creating payment order...";

        if (typeof Cashfree === "undefined") {
            throw new Error("Cashfree SDK not loaded. Refresh the page.");
        }

        // Create order from backend
        const response = await axios.post(
            `${API_URL}/api/payment/create-order`,
            {},
            getAuthConfig()
        );

        const paymentSessionId =
            response.data.paymentSessionId;

        if (!paymentSessionId) {
            throw new Error("Payment session ID not received");
        }

        // Initialize Cashfree
        const cashfree = Cashfree({
            mode: "sandbox"
        });

        paymentMessage.textContent = "Opening payment checkout...";

        // Open Cashfree checkout
        const result = await cashfree.checkout({
            paymentSessionId: paymentSessionId,
            redirectTarget: "_self"
        });

        if (result?.error) {
            paymentMessage.textContent =
                result.error.message || "Unable to open checkout";
        }

    } catch (error) {

        console.log("PAYMENT ERROR:", error);

        if (!handleError(error)) {
            paymentMessage.textContent =
                error.response?.data?.message ||
                error.message ||
                "Payment failed";
        }

        paymentButton.disabled = false;
    }

});


// ================= VERIFY RETURNED PAYMENT =================

async function verifyReturnedPayment() {

    const url = new URL(window.location.href);

    const orderId = url.searchParams.get("order_id");

    // No payment return to verify
    if (!orderId) {
        return;
    }

    paymentMessage.textContent = "Verifying your payment...";

    try {

        const response = await axios.post(
            `${API_URL}/api/payment/verify`,
            {
                orderId: orderId
            },
            getAuthConfig()
        );

        if (response.data.isPremium) {

            updatePremiumUI(true);

            paymentMessage.textContent =
                "Payment successful! You are now a Premium User.";

            // Remove order ID from URL
            url.searchParams.delete("order_id");

            window.history.replaceState(
                {},
                document.title,
                url.pathname + url.search + url.hash
            );

        }

    } catch (error) {

        console.log("PAYMENT VERIFICATION ERROR:", error);

        if (!handleError(error)) {

            paymentMessage.textContent =
                error.response?.data?.message ||
                "Payment verification failed. Please try again.";
        }
    }
}


// ================= GET PREMIUM STATUS =================

async function loadPremiumStatus() {

    try {

        const response = await axios.get(
            `${API_URL}/api/payment/premium-status`,
            getAuthConfig()
        );

        const isPremium = response.data.isPremium;

        updatePremiumUI(isPremium);

        if (isPremium) {
            await loadLeaderboard();
        }

    } catch (error) {

        console.log("PREMIUM STATUS ERROR:", error);

        handleError(error);
    }
}


// ================= LOAD LEADERBOARD =================

async function loadLeaderboard() {

    try {

        const response = await axios.get(
            `${API_URL}/api/expenses/leaderboard`,
            getAuthConfig()
        );

        const leaderboard =
            response.data.leaderboard;

        leaderboardList.innerHTML = "";

        if (!leaderboard || leaderboard.length === 0) {
            leaderboardMessage.textContent =
                "No leaderboard data available";
            return;
        }

        leaderboardMessage.textContent = "";

        leaderboard.forEach((user, index) => {

            const li = document.createElement("li");

            const name = document.createElement("strong");

            name.textContent =
                `${index + 1}. ${user.name}`;

            const amount = document.createElement("span");

            amount.textContent =
                " - " +
                Number(user.totalExpense).toLocaleString(
                    "en-IN",
                    {
                        style: "currency",
                        currency: "INR"
                    }
                );

            li.appendChild(name);
            li.appendChild(amount);

            leaderboardList.appendChild(li);

        });

    } catch (error) {

        console.log("LEADERBOARD ERROR:", error);

        leaderboardMessage.textContent =
            error.response?.data?.message ||
            "Leaderboard is not available yet";

        handleError(error);
    }
}


// ================= GET ALL EXPENSES =================

async function getExpenses() {

    try {

        const response = await axios.get(
            `${API_URL}/api/expenses`,
            getAuthConfig()
        );

        const expenses = response.data.expenses;

        expenseList.innerHTML = "";

        if (!expenses || expenses.length === 0) {
            expenseList.textContent = "No expenses found";
            return;
        }

        expenses.forEach((expense) => {

            const li = document.createElement("li");

            const expenseData = document.createElement("span");

            expenseData.textContent =
                `${expense.expenseamount} - ${expense.description} - ${expense.category}`;

            const deleteButton = document.createElement("button");

            deleteButton.textContent = "Delete";
            deleteButton.type = "button";

            deleteButton.addEventListener("click", function () {
                deleteExpense(expense.id);
            });

            li.appendChild(expenseData);
            li.appendChild(deleteButton);

            expenseList.appendChild(li);

        });

    } catch (error) {

        console.log("GET EXPENSE ERROR:", error);

        if (!handleError(error)) {
            alert(
                error.response?.data?.message ||
                "Failed to fetch expenses"
            );
        }
    }
}


// ================= CREATE EXPENSE =================

expenseForm.addEventListener("submit", async function (event) {

    event.preventDefault();

    const expenseamount = Number(
        document.getElementById("expenceamount").value
    );

    const description =
        document.getElementById("description").value;

    const category =
        document.getElementById("category").value;

    try {

        const response = await axios.post(
            `${API_URL}/api/expenses`,
            {
                expenseamount,
                description,
                category
            },
            getAuthConfig()
        );

        alert(response.data.message);

        expenseForm.reset();

        await getExpenses();

        // Refresh leaderboard after adding expense
        if (!leaderboardSection.hidden) {
            await loadLeaderboard();
        }

    } catch (error) {

        console.log("CREATE EXPENSE ERROR:", error);

        if (!handleError(error)) {
            alert(
                error.response?.data?.message ||
                "Failed to add expense"
            );
        }
    }
});


// ================= DELETE EXPENSE =================

async function deleteExpense(id) {

    const confirmDelete = confirm(
        "Are you sure you want to delete this expense?"
    );

    if (!confirmDelete) {
        return;
    }

    try {

        const response = await axios.delete(
            `${API_URL}/api/expenses/${id}`,
            getAuthConfig()
        );

        alert(response.data.message);

        await getExpenses();

        if (!leaderboardSection.hidden) {
            await loadLeaderboard();
        }

    } catch (error) {

        console.log("DELETE EXPENSE ERROR:", error);

        if (!handleError(error)) {
            alert(
                error.response?.data?.message ||
                "Failed to delete expense"
            );
        }
    }
}


// ================= LOGOUT =================

logoutButton.addEventListener("click", function () {

    localStorage.removeItem("token");
    localStorage.removeItem("user");

    window.location.href = "/index.html";

});


// ================= INITIALIZE DASHBOARD =================

async function initializeDashboard() {

    if (!token) return;

    // Verify Cashfree payment if returning from checkout
    await verifyReturnedPayment();

    // Get current premium status
    await loadPremiumStatus();

    // Load current user's expenses
    await getExpenses();

}

initializeDashboard();
