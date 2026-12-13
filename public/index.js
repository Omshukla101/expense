
const API_URL = "http://localhost:3000";

// HTML elements
const signupForm = document.getElementById("signupForm");
const loginForm = document.getElementById("loginForm");

const loginSection = document.getElementById("loginSection");
const profileSection = document.getElementById("profileSection");

const signupMessage = document.getElementById("signupMessage");
const loginMessage = document.getElementById("loginMessage");


// Show login form on button click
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

        const response = await axios.post('http://localhost:3000/api/signup', {
            name,
            email,
            password
        });

        signupMessage.textContent = response.data.message;
        alert(response.data.message);

        signupForm.reset();

    } catch (error) {

        if (error.response?.status === 409) {

            signupMessage.textContent =
                "User already exists. Please login.";
          alert( "User already exists. Please login.");
            // Open login form
            loginSection.hidden = false;

            // Fill existing email
            document.getElementById("loginEmail").value = email;

        } else {

            signupMessage.textContent =
                error.response?.data?.message || "Signup failed";
                alert("Signup failed");
        }
    }
});


// LOGIN
loginForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    const email = document.getElementById("loginEmail").value;
    const password = document.getElementById("loginPassword").value;

    try {

        const response = await axios.post('http://localhost:3000/api/login', {
            email,
            password
        });

        loginMessage.textContent = response.data.message;
        alert(response.data.message);

        const user = response.data.user;

        // Hide signup and login
        signupForm.hidden = true;
        loginSection.hidden = true;

        // Open profile form
        profileSection.hidden = false;

        document.getElementById("profileName").value = user.name;
        document.getElementById("profileEmail").value = user.email;

    } catch (error) {

        loginMessage.textContent =
            error.response?.data?.message || "Login failed";
    }
});


