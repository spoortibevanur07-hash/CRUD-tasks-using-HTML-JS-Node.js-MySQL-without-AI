const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const express = require("express");
const cors = require("cors");
const mysql = require("mysql2/promise");

const envPath = path.join(__dirname, ".env");
if (fs.existsSync(envPath)) {
    process.loadEnvFile(envPath);
}

const app = express();
const port = Number(process.env.PORT || 3000);
const webRoot = __dirname;
 
const db = mysql.createPool({
    host: process.env.DB_HOST || "localhost",
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "crud_tasks",
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

app.use(cors());
app.use(express.json({ limit: "10kb" }));
app.get("/", (req, res) => res.sendFile(path.join(webRoot, "index.html")));
app.get("/styles.css", (req, res) => res.sendFile(path.join(webRoot, "styles.css")));
app.get("/script.js", (req, res) => res.sendFile(path.join(webRoot, "script.js")));

function validateName(value, field, errors) {
    if (typeof value !== "string" || value.trim().length === 0) {
        errors[field] = `${field} is required.`;
        return null;
    }

    const name = value.trim();
    if (name.length > 80) {
        errors[field] = `${field} must be 80 characters or fewer.`;
        return null;
    }

    return name;
}

function validateUser(body, isUpdate) {
    if (!body || typeof body !== "object" || Array.isArray(body)) {
        return { errors: { body: "A JSON object is required." } };
    }

    const errors = {};
    const firstName = validateName(body.firstName, "firstName", errors);
    const lastName = validateName(body.lastName, "lastName", errors);
    let email = null;

    if (typeof body.email !== "string" || body.email.trim().length === 0) {
        errors.email = "email is required.";
    } else {
        email = body.email.trim().toLowerCase();
        if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            errors.email = "Enter a valid email address.";
        }
    }

    let password;
    if (!isUpdate || (body.password !== undefined && body.password !== "")) {
        if (typeof body.password !== "string" || body.password.length < 8 || body.password.length > 128) {
            errors.password = "Password must be between 8 and 128 characters.";
        } else {
            password = body.password;
        }
    }

    if (Object.keys(errors).length > 0) {
        return { errors };
    }

    return { user: { firstName, lastName, email, password } };
}

function hashPassword(password) {
    const salt = crypto.randomBytes(16).toString("hex");
    return new Promise((resolve, reject) => {
        crypto.scrypt(password, salt, 64, (error, derivedKey) => {
            if (error) {
                reject(error);
                return;
            }
            resolve(`${salt}:${derivedKey.toString("hex")}`);
        });
    });
}

function parseUserId(value) {
    if (!/^[1-9]\d*$/.test(value)) {
        return null;
    }
    const id = Number(value);
    return Number.isSafeInteger(id) ? id : null;
}

app.post("/api/users", async (req, res, next) => {
    const validation = validateUser(req.body, false);
    if (validation.errors) {
        return res.status(400).json({ message: "Please correct the highlighted fields.", errors: validation.errors });
    }

    try {
        const passwordHash = await hashPassword(validation.user.password);
        const [result] = await db.execute(
            "INSERT INTO users (first_name, last_name, email, password_hash) VALUES (?, ?, ?, ?)",
            [validation.user.firstName, validation.user.lastName, validation.user.email, passwordHash]
        );
        return res.status(201).json({
            message: "Account created successfully.",
            data: {
                id: result.insertId,
                firstName: validation.user.firstName,
                lastName: validation.user.lastName,
                email: validation.user.email
            }
        });
    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({ message: "An account with this email already exists." });
        }
        return next(error);
    }
});

app.get("/api/users", async (req, res, next) => {
    try {
        const [rows] = await db.execute(
            "SELECT id, first_name AS firstName, last_name AS lastName, email FROM users ORDER BY id DESC"
        );
        return res.json({ data: rows });
    } catch (error) {
        return next(error);
    }
});

app.put("/api/users/:id", async (req, res, next) => {
    const id = parseUserId(req.params.id);
    if (id === null) {
        return res.status(400).json({ message: "User ID must be a positive integer." });
    }

    const validation = validateUser(req.body, true);
    if (validation.errors) {
        return res.status(400).json({ message: "Please correct the highlighted fields.", errors: validation.errors });
    }

    try {
        const values = [
            validation.user.firstName,
            validation.user.lastName,
            validation.user.email
        ];
        let sql = "UPDATE users SET first_name = ?, last_name = ?, email = ?";

        if (validation.user.password) {
            sql += ", password_hash = ?";
            values.push(await hashPassword(validation.user.password));
        }
        sql += " WHERE id = ?";
        values.push(id);

        const [result] = await db.execute(sql, values);
        if (result.affectedRows === 0) {
            const [rows] = await db.execute("SELECT id FROM users WHERE id = ?", [id]);
            if (rows.length === 0) {
                return res.status(404).json({ message: "User not found." });
            }
        }

        return res.json({
            message: "User updated successfully.",
            data: {
                id,
                firstName: validation.user.firstName,
                lastName: validation.user.lastName,
                email: validation.user.email
            }
        });
    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({ message: "An account with this email already exists." });
        }
        return next(error);
    }
});

app.delete("/api/users/:id", async (req, res, next) => {
    const id = parseUserId(req.params.id);
    if (id === null) {
        return res.status(400).json({ message: "User ID must be a positive integer." });
    }

    try {
        const [result] = await db.execute("DELETE FROM users WHERE id = ?", [id]);
        if (result.affectedRows === 0) {
            return res.status(404).json({ message: "User not found." });
        }
        return res.json({ message: "User deleted successfully." });
    } catch (error) {
        return next(error);
    }
});

app.use("/api", (req, res) => {
    res.status(404).json({ message: "API endpoint not found." });
});

app.use((error, req, res, next) => {
    if (res.headersSent) {
        return next(error);
    }
    if (error.type === "entity.parse.failed") {
        return res.status(400).json({ message: "Request body must contain valid JSON." });
    }
    if (error.type === "entity.too.large") {
        return res.status(413).json({ message: "Request body is too large." });
    }

    console.error("Request failed:", error);
    return res.status(500).json({ message: "An unexpected server error occurred." });
});

async function start() {
    await db.execute(`
        CREATE TABLE IF NOT EXISTS users (
            id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
            first_name VARCHAR(80) NOT NULL,
            last_name VARCHAR(80) NOT NULL,
            email VARCHAR(254) NOT NULL UNIQUE,
            password_hash VARCHAR(255) NOT NULL,
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    app.listen(port, () => {
        console.log(`App is running at http://localhost:${port}`);
    });
}

start().catch((error) => {
    console.error("Could not start the server. Check the MySQL connection and database configuration.", error);
    process.exitCode = 1;
});
