// ==== ВСТАВЬ СЮДА URL ИЗ APPS SCRIPT (шаг 5 части 2) ====
const SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbxhSWgUPN1yGU5YvTwwueEdCGj8L4JH3RVJbBuEdjuQbvBqJRG6BJzrQQ52ZsBUeHUx/exec';

// ===== API =====
async function api(action, payload = {}) {
  const key = localStorage.getItem('siteKey');
  const body = JSON.stringify({ action, key, ...payload });

  const res = await fetch(SCRIPT_URL, {
    method: 'POST',
    body
    // Content-Type не задаём → браузер шлёт text/plain → нет CORS preflight
  });

  const data = await res.json();
  if (data.error) throw new Error(data.error);
  return data;
}

// ===== Хелперы =====
const $ = id => document.getElementById(id);
const showError = msg => { $('status-msg').textContent = msg || ''; };

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

// ===== Авторизация =====
async function tryLogin(key) {
  localStorage.setItem('siteKey', key);
  try {
    await api('ping');
    $('login-error').textContent = '';
    showMain();
  } catch (e) {
    localStorage.removeItem('siteKey');
    $('login-error').textContent = 'Неверный ключ';
  }
}

function showMain() {
  $('login-screen').classList.add('hidden');
  $('main-screen').classList.remove('hidden');
  loadTasks();
}

function showLogin() {
  $('main-screen').classList.add('hidden');
  $('login-screen').classList.remove('hidden');
}

// ===== Задачи =====
async function loadTasks() {
  try {
    const data = await api('getTasks');
    renderTasks(data.tasks || []);
  } catch (e) {
    showError('Ошибка загрузки: ' + e.message);
  }
}

function taskHTML(t) {
  const typeLabel = { day: 'День', week: 'Неделя', month: 'Месяц', year: 'Год' }[t.type] || t.type;
  const cls = t.status === 'done' ? 'done' : '';
  const btn = t.status === 'active'
    ? `<button class="complete-btn small" data-id="${t.id}">✓</button>`
    : '';
  return `
    <li class="task ${cls}">
      <div class="task-info">
        <span class="task-title">${escapeHtml(t.title)}</span>
        <span class="task-meta">${typeLabel} · до ${t.deadline} · ${t.points} очк.</span>
      </div>
      ${btn}
    </li>`;
}

function renderTasks(tasks) {
  const active = tasks.filter(t => t.status === 'active');
  const done = tasks.filter(t => t.status === 'done');

  $('active-tasks').innerHTML =
    active.map(taskHTML).join('') || '<li class="empty">Нет активных задач</li>';
  $('done-tasks').innerHTML =
    done.map(taskHTML).join('') || '<li class="empty">Пока ничего не выполнено</li>';

  document.querySelectorAll('.complete-btn').forEach(btn => {
    btn.onclick = () => completeTask(btn.dataset.id);
  });
}

async function addTask() {
  const title = $('task-title').value.trim();
  const type = $('task-type').value;
  const deadline = $('task-deadline').value;

  if (!title || !deadline) {
    showError('Заполни название и дедлайн');
    return;
  }

  try {
    await api('addTask', { title, type, deadline });
    $('task-title').value = '';
    $('task-deadline').value = '';
    showError('');
    loadTasks();
  } catch (e) {
    showError('Ошибка: ' + e.message);
  }
}

async function completeTask(id) {
  try {
    await api('completeTask', { id });
    loadTasks();
  } catch (e) {
    showError('Ошибка: ' + e.message);
  }
}

// ===== Инициализация =====
document.addEventListener('DOMContentLoaded', () => {
  $('login-btn').onclick = () => {
    const key = $('key-input').value.trim();
    if (key) tryLogin(key);
  };
  $('key-input').onkeydown = e => {
    if (e.key === 'Enter') $('login-btn').click();
  };
  $('logout-btn').onclick = () => {
    localStorage.removeItem('siteKey');
    showLogin();
  };
  $('add-btn').onclick = addTask;

  if (localStorage.getItem('siteKey')) showMain();
});