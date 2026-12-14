
const API_URL = "http://localhost:3000";

const expenseForm = document.getElementById("expenseForm");
const expenseList = document.getElementById("listOfExpence");

expenseForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    // Get input values
    const expenseamount = Number(
        document.getElementById("expenceamount").value
    );

    const description = document.getElementById("description").value;

    const category = document.getElementById("category").value;

    try {

        // Send expense data to backend
        const response = await axios.post(`${API_URL}/api/expenses`, {
            expenseamount,
            description,
            category
        });

        alert(response.data.message || "Expense added successfully!");

        // Create list item
        const li = document.createElement("li");

        li.textContent = `${expenseamount} - ${description} - ${category}`;

        // Display expense
        expenseList.appendChild(li);

        // Clear form
        expenseForm.reset();

    } catch (error) {

        console.log("ERROR:", error);

        alert(
            error.response?.data?.message || "Failed to add expense"
        );

    }

});
