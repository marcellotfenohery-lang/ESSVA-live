const subscribeButton = document.querySelector('.subscribe-btn');
const settingsButton = document.querySelector('.settings-btn');
const subscriptionStateKey = 'essva-live-subscription-state';
const subscriberCountKey = 'essva-live-subscriber-count';
const installStateKey = 'essva-live-install-state';
let subscriberCount = Number(readStorageValue(subscriberCountKey, 2400000)) || 2400000;
let isSubscribed = Boolean(readStorageValue(subscriptionStateKey, false));

function syncSubscriptionState() {
  if (subscribeButton) {
    const label = subscribeButton.querySelector('.subscribe-label');
    subscribeButton.classList.toggle('is-subscribed', isSubscribed);
    if (label) {
      label.textContent = isSubscribed ? 'Suivi' : 'Abonnez-vous';
    }
  }

  const stat = document.querySelector('[data-stat="followers"]');
  if (stat) {
    stat.textContent = subscriberCount.toLocaleString();
  }

  saveStorageValue(subscriptionStateKey, isSubscribed);
  saveStorageValue(subscriberCountKey, subscriberCount);
}

if (subscribeButton) {
  syncSubscriptionState();

  subscribeButton.addEventListener('click', function () {
    const label = this.querySelector('.subscribe-label');

    isSubscribed = !isSubscribed;
    this.classList.toggle('is-subscribed', isSubscribed);

    if (isSubscribed) {
      subscriberCount += 1;
      if (label) label.textContent = 'Suivi';
    } else {
      subscriberCount -= 1;
      if (label) label.textContent = 'Abonnez-vous';
    }

    syncSubscriptionState();
  });
}

if (settingsButton) {
  settingsButton.addEventListener('click', function () {
    const hiddenAdminElements = document.querySelectorAll('.hidden-admin');
    hiddenAdminElements.forEach((element) => {
      element.classList.toggle('visible');
    });
  });
}

const publicArticleForm = document.getElementById('public-article-form');
const openSubmissionBtn = document.querySelector('.open-submission-btn');
const articleGrid = document.querySelector('.news-grid');
const pendingList = document.getElementById('pending-articles-list');
const pendingSearch = document.getElementById('pending-search');
const pendingToggleBtn = document.querySelector('.pending-toggle-btn');
const pendingStorageKey = 'essva-live-pending-articles';
const publishedStorageKey = 'essva-live-published-articles';

const appInstallButton = document.getElementById('install-app-btn');
const installBanner = document.getElementById('install-banner');
const appStatus = document.getElementById('app-status');
const feedStatus = document.getElementById('feed-status');
const refreshIndicator = document.getElementById('refresh-indicator');
const newsFeedList = document.getElementById('news-feed-list');
const feedStorageKey = 'essva-live-live-feed';
const feedSyncStorageKey = 'essva-live-last-sync';

let deferredPrompt = null;

async function readFileAsDataUrl(file) {
  if (!(file instanceof File)) {
    return String(file || '').trim();
  }

  // Limite de taille de l'image : 2 Mo maximum
  if (file.size > 2 * 1024 * 1024) {
   alert ("Image trop grande. Choisissez une image de moins de 2 Mo.");
    return "";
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

function createArticleCard(article) {
  const articleNode = document.createElement('article');
  articleNode.className = 'news-card admin-added-card';

  const image = document.createElement('img');
  image.src = article.image;
  image.alt = article.title;
  image.loading = 'lazy';

  const body = document.createElement('div');
  body.className = 'news-card-body';

  const meta = document.createElement('div');
  meta.className = 'card-meta';

  const tag = document.createElement('span');
  tag.className = 'section-tag';
  tag.textContent = article.type;

  const cardDate = document.createElement('span');
  cardDate.className = 'card-date';
  cardDate.textContent = article.date;

  const heading = document.createElement('h3');
  heading.textContent = article.title;

  const description = document.createElement('p');
  description.textContent = article.description;

  meta.appendChild(tag);
  meta.appendChild(cardDate);
  body.appendChild(meta);
  body.appendChild(heading);
  body.appendChild(description);
  articleNode.appendChild(image);
  articleNode.appendChild(body);

  return articleNode;
}

if (openSubmissionBtn && publicArticleForm) {
  openSubmissionBtn.addEventListener('click', function () {
    publicArticleForm.classList.toggle('hidden-public');
  });
}

if (publicArticleForm) {
  publicArticleForm.addEventListener('submit', async function (event) {
    event.preventDefault();

    const formData = new FormData(publicArticleForm);
    const authorName = String(formData.get('authorName') || '').trim();
    const type = String(formData.get('articleType') || '').trim();
    const date = String(formData.get('articleDate') || '').trim();
    const imageFile = formData.get('articleImage');
    const image = await readFileAsDataUrl(imageFile);
    const title = String(formData.get('articleTitle') || '').trim();
    const description = String(formData.get('articleDescription') || '').trim();

    if (!authorName || !type || !date || !image || !title || !description) {
      return;
    }

    const pendingArticles = readStorageValue(pendingStorageKey, []);
    pendingArticles.unshift({
      id: crypto.randomUUID ? crypto.randomUUID() : `pending-${Date.now()}`,
      author: authorName,
      type,
      date,
      image,
      title,
      description,
      createdAt: new Date().toISOString(),
      status: 'pending',
      rejectedAt: null,
    });

    saveStorageValue(pendingStorageKey, pendingArticles);
    publicArticleForm.reset();
    publicArticleForm.classList.add('hidden-public');

    if (pendingList) {
      renderPendingArticles();
    }
  });
}

function getPendingArticles() {
  const pendingArticles = readStorageValue(pendingStorageKey, []);
  const now = Date.now();
  const thirtyDays = 30 * 24 * 60 * 60 * 1000;

  return pendingArticles.filter((item) => {
    if (item.status === 'rejected' && item.rejectedAt && now - new Date(item.rejectedAt).getTime() > thirtyDays) {
      return false;
    }

    return item.status !== 'published';
  });
}

function renderPendingArticles() {
  if (!pendingList) return;

  const pendingArticles = getPendingArticles();
  const searchTerm = (pendingSearch ? pendingSearch.value : '').trim().toLowerCase();
  const filteredArticles = pendingArticles.filter((item) => {
    return item.author.toLowerCase().includes(searchTerm);
  });

  if (!filteredArticles.length) {
    pendingList.innerHTML = '<p class="empty-list">Aucun article en attente pour ce nom.</p>';
    return;
  }

  pendingList.innerHTML = '';

  filteredArticles.forEach((item) => {
    const entry = document.createElement('article');
    entry.className = 'pending-article';
    entry.dataset.id = item.id;

    const header = document.createElement('div');
    header.className = 'pending-header';

    const authorInfo = document.createElement('div');
    authorInfo.innerHTML = `<strong>${item.author}</strong><span>${item.type}</span>`;

    const status = document.createElement('span');
    status.className = 'pending-status';
    status.textContent = 'En attente';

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

    content.appendChild(title);
    content.appendChild(date);
    content.appendChild(description);
    body.appendChild(image);
    body.appendChild(content);

    const actions = document.createElement('div');
    actions.className = 'pending-actions';

    const acceptBtn = document.createElement('button');
    acceptBtn.type = 'button';
    acceptBtn.className = 'approve-btn';
    acceptBtn.dataset.action = 'approve';
    acceptBtn.dataset.id = item.id;
    acceptBtn.textContent = 'Accepter';

    const rejectBtn = document.createElement('button');
    rejectBtn.type = 'button';
    rejectBtn.className = 'reject-btn';
    rejectBtn.dataset.action = 'reject';
    rejectBtn.dataset.id = item.id;
    rejectBtn.textContent = 'Refuser';

    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'edit-btn';
    editBtn.dataset.action = 'edit';
    editBtn.dataset.id = item.id;
    editBtn.textContent = 'Modifier';

    actions.appendChild(acceptBtn);
    actions.appendChild(rejectBtn);
    actions.appendChild(editBtn);

    entry.appendChild(header);
    entry.appendChild(body);
    entry.appendChild(actions);
    pendingList.appendChild(entry);
  });
}

if (pendingToggleBtn && pendingList) {
  pendingToggleBtn.addEventListener('click', function () {
    pendingList.classList.toggle('visible');
    renderPendingArticles();
  });
}

if (pendingSearch) {
  pendingSearch.addEventListener('input', renderPendingArticles);
}

if (pendingList) {
  pendingList.addEventListener('click', function (event) {
    const button = event.target.closest('button');
    if (!button) return;

    const { action, id } = button.dataset;
    const pendingArticles = readStorageValue(pendingStorageKey, []);
    const articleIndex = pendingArticles.findIndex((item) => item.id === id);
    if (articleIndex === -1) return;

    const article = pendingArticles[articleIndex];

    if (action === 'approve') {
      const publishedArticles = readStorageValue(publishedStorageKey, []);
      publishedArticles.unshift({
        id: `published-${Date.now()}`,
        author: article.author,
        type: article.type,
        date: article.date,
        image: article.image,
        title: article.title,
        description: article.description,
      });
      saveStorageValue(publishedStorageKey, publishedArticles);

      const finalPublished = createArticleCard({
        type: article.type,
        date: article.date,
        image: article.image,
        title: article.title,
        description: article.description,
      });
      if (articleGrid) {
        articleGrid.prepend(finalPublished);
      }

      pendingArticles.splice(articleIndex, 1);
      saveStorageValue(pendingStorageKey, pendingArticles);
      renderPendingArticles();
      return;
    }

    if (action === 'reject') {
      article.status = 'rejected';
      article.rejectedAt = new Date().toISOString();
      pendingArticles.splice(articleIndex, 1);
      saveStorageValue(pendingStorageKey, pendingArticles);
      renderPendingArticles();
      return;
    }

    if (action === 'edit') {
      const editCard = document.createElement('div');
      editCard.className = 'pending-edit-card';
      editCard.innerHTML = `
        <form class="pending-edit-form" data-edit-id="${article.id}">
          <div class="admin-form-grid">
            <label>
              Nom
              <input name="authorName" type="text" value="${article.author}" required />
            </label>
            <label>
              Type
              <input name="articleType" type="text" value="${article.type}" required />
            </label>
            <label>
              Date
              <input name="articleDate" type="text" value="${article.date}" required />
            </label>
            <label class="full-width">
              Ajouter une photo
              <input name="articleImage" type="file" accept="image/*" capture="environment" required />
            </label>
            <label class="full-width">
              Titre
              <input name="articleTitle" type="text" value="${article.title}" required />
            </label>
            <label class="full-width">
              Description
              <textarea name="articleDescription" rows="3" required>${article.description}</textarea>
            </label>
          </div>
          <div class="edit-actions">
            <button type="submit">Enregistrer</button>
            <button type="button" class="cancel-edit-btn">Annuler</button>
          </div>
        </form>
      `;

      const existing = entryForId(article.id);
      if (existing) {
        const editor = existing.querySelector('.pending-edit-card');
        if (editor) editor.remove();
        existing.appendChild(editCard);
      }
    }
  });
}

function entryForId(id) {
  return pendingList ? pendingList.querySelector(`[data-id="${id}"]`) : null;
}

if (pendingList) {
  pendingList.addEventListener('submit', async function (event) {
    const form = event.target.closest('.pending-edit-form');
    if (!form) return;

    event.preventDefault();
    const id = form.dataset.editId;
    const pendingArticles = readStorageValue(pendingStorageKey, []);
    const articleIndex = pendingArticles.findIndex((item) => item.id === id);
    if (articleIndex === -1) return;

    const formData = new FormData(form);
    pendingArticles[articleIndex].author = String(formData.get('authorName') || '').trim();
    pendingArticles[articleIndex].type = String(formData.get('articleType') || '').trim();
    pendingArticles[articleIndex].date = String(formData.get('articleDate') || '').trim();
    pendingArticles[articleIndex].image = await readFileAsDataUrl(formData.get('articleImage'));
    pendingArticles[articleIndex].title = String(formData.get('articleTitle') || '').trim();
    pendingArticles[articleIndex].description = String(formData.get('articleDescription') || '').trim();

    saveStorageValue(pendingStorageKey, pendingArticles);
    renderPendingArticles();
  });
}

if (pendingList) {
  pendingList.addEventListener('click', function (event) {
    const cancelButton = event.target.closest('.cancel-edit-btn');
    if (!cancelButton) return;
    const card = cancelButton.closest('.pending-edit-card');
    if (card) card.remove();
  });
}

const commentForm = document.getElementById('comment-form');
const commentList = document.querySelector('.comment-list');
const nameInput = document.getElementById('comment-name');
const messageInput = document.getElementById('comment-message');
const storageKey = 'essva-live-comments';

const defaultComments = [
  {
    name: 'Amélie D.',
    time: 'Il y a 2 h',
    message:
      'Une couverture claire et équilibrée. J’apprécie particulièrement la qualité des analyses et la manière de relier les faits au quotidien des citoyens.',
    emoji: '👍',
    reaction: 'J’aime',
  },
  {
    name: 'Karim M.',
    time: 'Hier',
    message:
      'L’attention portée aux images et au contexte donne une vraie lecture du monde, avec suffisamment de recul pour comprendre ce qui compte vraiment.',
    emoji: '❤️',
    reaction: 'J’adore',
  },
  {
    name: 'Sophie R.',
    time: 'Aujourd’hui',
    message:
      'J’aime la qualité de l’information et la façon dont les sujets sont présentés. C’est une vraie lecture de la vie quotidienne.',
    emoji: '👏',
    reaction: 'Bravo',
  },
];

const liveFeedSeed = [
  {
    title: 'Les villes redessinent leur centre pour mieux vivre chaque journée.',
    category: 'Métropole',
    summary: 'Les collectivités mettent en place des aménagements plus lisibles et plus résilients.',
    time: 'Il y a 2 min',
    source: 'ESSVA Live',
  },
  {
    title: 'Un plan d’investissement soutient la transition énergétique locale.',
    category: 'Économie',
    summary: 'Les acteurs publics et privés renforcent leur coordination autour des infrastructures durables.',
    time: 'Il y a 11 min',
    source: 'Actualité',
  },
  {
    title: 'Les nouveaux services publics se rapprochent des habitants.',
    category: 'Services',
    summary: 'Le numérique facilite l’accès aux démarches, sans oublier la proximité humaine.',
    time: 'Il y a 24 min',
    source: 'Analyse',
  },
  {
    title: 'Les médias locaux refondent leur relation avec les lecteurs.',
    category: 'Culture',
    summary: 'Le débat public s’enrichit d’outils plus simples, plus rapides et plus transparents.',
    time: 'Il y a 41 min',
    source: 'Opinion',
  },
];

function getInitials(name) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
}

function setFeedStatus(message, isOnline = true) {
  if (feedStatus) {
    feedStatus.textContent = message;
    feedStatus.classList.toggle('online', isOnline);
    feedStatus.classList.toggle('offline', !isOnline);
  }
}

function formatLastUpdatedLabel() {
  const timestamp = Number(readStorageValue(feedSyncStorageKey, Date.now()));
  const date = new Date(timestamp);
  return `Dernière mise à jour ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
}

function renderLiveFeed() {
  if (!newsFeedList) return;

  const feed = readStorageValue(feedStorageKey, liveFeedSeed);
  newsFeedList.innerHTML = '';

  feed.forEach((item) => {
    const article = document.createElement('article');
    article.className = 'feed-item';
    article.innerHTML = `
      <div class="feed-item-header">
        <span class="feed-category">${item.category}</span>
        <span class="feed-time">${item.time}</span>
      </div>
      <h3>${item.title}</h3>
      <p>${item.summary}</p>
      <small>${item.source}</small>
    `;
    newsFeedList.appendChild(article);
  });

  if (refreshIndicator) {
    refreshIndicator.textContent = formatLastUpdatedLabel();
  }
}

function seedFeed() {
  const current = readStorageValue(feedStorageKey, []);
  if (!current.length) {
    saveStorageValue(feedStorageKey, liveFeedSeed);
    saveStorageValue(feedSyncStorageKey, Date.now());
  }
  renderLiveFeed();
}

function refreshLiveFeed() {
  const feed = readStorageValue(feedStorageKey, liveFeedSeed);
  const timestamp = Date.now();

  if (!navigator.onLine) {
    setFeedStatus('Mode hors ligne', false);
    renderLiveFeed();
    return;
  }

  const lastUpdate = Number(readStorageValue(feedSyncStorageKey, 0));
  const nextArticle = {
    title: `Nouveau contenu en direct : ${new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
    category: 'À la une',
    summary: 'Le fil de l’actualité se met à jour automatiquement avec de nouveaux contenus disponibles instantanément.',
    time: 'À l’instant',
    source: 'Mise à jour automatique',
  };

  const updated = [nextArticle, ...feed].slice(0, 5);
  saveStorageValue(feedStorageKey, updated);
  saveStorageValue(feedSyncStorageKey, timestamp);
  setFeedStatus('Actualisation en ligne', true);
  renderLiveFeed();
}

function renderComments() {
  if (!commentList) return;

  const comments = JSON.parse(localStorage.getItem(storageKey) || 'null') || defaultComments;
  commentList.innerHTML = '';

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
          <button type="button" class="reaction-btn" aria-label="Réagir au commentaire">${comment.emoji || '👍'} ${comment.reaction || 'J’aime'}</button>
          <button type="button">Répondre</button>
          <button type="button">Partager</button>
        </div>
      </div>
    `;
    commentList.appendChild(article);
  });
}

if (commentForm) {
  renderComments();

  commentForm.addEventListener('submit', function (event) {
    event.preventDefault();

    const name = nameInput.value.trim();
    const message = messageInput.value.trim();

    if (!name || !message) {
      return;
    }

    const comments = JSON.parse(localStorage.getItem(storageKey) || 'null') || defaultComments;
    const now = new Date();
    const timeLabel = `À ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;

    comments.unshift({
      name,
      time: timeLabel,
      message,
      emoji: '👍',
      reaction: 'J’aime',
    });

    localStorage.setItem(storageKey, JSON.stringify(comments));
    renderComments();
    commentForm.reset();
    nameInput.focus();
  });
}

const newsletterForm = document.querySelector('.newsletter-form');
if (newsletterForm) {
  newsletterForm.addEventListener('submit', function (event) {
    event.preventDefault();
    const button = newsletterForm.querySelector('button');
    button.textContent = 'Inscrit !';
    button.disabled = true;
  });
}

function isAppInstalled() {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    Boolean(window.navigator.standalone) ||
    readStorageValue(installStateKey, false) === true
  );
}

function syncInstallState() {
  const installed = isAppInstalled();

  if (appInstallButton) {
    appInstallButton.textContent = installed ? 'Ouvrir' : 'Installer';
  }

  if (appStatus) {
    appStatus.textContent = installed ? 'Ouvrir l’application' : 'Installer l’application';
  }

  if (installBanner) {
    installBanner.hidden = !installed && !deferredPrompt;
  }
}

function openInstalledApp() {
  const url = window.location.href;
  if (window.location.protocol === 'http:' || window.location.protocol === 'https:') {
    try {
      window.location.href = url;
    } catch (error) {
      // no-op fallback
    }
  }
}

if ('serviceWorker' in navigator) {
  window.addEventListener('load', function () {
    navigator.serviceWorker.register('./sw.js').catch(() => undefined);
    syncInstallState();

    const bootSequence = document.getElementById('boot-sequence');
    if (bootSequence) {
      window.setTimeout(() => {
        bootSequence.classList.add('hidden');
        document.body.classList.add('ready');
      }, 4000);
    } else {
      document.body.classList.add('ready');
    }
  });
}

window.addEventListener('beforeinstallprompt', function (event) {
  event.preventDefault();
  deferredPrompt = event;

  if (installBanner) {
    installBanner.hidden = false;
  }

  if (appStatus) {
    appStatus.textContent = 'Installer l’application';
  }

  if (appInstallButton) {
    appInstallButton.textContent = 'Installer';
  }
});

window.addEventListener('appinstalled', function () {
  saveStorageValue(installStateKey, true);
  deferredPrompt = null;
  syncInstallState();
});

if (appInstallButton) {
  appInstallButton.addEventListener('click', async function () {
    if (isAppInstalled()) {
      openInstalledApp();
      if (appStatus) {
        appStatus.textContent = 'L’application est déjà ouverte';
      }
      return;
    }

    if (!deferredPrompt) {
      if (installBanner) {
        installBanner.hidden = false;
      }
      if (appStatus) {
        appStatus.textContent = 'Installer l’application';
      }
      if (window.confirm('L’application n’a pas pu être installée automatiquement. Ouvrir la page web dans le navigateur ?')) {
        openInstalledApp();
      }
      return;
    }

    deferredPrompt.prompt();
    try {
      await deferredPrompt.userChoice;
    } catch (error) {
      // ignore
    }
    deferredPrompt = null;
    saveStorageValue(installStateKey, true);
    syncInstallState();
  });
}

if (isAppInstalled()) {
  saveStorageValue(installStateKey, true);
  syncInstallState();
}

window.addEventListener('online', function () {
  setFeedStatus('Actualisation en ligne', true);
  refreshLiveFeed();
});

window.addEventListener('offline', function () {
  setFeedStatus('Mode hors ligne', false);
  renderLiveFeed();
});

seedFeed();
setFeedStatus(navigator.onLine ? 'Actualisation en ligne' : 'Mode hors ligne', navigator.onLine);
refreshLiveFeed();
setInterval(refreshLiveFeed, 60000);
