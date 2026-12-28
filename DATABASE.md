# MySQL Database Guide

This document explains the database setup, schema, SQL queries, data flow, constraints, and operations used by the application.

## Database Location

The application uses:

- Database name: `crud_tasks`
- Default server: `localhost`
- Default port: `3306`
- Default table: `users`

These values can be configured through `.env` variables:

```dotenv
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=crud_tasks
```

## Create the Database

```sql
CREATE DATABASE crud_tasks
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
```

### Character Set

`utf8mb4` is a MySQL character set that stores Unicode characters, including emojis. `utf8mb4_unicode_ci` is a Unicode-aware, case-insensitive collation for text comparisons.

### USE Database

```sql
USE crud_tasks;
```

## Automatic Table Creation

`server.js` runs this SQL after connecting:

```sql
CREATE TABLE IF NOT EXISTS users (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    first_name VARCHAR(80) NOT NULL,
    last_name VARCHAR(80) NOT NULL,
    email VARCHAR(254) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;
```

`CREATE TABLE IF NOT EXISTS` creates the table only when it does not already exist. The app account must have permission to create a table.

## `users` Schema

| Column | SQL type | Rules | Purpose |
|---|---|---|---|
| `id` | `INT UNSIGNED` | `NOT NULL`, `AUTO_INCREMENT`, `PRIMARY KEY` | Unique numeric identifier |
| `first_name` | `VARCHAR(80)` | `NOT NULL` | Person's first name |
| `last_name` | `VARCHAR(80)` | `NOT NULL` | Person's last name |
| `email` | `VARCHAR(254)` | `NOT NULL`, `UNIQUE` | Normalized unique email |
| `password_hash` | `VARCHAR(255)` | `NOT NULL` | Salt and scrypt-derived password data |
| `created_at` | `TIMESTAMP` | `NOT NULL`, current timestamp default | Record creation time |

## Column Details

### `id`

The primary key is an unsigned integer. `AUTO_INCREMENT` automatically assigns a new ID when a row is inserted.

Example generated values:

```text
1
2
3
```

Unsigned means the IDs are non-negative.

### `first_name` and `last_name`

The fields allow up to 80 characters and reject `NULL`. Names are trimmed in JavaScript and again checked by the backend.

### `email`

The field allows up to 254 characters. It is normalized to lowercase, trimmed, and marked `UNIQUE`. The `UNIQUE` constraint prevents different users with the same stored email.

### `password_hash`

The app stores a derived password value, not the original password:

```text
<16-byte-random-salt-in-hex>:<64-byte-scrypt-result-in-hex>
```

The 255-character field has enough space for this string.

### `created_at`

MySQL sets this automatically when a row is inserted. The app does not send or update this column.

## Engine and Storage

The table uses InnoDB:

```sql
ENGINE=InnoDB
```

InnoDB supports transactions, row-level locking, and foreign key features. It is appropriate for relational CRUD data.

## Data Types

- `INT`: integer number
- `VARCHAR(n)`: variable-length text with a maximum length
- `TIMESTAMP`: date and time value
- `UNSIGNED`: non-negative numeric values
- `NOT NULL`: value is required
- `AUTO_INCREMENT`: database-generated next integer

## Database Connection Pool

`server.js` uses:

```javascript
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
```

A pool reuses up to 10 connections. `queueLimit: 0` means the pool does not limit waiting requests.

## Parameterized SQL

The app uses `db.execute(sql, values)`. `?` placeholders prevent SQL injection:

```javascript
await db.execute(
    "SELECT id FROM users WHERE id = ?",
    [id]
);
```

The database driver safely substitutes values.

Incorrect example:

```sql
SELECT * FROM users WHERE id = 1 OR 1 = 1
```

Never concatenate user input into SQL text.

## Create Operation

The route is:

```text
POST /api/users
```

SQL:

```sql
INSERT INTO users (
    first_name,
    last_name,
    email,
    password_hash
)
VALUES (?, ?, ?, ?);
```

Application values:

```javascript
[
    validation.user.firstName,
    validation.user.lastName,
    validation.user.email,
    passwordHash
]
```

On success, `insertId` identifies the new row. Express returns HTTP `201`.

If MySQL returns `ER_DUP_ENTRY`, Express returns HTTP `409` because the email is already present.

## Read Operation

The route is:

```text
GET /api/users
```

SQL:

```sql
SELECT
    id,
    first_name AS firstName,
    last_name AS lastName,
    email
FROM users
ORDER BY id DESC;
```

The query:

- Excludes `password_hash`
- Returns only public fields
- Orders the newest numeric IDs first
- Uses SQL aliases for JavaScript-friendly property names

The API wraps rows:

```json
{
  "data": []
}
```

## Update Operation

The route is:

```text
PUT /api/users/:id
```

Base SQL:

```sql
UPDATE users
SET
    first_name = ?,
    last_name = ?,
    email = ?
WHERE id = ?;
```

Values:

```javascript
[firstName, lastName, email, id]
```

If a new password is supplied, the SQL becomes:

```sql
UPDATE users
SET
    first_name = ?,
    last_name = ?,
    email = ?,
    password_hash = ?
WHERE id = ?;
```

The password is hashed before SQL execution:

```javascript
await hashPassword(validation.user.password)
```

If `affectedRows` is zero, the route checks whether the ID exists:

```sql
SELECT id FROM users WHERE id = ?;
```

- Empty result: HTTP `404`
- Existing row: update was successful even when values were unchanged

A duplicate email also produces `ER_DUP_ENTRY` and HTTP `409`.

## Delete Operation

The route is:

```text
DELETE /api/users/:id
```

SQL:

```sql
DELETE FROM users
WHERE id = ?;
```

The app validates the ID before running SQL.

- `affectedRows === 0`: no matching record, HTTP `404`
- `affectedRows === 1`: record deleted, HTTP `200`

## ID Validation

The backend verifies the route ID with:

```javascript
/^[1-9]\d*$/
```

This rejects:

- `0`
- Negative IDs
- Decimals
- Text
- Leading plus signs

It also checks `Number.isSafeInteger(id)` to prevent out-of-range JavaScript numbers.

## Password Storage

Create:

```javascript
const passwordHash = await hashPassword(password);
```

Update with a supplied password:

```javascript
const hashedPassword = await hashPassword(password);
```

The app does not include `password_hash` in `SELECT` or JSON responses.

## Constraints and Integrity

### Primary Key

```sql
PRIMARY KEY
```

It provides a unique row identifier and fast lookup.

### Unique Email

```sql
email VARCHAR(254) NOT NULL UNIQUE
```

It prevents duplicate stored email values. The backend also checks email format and normalizes values before insertion.

### NOT NULL

The table rejects missing required values:

- `id`
- `first_name`
- `last_name`
- `email`
- `password_hash`
- `created_at`

### Default Timestamp

```sql
created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
```

MySQL fills the column if no value is supplied.

## Data Flow Examples

### Create

```text
Browser JSON
  -> Express validation
  -> lowercase email
  -> scrypt password
  -> parameterized INSERT
  -> MySQL user row
  -> 201 JSON response
```

### Read

```text
GET request
  -> parameterless SELECT
  -> MySQL rows
  -> JSON response
  -> JavaScript forEach()
  -> HTML table rows
```

### Update

```text
Browser JSON + ID
  -> ID validation
  -> body validation
  -> optional password hash
  -> parameterized UPDATE
  -> affected rows check
  -> JSON response
```

### Delete

```text
Browser confirmation
  -> DELETE request + ID
  -> ID validation
  -> parameterized DELETE
  -> affected rows check
  -> directory reload
```

## Useful Manual SQL Queries

View table structure:

```sql
DESCRIBE users;
```

View all records:

```sql
SELECT
    id,
    first_name,
    last_name,
    email,
    created_at
FROM users
ORDER BY id DESC;
```

Find a user by email:

```sql
SELECT id, first_name, last_name, email
FROM users
WHERE email = ?;
```

For MySQL CLI, replace `?` with a literal:

```sql
SELECT id, first_name, last_name, email
FROM users
WHERE email = 'alex@example.com';
```

Count users:

```sql
SELECT COUNT(*) AS user_count
FROM users;
```

Update a name:

```sql
UPDATE users
SET first_name = 'Alex'
WHERE id = 1;
```

Delete a user:

```sql
DELETE FROM users
WHERE id = 1;
```

## Database Maintenance

Check for duplicate emails:

```sql
SELECT email, COUNT(*) AS total
FROM users
GROUP BY email
HAVING COUNT(*) > 1;
```

Check indexes:

```sql
SHOW INDEXES FROM users;
```

View table definition:

```sql
SHOW CREATE TABLE users;
```

## Backup and Restore

Create a MySQL backup:

```powershell
mysqldump -u root -p crud_tasks > crud_tasks_backup.sql
```

Restore a backup:

```powershell
mysql -u root -p crud_tasks < crud_tasks_backup.sql
```

## Security Recommendations

- Use a dedicated database account rather than `root`
- Give the account only required CRUD and table privileges
- Keep `.env` outside source control
- Use TLS for remote MySQL connections
- Always use placeholders
- Do not log password hashes or passwords
- Use migrations for production schema changes
- Back up the database regularly

## Database vs. Application Responsibilities

| Responsibility | Database | Application |
|---|---|---|
| Store records | Yes | No |
| Enforce unique email | Yes | Also checks duplicate error |
| Generate ID | Yes | Reads `insertId` |
| Trim and normalize input | No | Yes |
| Password hashing | No | Yes |
| SQL injection protection | With safe SQL | Uses placeholders |
| API status codes | No | Yes |
| User confirmation | No | Yes, in browser |
