<?php
declare(strict_types=1);
require_once __DIR__ . '/api/db.php';

// Server-side check: if there's no valid session, redirect before any
// HTML is sent, so the task board never flashes on screen for a
// logged-out visitor.
if (current_user_id() === null) {
    header('Location: login.html');
    exit;
}
?>
<!doctype html>
<html lang="en">
<head>
	<meta charset="utf-8" />
	<meta name="viewport" content="width=device-width,initial-scale=1" />
	<title>TaskFlow Pro — DBMS Project</title>
	<link rel="preconnect" href="https://fonts.googleapis.com">
	<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
	<link href="https://fonts.googleapis.com/css2?family=Outfit:wght@500;600;700;800&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
	<link rel="stylesheet" href="css/style.css?v=5">
	<link rel="stylesheet" href="css/auth.css?v=2">
</head>
<body>
	<main class="app-shell">
		<header class="app-header">
			<div class="brand">
				<h1>TaskFlow<span class="brand-dot">.</span></h1>
				<p class="subtitle">Manage your productivity with style.</p>
			</div>
			<div class="controls">
				<span id="userChip" class="user-chip" hidden>Hi, <strong id="userName"></strong></span>
				<button id="darkToggle" class="icon-btn" aria-label="Toggle dark mode">
					<svg class="theme-icon icon-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="4.2"/><path d="M12 3v2.2M12 18.8V21M4.9 4.9l1.55 1.55M17.55 17.55 19.1 19.1M3 12h2.2M18.8 12H21M4.9 19.1l1.55-1.55M17.55 6.45 19.1 4.9"/></svg>
					<svg class="theme-icon icon-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" hidden><path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a6.8 6.8 0 0 0 10.5 10.5Z"/></svg>
				</button>
				<button id="addTaskBtn" class="primary">＋ New Task</button>
				<button id="logoutBtn" class="ghost-btn">Log Out</button>
			</div>
		</header>

		<section class="dashboard-grid">
			<div class="metric-card">
				<p class="card-label">Task Overview</p>
				<div class="metric-row">
					<span id="taskTotal" class="metric-value">0</span>
					<span class="metric-caption">Total Tasks</span>
				</div>
			</div>
			<div class="progress-card">
				<p class="card-label">Completion Rate</p>
				<div class="progress-track"><div id="progressFill" class="progress-fill"></div></div>
				<p id="progressText" class="progress-text">You've completed <strong>0%</strong> of your tasks.</p>
			</div>
		</section>

		<section class="toolbar card">
			<div class="search-wrap">
				<span class="search-icon">⌕</span>
				<input id="searchInput" placeholder="Search tasks..." />
			</div>
			<div class="filters-row">
				<select id="filterStatus">
					<option value="all">All Status</option>
					<option value="pending">Pending</option>
					<option value="completed">Completed</option>
				</select>
				<select id="filterPriority">
					<option value="all">All Priority</option>
					<option value="low">Low</option>
					<option value="medium">Medium</option>
					<option value="high">High</option>
				</select>
				<select id="sortBy">
					<option value="createdAt">Creation Date</option>
					<option value="dueDate">Due Date</option>
					<option value="priority">Priority</option>
				</select>
				<button id="clearCompleted" class="ghost-btn">Clear Completed</button>
			</div>
		</section>

		<section class="tasks-section">
			<div class="section-heading">
				<h2>Your Tasks</h2>
				<span id="taskCounters" class="task-counters">0 total</span>
			</div>
			<div id="tasksContainer" class="tasks-grid"></div>
			<div id="emptyState" class="empty" hidden>
				<div class="empty-art">
					<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" width="28" height="28"><path d="M9 11.5 11 13.5 15.5 9"/><rect x="3.5" y="4.5" width="17" height="16" rx="4"/></svg>
				</div>
				<p>No tasks yet — add your first one to get started.</p>
				<button type="button" class="ghost-btn empty-cta" id="emptyAddTaskBtn">+ Add a task</button>
			</div>
		</section>
	</main>

	<footer class="site-footer">
		<span>© <span id="footerYear"></span> TaskFlow — DBMS Project</span>
		<div class="footer-links">
			<a href="https://github.com/devbybappi/Task-Flow" target="_blank" rel="noopener">GitHub</a>
			<a href="https://github.com/devbybappi" target="_blank" rel="noopener">Dev. Bappi</a>
		</div>
	</footer>

	<div id="taskModal" class="modal" aria-hidden="true">
		<div class="modal-content" role="dialog" aria-modal="true">
			<h2 id="modalTitle">Add Task</h2>
			<form id="taskForm">
				<input type="hidden" id="taskId">
				<label>Title <span class="required">*</span>
					<input id="title" required maxlength="120" placeholder="Write task title..." />
				</label>
				<label>Description
					<textarea id="description" rows="3" placeholder="Optional task details..."></textarea>
				</label>
				<label>Due date
					<input id="dueDate" type="date" />
				</label>
				<label>Priority
					<select id="priority">
						<option value="low">Low</option>
						<option value="medium" selected>Medium</option>
						<option value="high">High</option>
					</select>
				</label>
				<div class="modal-actions">
					<button type="button" id="cancelBtn" class="ghost-btn">Cancel</button>
					<button type="submit" class="primary">Save Task</button>
				</div>
			</form>
		</div>
	</div>

	<div id="toastContainer" class="toasts" aria-live="polite"></div>

	<script src="js/app.js?v=3" type="module"></script>
</body>
</html>

