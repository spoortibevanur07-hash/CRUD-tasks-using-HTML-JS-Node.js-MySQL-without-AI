# Full-Stack CRUD Interview Questions and Answers

This guide uses the HTML, JavaScript, Node.js, Express, and MySQL implementation in this project.

## 1. What does this application do?

It provides Create, Read, Update, and Delete operations for people:

- Create: adds a person to MySQL.
- Read: loads people into the HTML directory.
- Update: edits a person's name, email, or password.
- Delete: removes a person after browser confirmation.

## 2. What is full-stack CRUD?

CRUD is Create, Read, Update, and Delete. The frontend captures user input, the backend API validates and processes requests, and the database stores persistent records.

## 3. Explain the request flow.

```text
HTML form -> JavaScript submit handler -> fetch() -> Express route
-> validation -> parameterized SQL -> MySQL -> JSON response
-> JavaScript DOM update
```

The browser never communicates with MySQL directly.

## 4. How is form data captured?

The JavaScript submit handler calls `event.preventDefault()`, reads `form.elements`, trims text values, and builds a JavaScript object. `JSON.stringify()` converts the object to JSON and `fetch()` sends it to Express.

## 5. Why does frontend validation exist if the backend validates too?

Frontend validation gives immediate feedback and prevents unnecessary requests. Backend validation is mandatory because browser data can be bypassed or modified. The server must enforce every security and data rule.

## 6. What frontend validations are present?

- HTML `required`
- `minlength`, `maxlength`, and `type="email"`
- `form.reportValidity()`
- Names cannot be blank after trimming
- Password must contain 8-128 characters
- Server validation errors are mapped to form fields

## 7. What backend validations are present?

`validateUser()` verifies that:

- The body is a JSON object
- Names are strings and are 1-80 characters
- Email is a 1-254-character string matching a basic format
- Create requires an 8-128-character password
- Update password is optional
- Route IDs are positive, safe integers

## 8. How are conditions used?

Examples include:

- `if (validation.errors)` checks failed validation.
- `if (editingUserId === null)` chooses create or update behavior.
- `if (!response.ok)` handles HTTP errors.
- `if (button.dataset.action === "edit")` handles edit clicks.
- `if (!window.confirm(...))` stops deletion if cancelled.

## 9. How are loops used?

- `users.forEach(...)` renders one row per user.
- `Object.entries(errors).forEach(...)` renders server field errors.
- `form.querySelectorAll(...).forEach(...)` clears field errors or attributes.
- `Array` methods such as `.find()` search the loaded users.

## 10. What JavaScript function sends API requests?

The `request(url, options)` async function calls `fetch()`, parses JSON, checks `response.ok`, and throws an error containing server field errors when the request fails.

## 11. What HTTP methods are used?

| Method | Purpose |
|---|---|
| `GET` | Read users |
| `POST` | Create a user |
| `PUT` | Update a user |
| `DELETE` | Delete a user |

These methods follow REST-style operation mapping.

## 12. What is REST?

Representational State Transfer is an architectural style using resources and standard HTTP methods. `/api/users` represents a collection; `/api/users/:id` represents one resource.

## 13. What is Express middleware?

Middleware functions run in order before the route result is returned. This project uses:

- `cors()` for cross-origin headers
- `express.json()` for JSON parsing
- route handlers for API operations
- error middleware for JSON parse and server errors

## 14. What does CORS mean?

CORS means Cross-Origin Resource Sharing. It controls whether one origin may call a browser API at another origin. The server permits requests with:

```javascript
app.use(cors());
```

An origin combines scheme, hostname, and port.

## 15. Does CORS secure the backend?

No. CORS is enforced mainly by browsers. It does not stop direct HTTP clients or malicious API callers. Authentication, authorization, input validation, HTTPS, rate limiting, and least-privilege database access must provide security.

## 16. What CORS configuration is safer in production?

```javascript
app.use(cors({
    origin: "https://your-frontend.example",
    methods: ["GET", "POST", "PUT", "DELETE"],
    allowedHeaders: ["Content-Type"]
}));
```

This allows only the selected frontend origin and required methods and headers.

## 17. What is JSON?

JSON is JavaScript Object Notation. It is a text format used for API requests and responses. In this app:

```javascript
headers: { "Content-Type": "application/json" }
body: JSON.stringify(data)
```

## 18. What is HTTP?

HTTP is the application protocol used to exchange requests and responses between browser and server. This project is served over `http://localhost:3000`.

## 19. What is the difference between HTTP and HTTPS?

HTTP sends data without transport encryption. HTTPS adds TLS encryption and certificate verification. Public or networked applications should use HTTPS, especially for passwords and personal data.

## 20. What are protocol, host, and port?

- Protocol: `http`
- Host: `localhost`
- Port: `3000`

For `http://localhost:3000/api/users`, the protocol is HTTP, the host is the local computer, and port `3000` receives the request.

## 21. What does `localhost` mean?

`localhost` resolves to the local machine's loopback interface. It is commonly used during development.

## 22. What runs on port 3000?

The Express Node.js server listens on port `3000` by default:

```javascript
const port = Number(process.env.PORT || 3000);
app.listen(port, () => {
    console.log(`App is running at http://localhost:${port}`);
});
```

MySQL normally listens on port `3306`.

## 23. How does Node.js run the application?

Node.js executes `server.js`:

```powershell
node server.js
```

The file creates the Express app, loads environment variables, creates a database pool, prepares the table, and starts HTTP listening.

## 24. Why is Express used?

Express simplifies Node.js HTTP handling by providing:

- Route registration
- JSON middleware
- Static file responses
- Request and response objects
- Middleware and error handlers

## 25. What is `package.json`?

`package.json` is npm's project manifest. It includes scripts, dependencies, metadata, module format, and Node.js version requirements.

## 26. Why is `npm start` useful?

This project defines:

```json
"scripts": {
    "start": "node server.js"
}
```

Therefore `npm start` runs the server through the project script.

## 27. What is the difference between `package.json` and `package-lock.json`?

`package.json` declares project scripts and dependency ranges. `package-lock.json` locks exact resolved dependency versions and dependency relationships for reproducible installation.

## 28. What does `npm install` do?

It reads dependency declarations and install metadata, downloads packages, and creates or updates `node_modules`. In this project it installs Express, CORS, and `mysql2`.

## 29. What is `mysql2/promise`?

`mysql2/promise` is a MySQL driver that exposes promise-based database operations. It works with `async` and `await` and provides a connection pool.

## 30. What is a connection pool?

A pool maintains reusable database connections. This app creates up to 10 connections and reuses them:

```javascript
connectionLimit: 10
```

It is more efficient than opening a separate connection for every query.

## 31. What is SQL injection?

SQL injection is an attack that modifies SQL by inserting malicious input. This project prevents it with placeholders:

```javascript
db.execute("SELECT ... WHERE id = ?", [id]);
```

The driver sends input as data rather than merging it into SQL text.

## 32. What does `execute()` do?

`execute()` prepares and runs a parameterized SQL statement. This app destructures the returned array:

```javascript
const [rows] = await db.execute(...);
```

For `INSERT`, `UPDATE`, and `DELETE`, the result can contain `insertId` or `affectedRows`.

## 33. What database table is used?

The `users` table stores:

- `id`
- `first_name`
- `last_name`
- `email`
- `password_hash`
- `created_at`

The table is created if missing during server startup.

## 34. What is a primary key?

The primary key uniquely identifies each row. `users.id` is `INT UNSIGNED`, auto-increments, and is the primary key.

## 35. What is a unique constraint?

`email` has a `UNIQUE` constraint, preventing duplicate email addresses at the database level. A duplicate produces MySQL error code `ER_DUP_ENTRY`, which Express converts to HTTP `409`.

## 36. Why is password hashing used?

Hashing protects passwords when data is compromised. The app uses Node.js `crypto.scrypt` and a random 16-byte salt. It stores the salt and derived key as text, never the plain password.

## 37. What happens during create?

1. JavaScript sends `POST /api/users`.
2. Express validates and normalizes input.
3. Password is salted and hashed.
4. Parameterized `INSERT` stores the row.
5. Express returns `201` and public user data.
6. JavaScript reloads the directory.

## 38. What happens during read?

The page calls `GET /api/users`. Express runs `SELECT`, MySQL returns rows, and JavaScript builds the table. Password hashes are excluded.

## 39. What happens during update?

`PUT /api/users/:id` validates the ID and body. It builds an `UPDATE` statement. If a password is supplied, it adds `password_hash` to the SQL and hashes it. A missing record returns `404`.

## 40. What happens during delete?

JavaScript asks `window.confirm()`. If confirmed, it sends `DELETE /api/users/:id`. Express validates the ID and executes `DELETE WHERE id = ?`. If no row is affected, Express returns `404`.

## 41. What is an affected row?

`affectedRows` shows how many rows an update or delete changed. Zero means no matching row or no actual changed value.

## 42. Why is the update route `PUT` and not `PATCH`?

`PUT` is used here because the route replaces the editable user fields. In a more granular API that changed only one field, `PATCH` could be appropriate.

## 43. What status codes are used?

- `200`: successful read, update, or delete
- `201`: record created
- `400`: invalid input or ID
- `404`: route or user not found
- `409`: duplicate email
- `413`: JSON body over 10 KB
- `500`: unexpected server error

## 44. How does Express handle a not-found API route?

After API route definitions, this middleware runs:

```javascript
app.use("/api", (req, res) => {
    res.status(404).json({ message: "API endpoint not found." });
});
```

## 45. How are errors handled?

Database and route errors go to the next error middleware. Invalid JSON and oversized JSON receive `400` and `413` responses. Unexpected errors are logged and return a generic `500` message so internal details are not exposed.

## 46. What is async/await?

`async` marks a function that may wait for a promise. `await` pauses that function until the promise resolves. It is used for fetch calls and MySQL operations.

## 47. What is the DOM?

The Document Object Model is the browser's JavaScript representation of HTML elements. This app uses DOM methods to create table rows, show messages, and move focus.

## 48. What is event delegation?

The directory table has one click listener on `userRows`. When an Edit or Delete button is clicked, `event.target.closest("button[data-action]")` identifies the action and row. This avoids adding separate listeners to every row.

## 49. What is `type="commonjs"`?

It tells Node.js to use CommonJS modules. The project imports packages using `require()` and exports behavior through Node.js modules where needed.

## 50. What is `.env` used for?

`.env` stores environment-specific values such as database credentials and server port. `server.js` loads it with `process.loadEnvFile()` when available.

## 51. How do environment variables improve configuration?

They separate configuration from source code. Different machines can use different database credentials or ports without changing `server.js`.

## 52. Why is `.env` not committed?

It can contain database passwords and is environment-specific. The repository's `.gitignore` should exclude it.

## 53. What is the benefit of a parameterized SQL query?

It prevents SQL injection and keeps SQL structure separate from values.

## 54. What is the difference between `null` and `undefined`?

`null` is an assigned absence of value. `undefined` means no value or property was assigned. During update validation, the password is omitted or left blank to mean keep the existing value.

## 55. How can this application be improved for production?

- Add authentication and authorization
- Use HTTPS
- Add account-specific access control
- Rate-limit login and API requests
- Add CSRF protection if using cookies
- Use a migration system
- Use a real password verification function and stronger production authentication
- Restrict CORS origins
- Add automated tests
- Add structured logging and monitoring
- Rotate database credentials and use least-privilege accounts

## 56. What is the difference between this app and an SPA framework app?

This app uses plain HTML and JavaScript. An SPA framework can provide component state, routing, and tooling abstractions, but this project demonstrates the same basic HTTP, DOM, validation, and database concepts without a framework.
