const adminPendingList = document.getElementById('admin-pending-articles');
const adminArticleForm = document.getElementById('admin-article-form');
const adminCommentList = document.getElementById('admin-comment-list');
const adminAuth = document.getElementById('admin-auth');
const adminApp = document.getElementById('admin-app');
const adminLoginForm = document.getElementById('admin-login-form');
const adminPasswordInput = document.getElementById('admin-password');
const adminLoginError = document.getElementById('admin-login-error');
const adminLogoutBtn = document.getElementById('admin-logout-btn');
const pendingStorageKey = 'essva-live-pending-articles';
const publishedStorageKey = 'essva-live-published-articles';
const commentStorageKey = 'essva-live-comments';
const ADMIN_PASSWORD = 'ESSVA2026';

async function readFileAsDataUrl(file) {
  if (!(file instanceof File)) {
    return String(file || '').trim();
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = function () {
      resolve(String(reader.result || ''));
    };
    reader.onerror = function () {
      reject(new Error('Impossible de lire la photo.'));
    };
    reader.readAsDataURL(file);
  });
}

function readStorageValue(key, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || 'null');
    return value ?? fallback;
  } catch (error) {
    return fallback;
  }
}

function saveStorageValue(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function setAdminAccess(isAuthenticated) {
  if (adminAuth) {
    adminAuth.classList.toggle('hidden', isAuthenticated);
  }

  if (adminApp) {
    adminApp.classList.toggle('hidden', !isAuthenticated);
  }
}

function renderAdminPendingArticles() {
  if (!adminPendingList) return;

  const articles = readStorageValue(pendingStorageKey, []);
  if (!articles.length) {
    adminPendingList.innerHTML = '<p class="empty-list">Aucun article en attente.</p>';
    return;
  }

  adminPendingList.innerHTML = '';

  articles.forEach((item) => {
    const entry = document.createElement('article');
    entry.className = 'pending-article';

    const header = document.createElement('div');
    header.className = 'pending-header';

    const authorInfo = document.createElement('div');
    authorInfo.innerHTML = `<strong>${item.author}</strong><span>${item.type}</span>`;

    const status = document.createElement('span');
    status.className = 'pending-status';
    status.textContent = item.status === 'pending' ? 'En attente' : item.status;

    header.appendChild(authorInfo);
    header.appendChild(status);

    const body = document.createElement('div');
    body.className = 'pending-body';

    const image = document.createElement('img');
    image.src = item.image;
    image.alt = item.title;

    const content = document.createElement('div');
    content.className = 'pending-content';

    const title = document.createElement('h4');
    title.textContent = item.title;

    const date = document.createElement('p');
    date.className = 'pending-date';
    date.textContent = item.date;

    const description = document.createElement('p');
    description.textContent = item.description;

    const actions = document.createElement('div');
    actions.className = 'pending-actions';

    const downloadBtn = document.createElement('a');
    downloadBtn.href = item.image;
    downloadBtn.download = `${(item.title || 'essva-live').replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.jpg`;
    downloadBtn.className = 'download-btn';
    downloadBtn.textContent = 'Télécharger';
    downloadBtn.target = '_blank';
    downloadBtn.rel = 'noopener';

    const acceptBtn = document.createElement('button');
    acceptBtn.type = 'button';
    acceptBtn.className = 'approve-btn';
    acceptBtn.textContent = 'Publier';
    acceptBtn.addEventListener('click', () => {
      const published = readStorageValue(publishedStorageKey, []);
      published.unshift({
        id: `published-${Date.now()}`,
        author: item.author,
        type: item.type,
        date: item.date,
        image: item.image,
        title: item.title,
        description: item.description,
      });
      saveStorageValue(publishedStorageKey, published);

      const pending = readStorageValue(pendingStorageKey, []);
      const index = pending.findIndex((article) => article.id === item.id);
      if (index !== -1) {
        pending.splice(index, 1);
        saveStorageValue(pendingStorageKey, pending);
      }

      renderAdminPendingArticles();
    });

    const rejectBtn = document.createElement('button');
    rejectBtn.type = 'button';
    rejectBtn.className = 'reject-btn';
    rejectBtn.textContent = 'Refuser';
    rejectBtn.addEventListener('click', () => {
      const pending = readStorageValue(pendingStorageKey, []);
      const index = pending.findIndex((article) => article.id === item.id);
      if (index !== -1) {
        pending.splice(index, 1);
        saveStorageValue(pendingStorageKey, pending);
      }
      renderAdminPendingArticles();
    });

    actions.appendChild(downloadBtn);
    actions.appendChild(acceptBtn);
    actions.appendChild(rejectBtn);

    content.appendChild(title);
    content.appendChild(date);
    content.appendChild(description);
    body.appendChild(image);
    body.appendChild(content);

    entry.appendChild(header);
    entry.appendChild(body);
    entry.appendChild(actions);
    adminPendingList.appendChild(entry);
  });
}

if (adminArticleForm) {
  adminArticleForm.addEventListener('submit', async function (event) {
    event.preventDefault();

    const formData = new FormData(adminArticleForm);
    const authorName = String(formData.get('authorName') || '').trim();
    const type = String(formData.get('articleType') || '').trim();
    const date = String(formData.get('articleDate') || '').trim();
    const image = await readFileAsDataUrl(formData.get('articleImage'));
    const title = String(formData.get('articleTitle') || '').trim();
    const description = String(formData.get('articleDescription') || '').trim();

    if (!authorName || !type || !date || !image || !title || !description) {
      return;
    }

    const published = readStorageValue(publishedStorageKey, []);
    published.unshift({
      id: `published-${Date.now()}`,
      author: authorName,
      type,
      date,
      image,
      title,
      description,
    });
    saveStorageValue(publishedStorageKey, published);
    adminArticleForm.reset();
    renderAdminPendingArticles();
  });
}

function getInitials(name) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
}

function renderAdminComments() {
  if (!adminCommentList) return;

  const comments = readStorageValue(commentStorageKey, [
    {
      name: 'Amélie D.',
      time: 'Il y a 2 h',
      message: 'Une couverture claire et équilibrée.',
      emoji: '👍',
      reaction: 'J’aime',
    },
    {
      name: 'Karim M.',
      time: 'Hier',
      message: 'L’attention portée aux images et au contexte donne une vraie lecture du monde.',
      emoji: '❤️',
      reaction: 'J’adore',
    }
  ]);

  adminCommentList.innerHTML = '';

  comments.forEach((comment) => {
    const article = document.createElement('article');
    article.className = 'comment-item';
    article.innerHTML = `
      <div class="comment-avatar" aria-hidden="true">${getInitials(comment.name)}</div>
      <div class="comment-body">
        <div class="comment-author">
          <strong>${comment.name}</strong>
          <span>${comment.time}</span>
        </div>
        <p>${comment.message}</p>
        <div class="comment-actions">
          <button type="button">Approuver</button>
          <button type="button">Supprimer</button>
        </div>
      </div>
    `;
    adminCommentList.appendChild(article);
  });
}

if (adminLoginForm) {
  adminLoginForm.addEventListener('submit', function (event) {
    event.preventDefault();

    const password = String(adminPasswordInput ? adminPasswordInput.value : '').trim();
    if (password === ADMIN_PASSWORD) {
      sessionStorage.setItem('essva-admin-auth', 'true');
      setAdminAccess(true);
      if (adminLoginError) {
        adminLoginError.hidden = true;
      }
      if (adminPasswordInput) {
        adminPasswordInput.value = '';
      }
      return;
    }

    if (adminLoginError) {
      adminLoginError.hidden = false;
    }
  });
}

if (adminLogoutBtn) {
  adminLogoutBtn.addEventListener('click', function () {
    sessionStorage.removeItem('essva-admin-auth');
    setAdminAccess(false);
    if (adminPasswordInput) {
      adminPasswordInput.focus();
    }
  });
}

const isAuthenticated = sessionStorage.getItem('essva-admin-auth') === 'true';
setAdminAccess(isAuthenticated);
renderAdminPendingArticles();
renderAdminComments();

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => undefined);
  });
}
