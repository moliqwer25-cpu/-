const API_URL = '/api';
let allBooks = [];

// ==================== НЕГІЗГІ ВКЛАДКАЛАР (TABS) ====================
document.querySelectorAll('.tab-btn').forEach((tabBtn) => {
  tabBtn.onclick = () => {
    document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
    document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
    tabBtn.classList.add('active');
    const target = document.getElementById(tabBtn.dataset.tab);
    if (target) target.classList.add('active');
  };
});

async function apiFetch(url, method = 'GET', body = undefined, extraHeaders = {}) {
  const options = { method, headers: { ...extraHeaders } };
  if (body !== undefined) {
    options.headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(body);
  }
  const response = await fetch(url, options);
  const data = await response.json().catch(() => ({}));
  return { status: response.status, ok: response.ok, data };
}

function show(id, payload) {
  const el = document.getElementById(id);
  if (el) el.textContent = typeof payload === 'string' ? payload : JSON.stringify(payload, null, 2);
}

const val = (id) => document.getElementById(id).value.trim();

function showToast(message, type = 'success') {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.className = `toast ${type}`;
  setTimeout(() => {
    toast.className = 'toast hidden';
  }, 3500);
}

// ==================== ЛАБ 7–8: СТУДЕНТТЕР CRUD & ВАЛИДАЦИЯ ====================
function getStudentPayload(prefix, isUpdate = false) {
  const suffix = isUpdate ? 'Update' : '';
  return {
    fullName: val(`${prefix}${suffix}FullName`),
    email: val(`${prefix}${suffix}Email`),
    age: val(`${prefix}${suffix}Age`),
    groupName: val(`${prefix}${suffix}GroupName`),
    gpa: val(`${prefix}${suffix}Gpa`)
  };
}

function renderStudentsTable(db, list) {
  const container = document.getElementById(`${db}Table`);
  if (!Array.isArray(list) || list.length === 0) {
    container.innerHTML = '<p class="empty-msg">Базада әзірге студенттер жоқ.</p>';
    return;
  }

  let html = `<table class="mini-table">
    <thead>
      <tr><th>Аты-жөні</th><th>Email</th><th>Жасы</th><th>Тобы</th><th>GPA</th><th>Әрекет</th></tr>
    </thead><tbody>`;

  list.forEach((st) => {
    const id = st._id || st.id;
    html += `<tr>
      <td title="ID: ${id}"><strong>${st.fullName}</strong></td>
      <td>${st.email}</td>
      <td>${st.age}</td>
      <td><span class="badge">${st.groupName}</span></td>
      <td><strong>${st.gpa}</strong></td>
      <td><button type="button" class="select-btn" data-select-db="${db}" data-id="${id}">Таңдау</button></td>
    </tr>`;
  });
  html += '</tbody></table>';
  container.innerHTML = html;

  container.querySelectorAll('.select-btn').forEach((btn) => {
    btn.onclick = () => {
      const targetId = btn.dataset.id;
      const found = list.find((item) => String(item._id || item.id) === String(targetId));
      if (!found) return;
      document.getElementById(`${db}Id`).value = targetId;
      document.getElementById(`${db}UpdateFullName`).value = found.fullName;
      document.getElementById(`${db}UpdateEmail`).value = found.email;
      document.getElementById(`${db}UpdateAge`).value = found.age;
      document.getElementById(`${db}UpdateGroupName`).value = found.groupName;
      document.getElementById(`${db}UpdateGpa`).value = found.gpa;
      const drawer = document.getElementById(`${db}Drawer`);
      if (drawer) drawer.open = true;
      show(`${db}Output`, { message: 'Өңдеу үшін студент таңдалды', selected: found });
    };
  });
}

async function loadStudents(db) {
  const res = await apiFetch(`/api/${db}/students`);
  if (res.ok) renderStudentsTable(db, res.data);
  return res;
}

document.querySelectorAll('[data-action]').forEach((btn) => {
  btn.onclick = async () => {
    const db = btn.dataset.db;
    const action = btn.dataset.action;
    const base = `/api/${db}/students`;
    const out = `${db}Output`;

    let res;
    if (action === 'list') {
      res = await loadStudents(db);
    } else if (action === 'create') {
      res = await apiFetch(base, 'POST', getStudentPayload(db, false));
      if (res.ok) await loadStudents(db);
    } else {
      const id = val(`${db}Id`);
      if (!id) {
        return show(out, { status: 400, error: 'Алдымен кестеден «Таңдау» батырмасын басып студентті таңдаңыз!' });
      }
      if (action === 'update') {
        res = await apiFetch(`${base}/${encodeURIComponent(id)}`, 'PUT', getStudentPayload(db, true));
        if (res.ok) await loadStudents(db);
      } else if (action === 'delete') {
        res = await apiFetch(`${base}/${encodeURIComponent(id)}`, 'DELETE');
        if (res.ok) {
          document.getElementById(`${db}Id`).value = '';
          await loadStudents(db);
        }
      }
    }
    show(out, { httpStatus: res.status, ...res.data });
  };
});

document.getElementById('healthBtn').onclick = async () => {
  const res = await apiFetch('/api/health');
  show('healthOutput', `${res.data.message || 'Сервер қосулы'} · База: ${res.data.database || 'university_kitap_db'} · Порт: ${res.data.port || 3000}`);
};

document.getElementById('reloadAllBtn').onclick = async () => {
  for (const db of ['mongo', 'mongoose', 'mysql', 'sequelize']) {
    const res = await loadStudents(db);
    show(`${db}Output`, { httpStatus: res.status, count: Array.isArray(res.data) ? res.data.length : 0 });
  }
  await loadBooks();
  showToast('Барлық деректер жаңартылды!', 'success');
};

document.getElementById('relationsCreateBtn').onclick = async () => {
  const res = await apiFetch('/api/sequelize/relations/demo', 'POST', {});
  show('relationsOutput', { httpStatus: res.status, ...res.data });
};

document.getElementById('relationsListBtn').onclick = async () => {
  const res = await apiFetch('/api/sequelize/relations');
  show('relationsOutput', { httpStatus: res.status, ...res.data });
};

// №8 Тапсырма 1: Валидация пресеттері
document.getElementById('presetValid').onclick = () => {
  document.getElementById('valFullName').value = 'Нұрсұлтан Қайратұлы';
  document.getElementById('valEmail').value = `nursultan.${Date.now().toString().slice(-4)}@satbayev.edu.kz`;
  document.getElementById('valAge').value = 20;
  document.getElementById('valGroupName').value = 'CS-2205';
  document.getElementById('valGpa').value = 3.75;
};

document.getElementById('preset400').onclick = () => {
  document.getElementById('valFullName').value = '';
  document.getElementById('valEmail').value = '';
  document.getElementById('valAge').value = '';
  document.getElementById('valGroupName').value = '';
  document.getElementById('valGpa').value = '';
};

document.getElementById('preset422').onclick = () => {
  document.getElementById('valFullName').value = 'Аб';
  document.getElementById('valEmail').value = 'kate-email';
  document.getElementById('valAge').value = 145;
  document.getElementById('valGroupName').value = '12345';
  document.getElementById('valGpa').value = 5.5;
};

document.getElementById('preset409').onclick = () => {
  document.getElementById('valFullName').value = 'Мөлдір Досғабыл';
  document.getElementById('valEmail').value = 'moldir.dosgabyl@satbayev.edu.kz';
  document.getElementById('valAge').value = 20;
  document.getElementById('valGroupName').value = 'CS-2201';
  document.getElementById('valGpa').value = 3.85;
};

document.getElementById('validationTestBtn').onclick = async () => {
  const payload = {
    fullName: val('valFullName'),
    email: val('valEmail'),
    age: val('valAge'),
    groupName: val('valGroupName'),
    gpa: val('valGpa')
  };
  const res = await apiFetch('/api/mysql/students', 'POST', payload);
  if (res.ok) await loadStudents('mysql');
  show('validationOutput', { httpStatus: res.status, ...res.data });
};

// №8 Тапсырма 2: Нақты HTTP бизнес-қателер
document.querySelectorAll('[data-real-error]').forEach((btn) => {
  btn.onclick = async () => {
    const code = btn.dataset.realError;
    let res;
    if (code === '400') {
      res = await apiFetch('/api/mysql/students', 'POST', {});
    } else if (code === '401') {
      res = await apiFetch('/api/protected/admin-report', 'GET');
    } else if (code === '403') {
      res = await apiFetch('/api/protected/admin-report', 'GET', undefined, {
        'x-api-key': 'satbayev-secret-2026',
        'x-user-role': 'student'
      });
    } else if (code === '404') {
      res = await apiFetch('/api/mysql/students/65f000000000000000000999', 'DELETE');
    } else if (code === '409') {
      res = await apiFetch('/api/mysql/students', 'POST', {
        fullName: 'Мөлдір Досғабыл',
        email: 'moldir.dosgabyl@satbayev.edu.kz',
        age: 20,
        groupName: 'CS-2201',
        gpa: 3.85
      });
    } else if (code === '422') {
      res = await apiFetch('/api/mysql/students', 'POST', {
        fullName: 'А',
        email: 'wrong-email',
        age: 12,
        groupName: 'INVALID',
        gpa: 4.9
      });
    } else if (code === '429') {
      await apiFetch('/api/test-rate-limit');
      await apiFetch('/api/test-rate-limit');
      res = await apiFetch('/api/test-rate-limit');
    } else if (code === '500') {
      res = await apiFetch('/api/test-500');
    } else if (code === '503') {
      res = await apiFetch('/api/test-503?simulate=true');
    }
    show('errorDemoOutput', { httpStatus: res.status, ...res.data });
  };
});

// ==================== ЛАБ 9–10: КІТАП ӘЛЕМІ (JWT & RBAC) ====================
function getToken() { return localStorage.getItem('kitap_token'); }
function getUser() { return JSON.parse(localStorage.getItem('kitap_user') || 'null'); }

function updateUI() {
  const user = getUser();
  const token = getToken();
  const navAuthArea = document.getElementById('navAuthArea');
  const navSellerBtn = document.getElementById('navSellerBtn');
  const roleHint = document.getElementById('rolePermissionHint');

  if (token && user) {
    const roleLabel = user.role === 'admin' ? 'Сатушы (Admin)' : 'Клиент (Customer)';
    navAuthArea.innerHTML = `
      <div class="user-pill">
        <span>${user.name}</span>
        <span class="role-tag ${user.role}">${roleLabel}</span>
      </div>
      <button class="btn-logout" onclick="logout()">Шығу</button>
    `;
    if (user.role === 'admin') {
      navSellerBtn.classList.remove('hidden');
      roleHint.textContent = 'Сіз Сатушы (admin) ретінде кірдіңіз: кітап қосу, өңдеу және жою қолжетімді.';
    } else {
      navSellerBtn.classList.add('hidden');
      roleHint.textContent = 'Сіз Клиент (customer) ретінде кірдіңіз: тек кітаптарды қарау және сатып алу рұқсат етілген.';
    }
  } else {
    navAuthArea.innerHTML = `
      <button class="btn-outline" onclick="openAuthModal('login')">Кіру</button>
      <button class="btn-primary" onclick="openAuthModal('register')">Тіркелу</button>
    `;
    navSellerBtn.classList.add('hidden');
    roleHint.textContent = 'Қонақ режимі: толық мүмкіндіктер үшін жүйеге кіріңіз.';
  }
}

function switchStoreView(viewName) {
  document.querySelectorAll('.store-view').forEach((el) => el.classList.add('hidden'));
  document.querySelectorAll('.sub-btn').forEach((btn) => btn.classList.remove('active'));

  if (viewName === 'store') {
    document.getElementById('viewStore').classList.remove('hidden');
    document.getElementById('navStoreBtn').classList.add('active');
    loadBooks();
  } else if (viewName === 'seller') {
    document.getElementById('viewSeller').classList.remove('hidden');
    document.getElementById('navSellerBtn').classList.add('active');
  } else if (viewName === 'profile') {
    document.getElementById('viewProfile').classList.remove('hidden');
    document.getElementById('navProfileBtn').classList.add('active');
  } else if (viewName === 'tests') {
    document.getElementById('viewTests').classList.remove('hidden');
    document.getElementById('navTestsBtn').classList.add('active');
  }
}

function openAuthModal(tab = 'login') {
  document.getElementById('authModal').classList.remove('hidden');
  switchAuthTab(tab);
}
function closeAuthModal() { document.getElementById('authModal').classList.add('hidden'); }

function switchAuthTab(tab) {
  const loginForm = document.getElementById('loginForm');
  const registerForm = document.getElementById('registerForm');
  const tabLogin = document.getElementById('tabLogin');
  const tabRegister = document.getElementById('tabRegister');

  if (tab === 'login') {
    loginForm.classList.remove('hidden');
    registerForm.classList.add('hidden');
    tabLogin.classList.add('active');
    tabRegister.classList.remove('active');
  } else {
    loginForm.classList.add('hidden');
    registerForm.classList.remove('hidden');
    tabLogin.classList.remove('active');
    tabRegister.classList.add('active');
  }
}

function fillDemoSeller() {
  document.getElementById('loginEmail').value = 'seller@kitap.kz';
  document.getElementById('loginPassword').value = 'Seller12345!';
}

async function handleRegister(e) {
  e.preventDefault();
  const name = document.getElementById('regName').value;
  const email = document.getElementById('regEmail').value;
  const password = document.getElementById('regPassword').value;
  const role = document.getElementById('regRole').value;

  const res = await fetch(`${API_URL}/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, email, password, role })
  });
  const data = await res.json();

  if (res.ok) {
    showToast(`Тіркелу сәтті! Тағайындалған рөл: ${data.user.role}`, 'success');
    document.getElementById('loginEmail').value = email;
    switchAuthTab('login');
  } else {
    showToast(`Қате (${res.status}): ${data.message}`, 'error');
  }
}

async function handleLogin(e) {
  e.preventDefault();
  const email = document.getElementById('loginEmail').value;
  const password = document.getElementById('loginPassword').value;

  const res = await fetch(`${API_URL}/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });
  const data = await res.json();

  if (res.ok && data.token) {
    localStorage.setItem('kitap_token', data.token);
    localStorage.setItem('kitap_user', JSON.stringify(data.user));
    closeAuthModal();
    updateUI();
    renderBooks(allBooks);
    showToast(`Қош келдіңіз, ${data.user.name}!`, 'success');
  } else {
    showToast(`Қате (${res.status}): ${data.message}`, 'error');
  }
}

function logout() {
  localStorage.removeItem('kitap_token');
  localStorage.removeItem('kitap_user');
  updateUI();
  renderBooks(allBooks);
  switchStoreView('store');
  showToast('Жүйеден шықтыңыз');
}

async function loadBooks() {
  const res = await fetch(`${API_URL}/books`);
  const data = await res.json();
  if (res.ok) {
    allBooks = data.data || [];
    renderBooks(allBooks);
  }
}

function filterBooks() {
  const q = document.getElementById('searchInput').value.toLowerCase();
  const filtered = allBooks.filter(
    (b) => b.title.toLowerCase().includes(q) || b.author.toLowerCase().includes(q)
  );
  renderBooks(filtered);
}

function renderBooks(books) {
  const grid = document.getElementById('booksGrid');
  const user = getUser();
  const isAdmin = user && user.role === 'admin';
  grid.innerHTML = '';

  if (books.length === 0) {
    grid.innerHTML = '<p>Кітаптар табылмады.</p>';
    return;
  }

  books.forEach((book) => {
    const card = document.createElement('div');
    card.className = 'book-card';

    const actionButtons = isAdmin
      ? `<button class="btn-edit" onclick="editBook('${book._id}', ${book.price})">Бағасы</button>
         <button class="btn-del" onclick="deleteBook('${book._id}')">Жою</button>`
      : `<button class="btn-buy" onclick="buyBook('${book.title}')">Сатып алу</button>`;

    card.innerHTML = `
      <div class="book-cover" style="background: ${book.coverColor || '#0f766e'}">
        <span class="book-genre">${book.genre}</span>
        <div class="book-cover-title">${book.title}</div>
      </div>
      <div class="book-body">
        <div>
          <div class="book-author">${book.author}</div>
          <p class="book-desc">${book.description}</p>
        </div>
        <div class="book-footer">
          <span class="book-price">${Number(book.price).toLocaleString()} ₸</span>
          <div class="book-btns">${actionButtons}</div>
        </div>
      </div>
    `;
    grid.appendChild(card);
  });
}

function buyBook(title) {
  if (!getToken()) {
    showToast('Кітап сатып алу үшін алдымен жүйеге кіріңіз!', 'error');
    openAuthModal('login');
    return;
  }
  showToast(`«${title}» кітабы себетке қосылды!`, 'success');
}

async function handleAddBook(e) {
  e.preventDefault();
  const title = document.getElementById('bookTitle').value;
  const author = document.getElementById('bookAuthor').value;
  const genre = document.getElementById('bookGenre').value;
  const price = document.getElementById('bookPrice').value;
  const description = document.getElementById('bookDesc').value;

  const res = await fetch(`${API_URL}/books`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${getToken()}`
    },
    body: JSON.stringify({ title, author, genre, price, description })
  });
  const data = await res.json();

  if (res.ok) {
    showToast('Жаңа кітап сәтті қосылды (201 Created)!', 'success');
    e.target.reset();
    switchStoreView('store');
  } else {
    showToast(`Қате (${res.status}): ${data.message}`, 'error');
  }
}

async function editBook(id, oldPrice) {
  const newPrice = prompt('Жаңа бағаны енгізіңіз (₸):', oldPrice);
  if (!newPrice) return;

  const res = await fetch(`${API_URL}/books/${id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${getToken()}`
    },
    body: JSON.stringify({ price: Number(newPrice) })
  });
  const data = await res.json();

  if (res.ok) {
    showToast('Кітап бағасы жаңартылды (200 OK)!', 'success');
    loadBooks();
  } else {
    showToast(`Қате (${res.status}): ${data.message}`, 'error');
  }
}

async function deleteBook(id) {
  const res = await fetch(`${API_URL}/books/${id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${getToken()}` }
  });
  const data = await res.json();

  if (res.ok) {
    showToast('Кітап жойылды (200 OK)!', 'success');
    loadBooks();
  } else {
    showToast(`Қате (${res.status}): ${data.message}`, 'error');
  }
}

async function openProfile() {
  switchStoreView('profile');
  const box = document.getElementById('profileContent');
  const res = await fetch(`${API_URL}/profile`, {
    headers: { Authorization: `Bearer ${getToken()}` }
  });
  const data = await res.json();

  if (res.ok) {
    box.innerHTML = `
      <p><strong>Аты-жөні:</strong> ${data.user.name}</p>
      <p><strong>Email:</strong> ${data.user.email}</p>
      <p><strong>Рөлі:</strong> <span class="role-tag ${data.user.role}">${data.user.role}</span></p>
      <p><strong>Тіркелген уақыты:</strong> ${new Date(data.user.createdAt).toLocaleString()}</p>
    `;
  } else {
    box.innerHTML = `<p style="color:#dc2626; font-weight:600;">HTTP ${res.status}: ${data.message}</p>`;
  }
}

// 10 API Тест сценарийі
let lastCreatedBookId = null;

async function runTest(num) {
  const badge = document.getElementById('testStatusBadge');
  const out = document.getElementById('testOutput');
  let res, data;

  if (num === 1) {
    const rnd = Math.floor(Math.random() * 10000);
    res = await fetch(`${API_URL}/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: `Тест Клиент ${rnd}`,
        email: `client${rnd}@mail.kz`,
        password: 'Password123',
        role: 'admin'
      })
    });
  } else if (num === 2) {
    res = await fetch(`${API_URL}/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Қате Email', email: 'not-an-email', password: 'Password123' })
    });
  } else if (num === 3) {
    res = await fetch(`${API_URL}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'seller@kitap.kz', password: 'Seller12345!' })
    });
  } else if (num === 4) {
    res = await fetch(`${API_URL}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'seller@kitap.kz', password: 'WrongPassword!' })
    });
  } else if (num === 5) {
    res = await fetch(`${API_URL}/profile`);
  } else if (num === 6) {
    res = await fetch(`${API_URL}/profile`, {
      headers: { Authorization: `Bearer ${getToken()}` }
    });
  } else if (num === 7) {
    const rnd = Math.floor(Math.random() * 10000);
    const email = `cust${rnd}@mail.kz`;
    await fetch(`${API_URL}/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Customer Test', email, password: 'Password123' })
    });
    const loginRes = await fetch(`${API_URL}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: 'Password123' })
    });
    const loginData = await loginRes.json();

    res = await fetch(encodeURI(`${API_URL}/ресурс`), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${loginData.token}`
      },
      body: JSON.stringify({
        title: 'Тыйым салынған кітап',
        author: 'Клиент',
        description: 'Тест',
        price: 1000
      })
    });
  } else if (num === 8) {
    const loginRes = await fetch(`${API_URL}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'seller@kitap.kz', password: 'Seller12345!' })
    });
    const loginData = await loginRes.json();

    res = await fetch(encodeURI(`${API_URL}/ресурс`), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${loginData.token}`
      },
      body: JSON.stringify({
        title: 'Тест кітабы (Admin қосқан)',
        author: 'Жүйе Әкімшісі',
        description: '8-тест сценарийі арқылы қосылды',
        price: 3500
      })
    });
  } else if (num === 9) {
    const loginRes = await fetch(`${API_URL}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'seller@kitap.kz', password: 'Seller12345!' })
    });
    const loginData = await loginRes.json();

    if (!lastCreatedBookId) {
      out.textContent = 'Алдымен 8-тестті басып, жоятын кітапты қосыңыз!';
      return;
    }

    res = await fetch(encodeURI(`${API_URL}/ресурс/${lastCreatedBookId}`), {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${loginData.token}` }
    });
  } else if (num === 10) {
    res = await fetch(`${API_URL}/profile`, {
      headers: { Authorization: 'Bearer invalid.jwt.token.999' }
    });
  }

  data = await res.json();
  if (num === 8 && res.ok && data.data) {
    lastCreatedBookId = data.data._id;
    loadBooks();
  }
  if (num === 9 && res.ok) {
    lastCreatedBookId = null;
    loadBooks();
  }

  badge.textContent = `HTTP ${res.status}`;
  out.textContent = JSON.stringify(data, null, 2);
}

window.addEventListener('DOMContentLoaded', async () => {
  document.getElementById('healthBtn').click();
  updateUI();
  await loadBooks();
  for (const db of ['mongo', 'mongoose', 'mysql', 'sequelize']) {
    await loadStudents(db);
  }
});
