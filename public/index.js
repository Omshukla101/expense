
const API_URL = window.location.origin;

// HTML elements
const signupForm = document.getElementById("signupForm");
const loginForm = document.getElementById("loginForm");

const loginSection = document.getElementById("loginSection");

const signupMessage = document.getElementById("signupMessage");
const loginMessage = document.getElementById("loginMessage");

const paymentBtn = document.getElementById("paymentBtn");

if (paymentBtn) {
    paymentBtn.addEventListener("click", () => {
        window.location.href = "payment.html";
    });
}
// Show login form
document.getElementById("showLogin").addEventListener("click", () => {
    loginSection.hidden = false;
});


// SIGNUP
signupForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    const name = document.getElementById("name").value;
    const email = document.getElementById("email").value;
    const password = document.getElementById("password").value;

    try {

        const response = await axios.post(`${API_URL}/api/signup`, {
            name,
            email,
            password
        });

        signupMessage.textContent = response.data.message;
        alert(response.data.message);

        signupForm.reset();

    } catch (error) {

        if (error.response?.status === 409) {

            signupMessage.textContent = "User already exists. Please login.";

            alert("User already exists. Please login.");

            loginSection.hidden = false;

            document.getElementById("loginEmail").value = email;

        } else {

            const message = error.response?.data?.message || "Signup failed";

            signupMessage.textContent = message;
            alert(message);
        }
    }
});


// LOGIN
loginForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    const email = document.getElementById("loginEmail").value;
    const password = document.getElementById("loginPassword").value;

    try {

        const response = await axios.post(`${API_URL}/api/login`, {
            email,
            password
        });

        localStorage.setItem("token", response.data.token);
        if (response.data.user) {
            localStorage.setItem("user", JSON.stringify(response.data.user));
        }

        alert(response.data.message);

        // Redirect after successful login
        window.location.href = "dashboard.html";

    } catch (error) {

        const message = error.response?.data?.message || "Login failed";

        loginMessage.textContent = message;
        alert(message);
    }
});

const forgotBtn = document.getElementById('forgot-password-btn');
const forgotForm = document.getElementById('forgot-password-form');
const forgotMessage = document.getElementById('forgot-message');

// 1. Show/hide the forgot password form
forgotBtn.addEventListener('click', () => {
  forgotForm.style.display =
    forgotForm.style.display === 'none' ? 'block' : 'none';
  forgotMessage.textContent = '';
});

// 2. Submit email to backend via Axios
forgotForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  const email = document.getElementById('reset-email').value.trim();
  forgotMessage.textContent = 'Sending email...';

  try {
    const response = await axios.post(
      'http://localhost:3000/password/forgotpassword',
      { email }
    );

    forgotMessage.style.color = 'green';
    forgotMessage.textContent = response.data.message;
    forgotForm.reset();
  } catch (err) {
    forgotMessage.style.color = 'red';
    forgotMessage.textContent =
      err.response?.data?.message || 'Something went wrong. Please try again.';
    console.error(err);
  }
});