# TaskFlow — PHP + MySQL ToDo App with Authentication

A multi-user task board. Each visitor creates an account and only sees their own tasks. Frontend is plain HTML/CSS/JS; backend is custom PHP with MySQL, built for a DBMS course project.

## XAMPP setup

1. Copy the project folder into your XAMPP `htdocs` directory.
2. Start **Apache** and **MySQL** in XAMPP.
3. Open phpMyAdmin and import `database.sql` — this creates both the `users` and `tasks` tables.
4. Make sure the database name is `taskboard_db` (or update `api/config.php` to match).
5. Open the app through Apache, starting at the login page:

```text
http://localhost/task-flow/Task-Flow-main/login.html
```

You can't reach the task board without creating an account first.

## Backend files

- `api/config.php` — database connection settings
- `api/db.php` — shared DB helper + session/auth helpers (`require_login()`, `current_user_id()`)
- `api/auth.php` — register, login, logout, and session check (`?action=register|login|logout|me`)
- `api/tasks.php` — list/create/clear completed (scoped to the logged-in user)
- `api/task.php` — read/update/delete one task (scoped to the logged-in user)
- `api/reorder.php` — save drag-and-drop order (scoped to the logged-in user)
- `database.sql` — MySQL schema (`users` table, `tasks` table with `user_id` foreign key)

## Frontend files

- `login.html` / `js/auth.js` / `css/auth.css` — sign in / create account page
- `index.php` / `js/app.js` / `css/style.css` — the task board itself; the PHP guard at the top redirects to `login.html` server-side if there's no valid session, before any HTML is sent

## Features

- Account registration and login (passwords hashed with `password_hash()`)
- Each user only sees and manages their own tasks
- Create, read, update, delete tasks
- Mark complete / clear completed
- Drag and drop reorder
- Search, filter, sort, dark mode, toasts

## Authentication notes

- Sessions are PHP's built-in session mechanism (cookie-based)
- Passwords are never stored in plain text — `password_hash()` / `password_verify()` (bcrypt)
- Every task-related API endpoint checks `require_login()` before touching the database, and every query is scoped by `user_id`, so one account can never see or modify another account's tasks

## DBMS project note

This demonstrates a real relational schema (`users` 1-to-many `tasks` via foreign key), full CRUD backed by MySQL, and session-based authentication — closer to a real production app than a localStorage-only demo.
