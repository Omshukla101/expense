
const User = require("../utils/userutil");
const bcrypt = require("bcrypt");

// SIGNUP
async function createuser(req, res) {
    try {
        const { name, email, password } = req.body || {};

        if (!name || !email || !password) {
            return res.status(400).json({
                message: "Name, email and password required"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        // Check existing user
        const existingUser = await User.findOne({
            where: { email: normalizedEmail }
        });

        if (existingUser) {
            return res.status(409).json({
                message: "User already exists. Please login."
            });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Create user
        const newUser = await User.create({
            name,
            email: normalizedEmail,
            password: hashedPassword
        });

        return res.status(201).json({
            message: "User created successfully",
            user: {
                id: newUser.id,
                name: newUser.name,
                email: newUser.email
            }
        });

    } catch (error) {
        console.error("SIGNUP ERROR:", error);

        if (error.name === "SequelizeUniqueConstraintError") {
            return res.status(409).json({
                message: "User already exists. Please login."
            });
        }

        return res.status(500).json({
            message: "Internal server error"
        });
    }
}


// LOGIN
async function loginUser(req, res) {
    try {
        const { email, password } = req.body || {};

        if (!email || !password) {
            return res.status(400).json({
                message: "Email and password required"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        // Find existing user
        const existingUser = await User.findOne({
            where: { email: normalizedEmail }
        });

        if (!existingUser) {
            return res.status(404).json({
                message: "Email not found. Please signup."
            });
        }

        // Compare password
        const isPasswordCorrect = await bcrypt.compare(
            password,
            existingUser.password
        );

        if (!isPasswordCorrect) {
            return res.status(401).json({
                message: "Wrong password!"
            });
        }

        return res.status(200).json({
            message: "You are logged in successfully!",
            user: {
                id: existingUser.id,
                name: existingUser.name,
                email: existingUser.email
            }
        });

    } catch (error) {
        console.error("LOGIN ERROR:", error);

        return res.status(500).json({
            message: "Internal server error"
        });
    }
}

module.exports = {
    createuser,
    loginUser
};
