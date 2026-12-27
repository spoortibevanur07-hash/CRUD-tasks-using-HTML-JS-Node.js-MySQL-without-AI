const express = require("express");
const mysql = require("mysql2");
const cors = require("cors");

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// MySQL Connection
const db = mysql.createConnection({

    host: "localhost",
    user: "root",
    password: "",
    database: "crud task"

});

// Database connection
db.connect((error) => {

    if (error) {

        console.error("Database connection failed:", error);

    } else {

        console.log("Connected to MySQL database successfully");

    }

});

// Register API
app.post("/register", (req, res) => {

    const { firstName, lastName, email, password } = req.body;

    const insSql = `
        INSERT INTO users
        (firstName, lastName, email, password)
        VALUES (?, ?, ?, ?)
    `;

    db.query(insSql, [firstName, lastName, email, password],
        (error, result) => {

            if (error) {

                console.error("Database error:", error);

                return res.status(500).json({
                    message: "Database error"
                });

            }

            return res.status(201).json({
                message: "User registered successfully",
                userId: result.insertId
            });

        });

});

// Retrieve users API
app.get("/users", (req, res) => {

    const selectSql = `
        SELECT firstName, lastName, email
        FROM users
    `;

    db.query(selectSql, (error, results) => {

        if (error) {

            console.error("Database error:", error);

            return res.status(500).json({
                message: "Could not retrieve users"
            });

        }

        return res.status(200).json(results);

    });

});

// Start server
app.listen(3000, () => {

    console.log("Server is running on http://localhost:3000");

});