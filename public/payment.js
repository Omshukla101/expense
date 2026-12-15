
const payBtn = document.getElementById("payBtn");
const message = document.getElementById("message");

const token = localStorage.getItem("token");
if (!token) {
    window.location.href = "/index.html";
}

const cashfree = Cashfree({
    mode: "sandbox"
});

payBtn.addEventListener("click", async () => {

    try {
        message.innerText = "Creating payment order...";

        const currentToken = localStorage.getItem("token");
        if (!currentToken) {
            window.location.href = "/index.html";
            return;
        }

        const response = await fetch("/api/payment/create-order", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${currentToken}`
            }
        });

        const data = await response.json();

        if (response.status === 401) {
            localStorage.removeItem("token");
            localStorage.removeItem("user");
            window.location.href = "/index.html";
            return;
        }

        if (!response.ok) {
            throw new Error(data.message || "Unable to create order");
        }

        message.innerText = "Opening payment...";

        const result = await cashfree.checkout({
            paymentSessionId: data.paymentSessionId,
            redirectTarget: "_self"
        });

        if (result.error) {
            message.innerText = result.error.message;
        }

    } catch (error) {
        console.error(error);
        message.innerText = error.message;
    }

});