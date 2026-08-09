const adminPendingList = document.getElementById('admin-pending-articles');
const adminArticleForm = document.getElementById('admin-article-form');
const adminCommentList = document.getElementById('admin-comment-list');
const pendingStorageKey = 'essva-live-pending-articles';
const publishedStorageKey = 'essva-live-published-articles';
const commentStorageKey = 'essva-live-comments';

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
  adminArticleForm.addEventListener('submit', function (event) {
    event.preventDefault();

    const formData = new FormData(adminArticleForm);
    const authorName = String(formData.get('authorName') || '').trim();
    const type = String(formData.get('articleType') || '').trim();
    const date = String(formData.get('articleDate') || '').trim();
    const image = String(formData.get('articleImage') || '').trim();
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

renderAdminPendingArticles();
renderAdminComments();

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => undefined);
  });
}
