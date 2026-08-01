# TaskFlow — XAMPP-connected ToDo App

Frontend CRUD app connected to a PHP + MySQL backend for DBMS demos.

## XAMPP setup

1. Copy the project folder into your XAMPP `htdocs` directory.
2. Start **Apache** and **MySQL** in XAMPP.
3. Open phpMyAdmin and import `database.sql`.
4. Make sure the database name is `taskboard_db`.
5. Open the app through Apache, for example:

```text
http://localhost/DBMS%20project/index.html
```

## Backend files

- `api/config.php` — database connection settings
- `api/db.php` — shared DB helper
- `api/tasks.php` — list/create/clear completed
- `api/task.php` — read/update/delete one task
- `api/reorder.php` — save drag-and-drop order
- `database.sql` — MySQL schema

## What the app uses now

- Create task
- Read/display tasks
- Update task
- Delete task
- Mark complete
- Clear completed
- Drag and drop reorder
- Search, filter, sort, dark mode, toasts

## DBMS project note

This gives you a real CRUD flow backed by MySQL, which is better for a DBMS presentation than localStorage-only storage.
