const API_BASE = new URL('api/', window.location.href).href.replace(/\/$/, '');

function qs(sel) { return document.querySelector(sel); }

function showError(message) {
  const el = qs('#authError');
  el.textContent = message;
  el.hidden = false;
}

function clearError() {
  const el = qs('#authError');
  el.hidden = true;
  el.textContent = '';
}

function switchTab(tab) {
  clearError();
  const isLogin = tab === 'login';
  qs('#loginForm').hidden = !isLogin;
  qs('#registerForm').hidden = isLogin;
  document.querySelectorAll('.auth-tab').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tab === tab);
  });
}

async function checkExistingSession() {
  try {
    const res = await fetch(`${API_BASE}/auth.php?action=me`);
    const data = await res.json();
    if (data.authenticated) {
      window.location.href = 'index.html';
    }
  } catch (e) {
    // If the check fails, just let the user log in normally.
  }
}

async function handleLogin(e) {
  e.preventDefault();
  clearError();
  const email = qs('#loginEmail').value.trim();
  const password = qs('#loginPassword').value;

  try {
    const res = await fetch(`${API_BASE}/auth.php?action=login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (!res.ok) {
      showError(data.error || 'Login failed');
      return;
    }
    window.location.href = 'index.html';
  } catch (e) {
    showError('Could not reach the server. Please try again.');
  }
}

async function handleRegister(e) {
  e.preventDefault();
  clearError();
  const name = qs('#registerName').value.trim();
  const email = qs('#registerEmail').value.trim();
  const password = qs('#registerPassword').value;

  try {
    const res = await fetch(`${API_BASE}/auth.php?action=register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password }),
    });
    const data = await res.json();
    if (!res.ok) {
      showError(data.error || 'Registration failed');
      return;
    }
    window.location.href = 'index.html';
  } catch (e) {
    showError('Could not reach the server. Please try again.');
  }
}

function setupPasswordToggles() {
  document.querySelectorAll('.toggle-visibility').forEach(btn => {
    btn.addEventListener('click', () => {
      const input = document.getElementById(btn.dataset.target);
      const isHidden = input.type === 'password';
      input.type = isHidden ? 'text' : 'password';
      btn.setAttribute('aria-label', isHidden ? 'Hide password' : 'Show password');
      btn.classList.toggle('active', isHidden);
    });
  });
}

document.addEventListener('DOMContentLoaded', () => {
  checkExistingSession();
  setupPasswordToggles();

  const footerYear = document.getElementById('footerYear');
  if (footerYear) footerYear.textContent = new Date().getFullYear();

  document.querySelectorAll('.auth-tab').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  qs('#loginForm').addEventListener('submit', handleLogin);
  qs('#registerForm').addEventListener('submit', handleRegister);
});
