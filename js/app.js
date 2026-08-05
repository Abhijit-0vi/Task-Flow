// Vanilla JS ToDo App — modular, API-backed with localStorage fallback
// Encapsulated in module scope (type=module in HTML)

const THEME_KEY = 'todo.theme.v1';
const IS_HTTP_CONTEXT = window.location.protocol === 'http:' || window.location.protocol === 'https:';
const API_BASE = IS_HTTP_CONTEXT ? new URL('api/', window.location.href).href.replace(/\/$/, '') : '';
const USE_API = IS_HTTP_CONTEXT;

function goToLogin() {
  window.location.href = 'login.html';
}

// Every task/tasks/reorder request goes through this so an expired or
// missing session sends the user back to the login page instead of
// silently falling back to (per-browser, non-account) localStorage data.
async function apiFetch(url, options) {
  const res = await fetch(url, options);
  if (res.status === 401) {
    goToLogin();
    throw new Error('Not authenticated');
  }
  return res;
}

async function requireSession() {
  if (!USE_API) return null;
  try {
    const res = await apiFetch(`${API_BASE}/auth.php?action=me`);
    const data = await res.json();
    if (!data.authenticated) {
      goToLogin();
      return null;
    }
    return data.user;
  } catch (e) {
    goToLogin();
    return null;
  }
}

class Task {
  constructor({id,title,description,dueDate,priority,status,createdAt,order} = {}){
    this.id = id || Task.uid();
    this.title = title || '';
    this.description = description || '';
    this.dueDate = dueDate || null; // yyyy-mm-dd
    this.priority = priority || 'medium';
    this.status = status || 'pending';
    this.createdAt = createdAt || new Date().toISOString();
    this.order = typeof order === 'number' ? order : Date.now();
  }
  static uid(){
    return Date.now().toString(36) + Math.random().toString(36).slice(2,7);
  }
}

const Storage = {
  fetchFallback(){
    try { const raw = localStorage.getItem('todo.tasks.v1'); return raw ? JSON.parse(raw) : []; }
    catch (e) { return []; }
  },
  saveFallback(tasks){
    localStorage.setItem('todo.tasks.v1', JSON.stringify(tasks));
  },
  upsertFallback(task){
    const tasks = this.fetchFallback();
    const idx = tasks.findIndex(t => t.id === task.id);
    if (idx > -1) {
      tasks[idx] = task;
    } else {
      tasks.unshift(task);
    }
    this.saveFallback(tasks);
    return task;
  },
  async fetch(){
    if (!USE_API) return this.fetchFallback();
    try {
      const res = await apiFetch(`${API_BASE}/tasks.php`);
      if (!res.ok) throw new Error('Failed to load tasks');
      return await res.json();
    } catch (e) {
      console.warn('API unavailable, using localStorage fallback', e);
      return this.fetchFallback();
    }
  },
  async create(task){
    if (!USE_API) {
      return this.upsertFallback(task);
    }
    try {
      const res = await apiFetch(`${API_BASE}/tasks.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(task),
      });
      if (!res.ok) throw new Error('Failed to create task');
      return await res.json();
    } catch (e) {
      console.warn('API create failed, using localStorage fallback', e);
      return this.upsertFallback(task);
    }
  },
  async update(task){
    if (!USE_API) {
      return this.upsertFallback(task);
    }
    try {
      const res = await apiFetch(`${API_BASE}/task.php?id=${encodeURIComponent(task.id)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(task),
      });
      if (!res.ok) throw new Error('Failed to update task');
      return await res.json();
    } catch (e) {
      console.warn('API update failed, using localStorage fallback', e);
      return this.upsertFallback(task);
    }
  },
  async remove(id){
    const fallbackDelete = () => {
      const tasks = this.fetchFallback().filter(t => t.id !== id);
      this.saveFallback(tasks);
      return true;
    };
    if (!USE_API) {
      return fallbackDelete();
    }
    try {
      const res = await apiFetch(`${API_BASE}/task.php?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete task');
      return true;
    } catch (e) {
      console.warn('API delete failed, using localStorage fallback', e);
      return fallbackDelete();
    }
  },
  async clearCompleted(){
    const fallbackClear = () => {
      const tasks = this.fetchFallback().filter(t => t.status !== 'completed');
      this.saveFallback(tasks);
      return true;
    };
    if (!USE_API) {
      return fallbackClear();
    }
    try {
      const res = await apiFetch(`${API_BASE}/tasks.php?completed=1`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to clear completed tasks');
      return true;
    } catch (e) {
      console.warn('API clear-completed failed, using localStorage fallback', e);
      return fallbackClear();
    }
  },
  async reorder(orderIds){
    const fallbackReorder = () => {
      const tasks = this.fetchFallback();
      const ordered = orderIds.map(id => tasks.find(t => t.id === id)).filter(Boolean);
      this.saveFallback(ordered);
      return true;
    };
    if (!USE_API) {
      return fallbackReorder();
    }
    try {
      const res = await apiFetch(`${API_BASE}/reorder.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ order: orderIds }),
      });
      if (!res.ok) throw new Error('Failed to reorder tasks');
      return true;
    } catch (e) {
      console.warn('API reorder failed, using localStorage fallback', e);
      return fallbackReorder();
    }
  }
};

const App = (()=>{
  let tasks = [];
  let elements = {};
  let state = {filterStatus:'all', filterPriority:'all', search:'', sortBy:'createdAt'};

  function qs(sel){return document.querySelector(sel)}

  async function init(){
    const user = await requireSession();
    if (USE_API && !user) return; // requireSession already redirected to login

    elements = {
      userChip: qs('#userChip'),
      userName: qs('#userName'),
      logoutBtn: qs('#logoutBtn'),
      tasksContainer: qs('#tasksContainer'),
      emptyState: qs('#emptyState'),
      emptyAddTaskBtn: qs('#emptyAddTaskBtn'),
      addTaskBtn: qs('#addTaskBtn'),
      taskTotal: qs('#taskTotal'),
      progressFill: qs('#progressFill'),
      progressText: qs('#progressText'),
      taskModal: qs('#taskModal'),
      taskForm: qs('#taskForm'),
      modalTitle: qs('#modalTitle'),
      cancelBtn: qs('#cancelBtn'),
      taskId: qs('#taskId'),
      title: qs('#title'),
      description: qs('#description'),
      dueDate: qs('#dueDate'),
      priority: qs('#priority'),
      filterStatus: qs('#filterStatus'),
      filterPriority: qs('#filterPriority'),
      searchInput: qs('#searchInput'),
      sortBy: qs('#sortBy'),
      clearCompleted: qs('#clearCompleted'),
      taskCounters: qs('#taskCounters'),
      darkToggle: qs('#darkToggle'),
      toastContainer: qs('#toastContainer')
    };

    if (user) {
      elements.userName.textContent = user.name;
      elements.userChip.hidden = false;
    }

    // load
    showSkeletons();
    tasks = (await Storage.fetch()).map(t => new Task(t));

    // attach events
    elements.logoutBtn.addEventListener('click', handleLogout);
    elements.addTaskBtn.addEventListener('click', ()=>openModal());
    elements.emptyAddTaskBtn.addEventListener('click', ()=>openModal());
    elements.cancelBtn.addEventListener('click', closeModal);
    elements.taskForm.addEventListener('submit', handleSubmit);
    elements.filterStatus.addEventListener('change', e=>{state.filterStatus=e.target.value; render();});
    elements.filterPriority.addEventListener('change', e=>{state.filterPriority=e.target.value; render();});
    elements.sortBy.addEventListener('change', e=>{state.sortBy=e.target.value; render();});
    elements.clearCompleted.addEventListener('click', clearCompleted);
    elements.searchInput.addEventListener('input', debounce(e=>{state.search=e.target.value.trim().toLowerCase(); render();},200));
    elements.darkToggle.addEventListener('click', toggleTheme);

    // apply saved theme
    const savedTheme = localStorage.getItem(THEME_KEY);
    if (savedTheme === 'light') {
      document.documentElement.setAttribute('data-theme', 'light');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
    syncThemeIcon();

    render();
  }

  function openModal(task){
    elements.taskModal.setAttribute('aria-hidden','false');
    elements.modalTitle.textContent = task ? 'Edit Task' : 'Add Task';
    if(task){
      elements.taskId.value = task.id;
      elements.title.value = task.title;
      elements.description.value = task.description;
      elements.dueDate.value = task.dueDate || '';
      elements.priority.value = task.priority;
    } else {
      elements.taskForm.reset();
      elements.taskId.value = '';
      elements.priority.value = 'medium';
    }
    elements.title.focus();
  }

  function closeModal(){
    elements.taskModal.setAttribute('aria-hidden','true');
  }

  async function handleSubmit(e){
    e.preventDefault();
    try {
      const id = elements.taskId.value;
      const title = elements.title.value.trim();
      if(!title){
        toast('Title is required');
        return;
      }
      const data = {
        title,
        description: elements.description.value.trim(),
        dueDate: elements.dueDate.value || null,
        priority: elements.priority.value,
      };
      if(id){
        // update
        const idx = tasks.findIndex(t=>t.id===id);
        if(idx>-1){
          tasks[idx] = Object.assign(tasks[idx], data);
          await Storage.update(tasks[idx]);
          toast('Task updated');
        }
      } else {
        const task = new Task(data);
        const created = await Storage.create(task);
        tasks.unshift(new Task(created));
        toast('Task added');
      }
      closeModal();
      render();
    } catch (err) {
      console.error('Save failed', err);
      toast('Could not save task. Try again.');
    }
  }

  async function handleLogout(){
    try {
      await fetch(`${API_BASE}/auth.php?action=logout`, { method: 'POST' });
    } catch (e) {
      // ignore — redirect regardless
    }
    goToLogin();
  }

  async function clearCompleted(){
    if(!confirm('Clear all completed tasks?')) return;
    tasks = tasks.filter(t=>t.status!=='completed');
    await Storage.clearCompleted();
    render();
    toast('Completed tasks cleared');
  }

  function render(){
    // compute filtered list
    let list = tasks.slice();
    if(state.filterStatus !== 'all'){
      list = list.filter(t=> (state.filterStatus==='completed') ? t.status==='completed' : t.status!=='completed');
    }
    if(state.filterPriority !== 'all'){
      list = list.filter(t=>t.priority===state.filterPriority);
    }
    if(state.search){
      list = list.filter(t=>t.title.toLowerCase().includes(state.search));
    }
    // sort
    if(state.sortBy === 'dueDate'){
      list.sort((a,b)=>{
        if(!a.dueDate) return 1; if(!b.dueDate) return -1;
        return new Date(a.dueDate) - new Date(b.dueDate);
      });
    } else if(state.sortBy === 'priority'){
      const map = {high:0, medium:1, low:2};
      list.sort((a,b)=>map[a.priority]-map[b.priority]);
    } else { // createdAt
      list.sort((a,b)=> new Date(b.createdAt) - new Date(a.createdAt));
    }

    // render
    elements.tasksContainer.innerHTML = '';
    if(list.length===0){
      elements.emptyState.hidden = false;
    } else {
      elements.emptyState.hidden = true;
      list.forEach((t, idx)=>{
        const card = buildTaskCard(t);
        card.setAttribute('draggable','true');
        card.dataset.id = t.id;
        card.addEventListener('dragstart', onDragStart);
        card.addEventListener('dragover', onDragOver);
        card.addEventListener('drop', onDrop);
        elements.tasksContainer.appendChild(card);
      });
    }

    // counters
    const total = tasks.length;
    const completed = tasks.filter(t=>t.status==='completed').length;
    const pending = total - completed;
    const completionRate = total ? Math.round((completed / total) * 100) : 0;

    if (elements.taskTotal) {
      elements.taskTotal.textContent = String(total);
    }
    if (elements.progressFill) {
      elements.progressFill.style.width = `${completionRate}%`;
    }
    if (elements.progressText) {
      elements.progressText.innerHTML = `You've completed <strong>${completionRate}%</strong> of your tasks.`;
    }
    elements.taskCounters.textContent = `${total} total • ${pending} pending • ${completed} completed`;
  }

  function buildTaskCard(t){
    const card = document.createElement('article');
    card.className = 'task-card';

    // actions
    const actions = document.createElement('div'); actions.className='task-actions';
    const editBtn = document.createElement('button'); editBtn.title='Edit'; editBtn.textContent='✏️';
    const delBtn = document.createElement('button'); delBtn.title='Delete'; delBtn.textContent='🗑️';
    actions.append(editBtn, delBtn);
    card.appendChild(actions);

    // header
    const header = document.createElement('div'); header.className='task-header';
    const checkbox = document.createElement('input'); checkbox.type='checkbox'; checkbox.checked = t.status==='completed';
    checkbox.addEventListener('change', ()=> toggleComplete(t.id, checkbox.checked));
    const title = document.createElement('h3'); title.className='task-title'; title.textContent = t.title;
    header.append(checkbox, title);
    card.appendChild(header);

    if(t.description){
      const desc = document.createElement('p'); desc.className='task-desc'; desc.textContent = t.description; card.appendChild(desc);
    }

    const meta = document.createElement('div'); meta.className='task-meta';
    const due = document.createElement('span'); due.textContent = t.dueDate ? `Due ${t.dueDate}` : '';
    const created = document.createElement('span'); created.textContent = `Created ${new Date(t.createdAt).toLocaleDateString()}`;
    const chip = document.createElement('span'); chip.className = `chip priority-${t.priority}`; chip.textContent = t.priority.toUpperCase();
    meta.append(chip, due, created);
    card.appendChild(meta);

    // events
    editBtn.addEventListener('click', ()=>{
      openModal(t);
    });
    delBtn.addEventListener('click', ()=>{
      if(!confirm('Delete this task?')) return; deleteTask(t.id);
    });

    return card;
  }

  function toggleComplete(id, checked){
    const idx = tasks.findIndex(t=>t.id===id); if(idx===-1) return;
    tasks[idx].status = checked ? 'completed' : 'pending';
    Storage.update(tasks[idx]).then(()=>render()).catch(()=>render());
    toast(checked ? 'Task completed' : 'Task marked pending');
  }

  function deleteTask(id){
    tasks = tasks.filter(t=>t.id!==id);
    Storage.remove(id).then(()=>render()).catch(()=>render());
    toast('Task deleted');
  }

  // Drag & drop handlers — reorder tasks array
  let dragSrcId = null;
  function onDragStart(e){ dragSrcId = e.currentTarget.dataset.id; e.dataTransfer.effectAllowed='move'; }
  function onDragOver(e){ e.preventDefault(); e.dataTransfer.dropEffect='move'; }
  function onDrop(e){
    e.preventDefault(); const destId = e.currentTarget.dataset.id; if(!dragSrcId || dragSrcId===destId) return;
    const from = tasks.findIndex(t=>t.id===dragSrcId);
    const to = tasks.findIndex(t=>t.id===destId);
    if(from<0||to<0) return;
    const [moved] = tasks.splice(from,1);
    tasks.splice(to,0,moved);
    Storage.reorder(tasks.map(t => t.id)).then(()=>render()).catch(()=>render());
    toast('Order updated');
  }

  // theme
  function showSkeletons(){
    elements.emptyState.hidden = true;
    elements.tasksContainer.innerHTML = Array.from({length: 3}).map(()=>`
      <div class="task-card skeleton-card" aria-hidden="true">
        <div class="skeleton-line skeleton-title"></div>
        <div class="skeleton-line skeleton-desc"></div>
        <div class="skeleton-line skeleton-desc" style="width:70%"></div>
        <div class="skeleton-chip"></div>
      </div>
    `).join('');
  }

  function syncThemeIcon(){
    const isLight = document.documentElement.getAttribute('data-theme') === 'light';
    const sun = elements.darkToggle.querySelector('.icon-sun');
    const moon = elements.darkToggle.querySelector('.icon-moon');
    sun.hidden = isLight;
    moon.hidden = !isLight;
  }

  function toggleTheme(){
    const isLight = document.documentElement.getAttribute('data-theme') === 'light';
    if (isLight) {
      document.documentElement.removeAttribute('data-theme');
      localStorage.setItem(THEME_KEY, 'dark');
    } else {
      document.documentElement.setAttribute('data-theme', 'light');
      localStorage.setItem(THEME_KEY, 'light');
    }
    syncThemeIcon();
  }

  // utilities
  function toast(message, ms=2400){
    const t = document.createElement('div'); t.className='toast'; t.textContent=message; elements.toastContainer.appendChild(t);
    setTimeout(()=>{t.style.opacity=0; t.addEventListener('transitionend', ()=>t.remove());}, ms);
  }

  function debounce(fn, wait=200){let t; return function(...args){clearTimeout(t); t=setTimeout(()=>fn.apply(this,args), wait);};}

  return {init};
})();

document.addEventListener('DOMContentLoaded', ()=>{
  App.init();
  const footerYear = document.getElementById('footerYear');
  if (footerYear) footerYear.textContent = new Date().getFullYear();
});
