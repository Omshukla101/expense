
const API_URL = window.location.origin;

const expenseForm = document.getElementById("expenseForm");
const expenseList = document.getElementById("listOfExpence");

// Get JWT token saved during login
const token = localStorage.getItem("token");

// Check whether user is logged in
if (!token) {
    window.location.href = "/index.html";
}

// Send JWT in every expense API request
function getAuthConfig() {
    return {
        headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`
        }
    };
}

// Handle authentication errors
function handleError(error) {
    if (error.response?.status === 401) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        window.location.href = "/index.html";
        return true;
    }

    return false;
}


// ================= GET ALL EXPENSES =================

async function getExpenses() {
    try {

        const response = await axios.get(
            `${API_URL}/api/expenses`,
            getAuthConfig()
        );

        const expenses = response.data.expenses;

        // Clear old data
        expenseList.innerHTML = "";

        if (expenses.length === 0) {
            expenseList.textContent = "No expenses found";
            return;
        }

        // Display each expense
        expenses.forEach((expense) => {

            const li = document.createElement("li");

            const expenseData = document.createElement("span");

            expenseData.textContent =
                `${expense.expenseamount} - ${expense.description} - ${expense.category}`;

            // Create delete button
            const deleteButton = document.createElement("button");

            deleteButton.textContent = "Delete";
            deleteButton.type = "button";

            deleteButton.addEventListener("click", function() {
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

expenseForm.addEventListener("submit", async function(event) {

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

        // Clear form
        expenseForm.reset();

        // Fetch updated expenses
        await getExpenses();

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

        // Refresh list after deletion
        await getExpenses();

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


// ================= PAYMENT =================

const paymentButton = document.getElementById("paymentBtn");

if (paymentButton) {
    paymentButton.addEventListener("click", function() {
        window.location.href = "/payment.html";
    });
}


// ================= LOGOUT =================

const logoutButton = document.getElementById("logoutBtn");

if (logoutButton) {

    logoutButton.addEventListener("click", function() {

        localStorage.removeItem("token");
        localStorage.removeItem("user");

        window.location.href = "/index.html";

    });
}


// ================= LOAD EXPENSES =================

// Fetch data when dashboard opens
if (token) {
    getExpenses();
}
