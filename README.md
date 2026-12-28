# Full-Stack User CRUD Application

This project is a complete HTML, CSS, JavaScript, Node.js, Express, and MySQL CRUD application. It creates, reads, updates, and deletes people from a MySQL `users` table without using a frontend framework or a page-refreshing form submission.

## Technology Stack

| Layer | Technology | Responsibility |
|---|---|---|
| Frontend | HTML5 | Form and directory structure |
| Styling | CSS | Responsive layout and field states |
| Browser logic | Vanilla JavaScript | Capture input, validate, call APIs, and update the DOM |
| Backend | Node.js and Express | HTTP server, routes, validation, and business rules |
| Database | MySQL | Permanent storage |
| Database driver | `mysql2/promise` | Connection pool and parameterized SQL |
| Cross-origin support | `cors` package | Allows browser-to-API requests across origins |

## Project Structure

- `index.html` - the user form and directory page.
- `styles.css` - the page layout and visual states.
- `script.js` - frontend validation, fetch requests, loops, conditions, and DOM updates.
- `server.js` - Express server, CORS configuration, API routes, validation, password hashing, and MySQL startup.
- `package.json` - project metadata, npm scripts, Node.js requirements, and dependencies.
- `package-lock.json` - exact resolved dependency versions.
- `.env` - local database and server settings; this file must not be committed.
- `DATABASE.md` - database schema and SQL operations.
- `INTERVIEW_QUESTIONS.md` - full-stack CRUD interview questions and answers.
- `display.html` - separate JavaScript display and popup practice page.

## Architecture and Request Flow

```text
Browser HTML form
    |
    | data validation and fetch()
    v
JavaScript API request (HTTP, JSON)
    |
    | GET, POST, PUT, or DELETE
    v
Node.js + Express route
    |
    | server validation, hashing, parameterized SQL
    v
MySQL users table
```

The frontend and backend do not access the database directly. JavaScript sends an HTTP request to Express, Express validates and processes the request, and `mysql2/promise` executes SQL against MySQL.

## How Frontend Data Is Captured

The form uses named controls in `index.html`:

```html
<input type="text" name="firstName">
<input type="text" name="lastName">
<input type="email" name="email">
<input type="password" name="password">
```

The submit handler in `script.js` first prevents normal form submission:

```javascript
form.addEventListener("submit", async (event) => {
    event.preventDefault();
});
```

It reads values through `form.elements`, removes extra spaces with `trim()`, and creates a JavaScript object:

```javascript
const data = {
    firstName: form.elements.firstName.value.trim(),
    lastName: form.elements.lastName.value.trim(),
    email: form.elements.email.value.trim(),
    password: passwordInput.value
};
```

The browser converts this object into JSON before sending it:

```javascript
body: JSON.stringify(data)
```

On update, an existing password is not sent when the password field is blank.

## Frontend Validation

Validation happens in multiple places:

1. HTML attributes provide the browser checks:
   - `required`
   - `maxlength`
   - `minlength="8"`
   - `type="email"`
2. `form.reportValidity()` asks the browser to validate the form.
3. JavaScript checks for blank trimmed names.
4. JavaScript checks password length when creating or changing a password.
5. Server responses populate field-specific errors with `showFieldErrors()`.

Example:

```javascript
if (data.firstName.length === 0 || data.lastName.length === 0) {
    showFieldErrors({
        ...(data.firstName.length === 0
            ? { firstName: "First name is required." }
            : {}),
        ...(data.lastName.length === 0
            ? { lastName: "Last name is required." }
            : {})
    });
    return;
}
```

Frontend validation improves the user experience, but it is never a security boundary. Users can bypass it using browser tools or direct HTTP requests, so every API route repeats validation in `server.js`.

## Backend Validation

`validateUser()` in `server.js` validates the JSON body and field types:

- The body must be a JSON object, not an array or primitive.
- First and last names must be non-empty strings of at most 80 characters.
- Email must be non-empty, at most 254 characters, and match a basic email pattern.
- On create, password must contain 8-128 characters.
- On update, password is optional; blank password means keep the existing password.
- The route validates `:id` as a positive safe integer.

Emails are normalized with `trim().toLowerCase()`, and MySQL enforces one row per email using a `UNIQUE` constraint. Invalid input returns HTTP `400` with an `errors` object. Duplicate email addresses return HTTP `409`.

## API Interaction

The browser helper in `script.js` sends requests and handles failures:

```javascript
async function request(url, options) {
    const response = await fetch(`${apiBaseUrl}${url}`, options);
    const result = await response.json();

    if (!response.ok) {
        const error = new Error(result.message || `Request failed (${response.status}).`);
        error.fields = result.errors || {};
        throw error;
    }

    return result;
}
```

### API Routes

| Operation | HTTP method | Route | Frontend action | Database operation |
|---|---|---|---|---|
| Create | `POST` | `/api/users` | Submit create form | `INSERT` |
| Read | `GET` | `/api/users` | Page load or refresh | `SELECT` |
| Update | `PUT` | `/api/users/:id` | Edit and save | `UPDATE` |
| Delete | `DELETE` | `/api/users/:id` | Confirm and delete | `DELETE` |

Create example:

```javascript
await request("/api/users", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data)
});
```

Read example:

```javascript
const result = await request("/api/users");
users = result.data;
renderUsers();
```

Update example:

```javascript
await request(`/api/users/${editingUserId}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data)
});
```

Delete example:

```javascript
await request(`/api/users/${user.id}`, { method: "DELETE" });
```

Express returns JSON and appropriate status codes such as `200`, `201`, `400`, `404`, `409`, `413`, and `500`.

## Conditions and Loops

Conditions are used for decisions such as create versus update, edit versus delete, valid versus invalid input, and found versus missing records.

Examples:

```javascript
const isEditing = editingUserId !== null;
```

```javascript
if (editingUserId !== null) {
    // Update an existing user
} else {
    // Create a new user
}
```

The `&&`, `||`, ternary, and spread operators are used for concise conditional behavior.

Loops are used to process collections:

- `users.forEach((user) => { ... })` creates one table row for every user.
- `form.querySelectorAll(".field-error").forEach(...)` clears every field error.
- `Object.entries(errors).forEach(...)` displays each server validation error.
- `.find((item) => item.id === Number(button.dataset.id))` searches for the clicked user's record.
- MySQL joins no result loops in this app: it can directly return every selected row as an array.

JavaScript DOM methods such as `replaceChildren()`, `createElement()`, `append()`, and `textContent` update the page without reloading it.

## CORS and Cross-Origin Requests

CORS means Cross-Origin Resource Sharing. An origin consists of a scheme, host, and port. These have different origins:

- `http://localhost:3000`
- `http://127.0.0.1:3000`
- `file://` (a file opened directly in the browser)

The server enables CORS in `server.js`:

```javascript
const cors = require("cors");

app.use(cors());
app.use(express.json({ limit: "10kb" }));
```

`app.use(cors())` adds headers that tell the browser the API permits cross-origin requests. A restricted production configuration could be written as:

```javascript
app.use(cors({
    origin: "https://your-frontend-domain.example",
    methods: ["GET", "POST", "PUT", "DELETE"],
    allowedHeaders: ["Content-Type"]
}));
```

The frontend automatically supports direct-file and served-file use:

```javascript
const apiBaseUrl =
    window.location.protocol === "file:"
        ? "http://localhost:3000"
        : "";
```

- When opened through Express, requests go to the same origin, for example `http://localhost:3000/api/users`.
- When opened as a `file://` page, requests use `http://localhost:3000/api/users`.
- CORS allows this only while the Node.js server is running.

For a production deployment, serve the frontend and API from one origin or use a restricted CORS origin allowlist. Do not expose a wildcard origin if credentials or private data are involved.

## Running the Application

### Requirements

- Node.js 20.12 or later
- npm
- MySQL 8.0 or later

### 1. Create the database

```sql
CREATE DATABASE crud_tasks
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
```

The server creates the `users` table automatically at startup.

### 2. Configure `.env`

```dotenv
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=crud_tasks
PORT=3000
```

Use an account with permission to access the database and create the table. Never commit real credentials.

### 3. Install dependencies

```powershell
npm install
```

`npm install` reads `package.json` and `package-lock.json`, downloads dependencies, and creates or updates `node_modules`.

### 4. Start the Node.js server

```powershell
npm start
```

This script runs:

```powershell
node server.js
```

The server loads environment variables, creates a MySQL connection pool, creates the table, configures middleware, registers routes, and listens on the configured port.

### 5. Open the application

Navigate to:

```text
http://localhost:3000
```

The server serves `index.html`, `styles.css`, and `script.js`. Keep the terminal process running.

### HTTP, Protocols, Host, and Port

- `http://` is the application protocol in this local setup.
- `localhost` is the loopback hostname that points to the local computer.
- `3000` is the Express TCP port. It is configurable with `PORT`.
- `3306` is MySQL's default TCP port.
- JSON is the request and response data format.
- The Browser uses HTTP methods: `GET`, `POST`, `PUT`, and `DELETE`.
- HTTPS and TLS would be required for encrypted public deployment, especially for passwords and personal data.

## Password Handling

Passwords are never stored as plain text:

```javascript
const salt = crypto.randomBytes(16).toString("hex");
crypto.scrypt(password, salt, 64, callback);
```

The database stores `${salt}:${derivedKey}` in `password_hash`. The list API does not select or return password hashes. A real production authentication system may also add rate limiting, account lockout, HTTPS, secure sessions or tokens, and a timing-safe verification method.

## `package.json` and npm

`package.json` is the npm project manifest, not a JavaScript file and not a Node.js runtime. It describes:

- `name`, `version`, and project metadata
- `main: "server.js"`
- npm scripts such as `npm start`
- dependencies: `express`, `cors`, and `mysql2`
- the Node.js engine requirement
- module format through `"type": "commonjs"`

The start script is important:

```json
"scripts": {
    "start": "node server.js"
}
```

Because the dependencies are declared in `package.json`, another developer only needs `npm install` after cloning. `package-lock.json` records exact dependency resolution for reproducible installs.

If someone runs `node server.js` directly, npm scripts are not required. If someone uses `npm start`, npm reads `package.json` and executes `node server.js`.

## Common Commands

```powershell
npm install
npm start
node server.js
```

Stop the server with `Ctrl+C`.

## Troubleshooting

| Problem | Check |
|---|---|
| Cannot reach API | Node server is running at the configured port |
| MySQL connection error | Host, port, username, password, and database name |
| Table not created | Database account has `CREATE TABLE` permission |
| CORS error | Backend is running and CORS middleware is loaded |
| Duplicate email | Use a unique email or update the existing record |
| Invalid JSON | Send a valid JSON object with `Content-Type: application/json` |
| Port already in use | Stop the process using the port or set a different `PORT` |

For SQL details, see [DATABASE.md](DATABASE.md). For interview practice, see [INTERVIEW_QUESTIONS.md](INTERVIEW_QUESTIONS.md).
