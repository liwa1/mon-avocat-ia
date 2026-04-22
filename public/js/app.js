const API_URL = '/api';

// ==================== STATE ====================
let state = {
  token: localStorage.getItem('token'),
  user: JSON.parse(localStorage.getItem('user') || 'null'),
  currentConversationId: null,
  conversations: [],
  isLoading: false
};

// ==================== DOM ====================
const $ = id => document.getElementById(id);

const authScreen = $('auth-screen');
const appScreen = $('app-screen');
const loginForm = $('login-form');
const registerForm = $('register-form');
const welcomeScreen = $('welcome-screen');
const chatMessages = $('chat-messages');
const messageInput = $('message-input');
const sendBtn = $('send-btn');
const conversationsList = $('conversations-list');
const userNameEl = $('user-name');

// ==================== INIT ====================
function init() {
  if (state.token && state.user) {
    showApp();
  } else {
    showAuth();
  }
  setupEventListeners();
}

// ==================== AUTH ====================
function showAuth() {
  authScreen.classList.add('active');
  appScreen.classList.remove('active');
}

function showApp() {
  authScreen.classList.remove('active');
  appScreen.classList.add('active');
  userNameEl.textContent = state.user.name;
  loadConversations();
}

$('show-register').addEventListener('click', e => {
  e.preventDefault();
  loginForm.classList.remove('active');
  registerForm.classList.add('active');
});

$('show-login').addEventListener('click', e => {
  e.preventDefault();
  registerForm.classList.remove('active');
  loginForm.classList.add('active');
});

loginForm.addEventListener('submit', async e => {
  e.preventDefault();
  const email = $('login-email').value.trim();
  const password = $('login-password').value;

  try {
    const res = await api('/auth/login', 'POST', { email, password });
    setAuth(res.token, res.user);
    showApp();
  } catch (err) {
    $('login-error').textContent = err.message;
  }
});

registerForm.addEventListener('submit', async e => {
  e.preventDefault();
  const name = $('register-name').value.trim();
  const email = $('register-email').value.trim();
  const password = $('register-password').value;

  try {
    const res = await api('/auth/register', 'POST', { email, password, name });
    setAuth(res.token, res.user);
    showApp();
  } catch (err) {
    $('register-error').textContent = err.message;
  }
});

function setAuth(token, user) {
  state.token = token;
  state.user = user;
  localStorage.setItem('token', token);
  localStorage.setItem('user', JSON.stringify(user));
}

$('logout-btn').addEventListener('click', () => {
  state.token = null;
  state.user = null;
  state.currentConversationId = null;
  state.conversations = [];
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  showAuth();
});

// ==================== API HELPER ====================
async function api(path, method = 'GET', body = null) {
  const headers = { 'Content-Type': 'application/json' };
  if (state.token) headers['Authorization'] = `Bearer ${state.token}`;

  const opts = { method, headers };
  if (body) opts.body = JSON.stringify(body);

  const res = await fetch(`${API_URL}${path}`, opts);
  const data = await res.json();

  if (!res.ok) {
    if (res.status === 401) {
      state.token = null;
      state.user = null;
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      showAuth();
    }
    throw new Error(data.error || 'Une erreur est survenue.');
  }

  return data;
}

// ==================== CONVERSATIONS ====================
async function loadConversations() {
  try {
    state.conversations = await api('/conversations');
    renderConversations();
  } catch (err) {
    console.error('Erreur chargement conversations:', err);
  }
}

function renderConversations() {
  const search = $('search-conversations').value.toLowerCase();
  const filtered = state.conversations.filter(c =>
    c.title.toLowerCase().includes(search)
  );

  conversationsList.innerHTML = filtered.map(conv => {
    const icon = getCategoryIcon(conv.category);
    const date = formatDate(conv.updated_at);
    const active = conv.id === state.currentConversationId ? 'active' : '';

    return `
      <div class="conversation-item ${active}" data-id="${conv.id}">
        <i class="fas ${icon} conv-icon"></i>
        <div class="conv-info">
          <div class="conv-title">${escapeHtml(conv.title)}</div>
          <div class="conv-date">${date}</div>
        </div>
        <button class="conv-delete" data-id="${conv.id}" title="Supprimer">
          <i class="fas fa-trash-alt"></i>
        </button>
      </div>
    `;
  }).join('');

  // Click handlers
  conversationsList.querySelectorAll('.conversation-item').forEach(el => {
    el.addEventListener('click', e => {
      if (e.target.closest('.conv-delete')) return;
      openConversation(el.dataset.id);
    });
  });

  conversationsList.querySelectorAll('.conv-delete').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      deleteConversation(btn.dataset.id);
    });
  });
}

async function openConversation(id) {
  try {
    const conv = await api(`/conversations/${id}`);
    state.currentConversationId = id;

    welcomeScreen.classList.add('hidden');
    chatMessages.classList.remove('hidden');
    chatMessages.innerHTML = '';

    conv.messages.forEach(msg => appendMessage(msg.role, msg.content));
    scrollToBottom();
    renderConversations();
    closeSidebar();
  } catch (err) {
    console.error(err);
  }
}

async function deleteConversation(id) {
  try {
    await api(`/conversations/${id}`, 'DELETE');
    state.conversations = state.conversations.filter(c => c.id !== id);

    if (state.currentConversationId === id) {
      state.currentConversationId = null;
      showWelcome();
    }

    renderConversations();
  } catch (err) {
    console.error(err);
  }
}

function showWelcome() {
  state.currentConversationId = null;
  welcomeScreen.classList.remove('hidden');
  chatMessages.classList.add('hidden');
  chatMessages.innerHTML = '';
  renderConversations();
}

// ==================== CHAT ====================
function setupEventListeners() {
  // Send message
  sendBtn.addEventListener('click', sendMessage);

  messageInput.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  });

  // Auto-resize textarea
  messageInput.addEventListener('input', () => {
    messageInput.style.height = 'auto';
    messageInput.style.height = Math.min(messageInput.scrollHeight, 150) + 'px';
    sendBtn.disabled = messageInput.value.trim().length === 0;
  });

  // New chat
  $('new-chat-btn').addEventListener('click', () => {
    showWelcome();
    closeSidebar();
  });

  // Search conversations
  $('search-conversations').addEventListener('input', renderConversations);

  // Category cards
  document.querySelectorAll('.category-card').forEach(card => {
    card.addEventListener('click', () => {
      const prompt = card.dataset.prompt;
      messageInput.value = prompt + ' ';
      messageInput.focus();
      sendBtn.disabled = false;
    });
  });

  // Mobile sidebar
  $('toggle-sidebar').addEventListener('click', toggleSidebar);
}

async function sendMessage() {
  const text = messageInput.value.trim();
  if (!text || state.isLoading) return;

  state.isLoading = true;
  messageInput.value = '';
  messageInput.style.height = 'auto';
  sendBtn.disabled = true;

  // Show chat area
  welcomeScreen.classList.add('hidden');
  chatMessages.classList.remove('hidden');

  // Display user message
  appendMessage('user', text);
  scrollToBottom();

  // Show typing indicator
  const typingEl = showTypingIndicator();

  try {
    const res = await api('/chat/send', 'POST', {
      message: text,
      conversationId: state.currentConversationId
    });

    state.currentConversationId = res.conversationId;

    // Remove typing indicator
    typingEl.remove();

    // Display assistant message
    appendMessage('assistant', res.message.content);
    scrollToBottom();

    // Refresh conversations list
    loadConversations();
  } catch (err) {
    typingEl.remove();
    appendMessage('assistant', `❌ ${err.message}`);
    scrollToBottom();
  } finally {
    state.isLoading = false;
  }
}

function appendMessage(role, content) {
  const div = document.createElement('div');
  div.className = `message ${role}`;

  const icon = role === 'user' ? 'fa-user' : 'fa-balance-scale';
  const name = role === 'user' ? 'Vous' : 'Mon Avocat IA';

  div.innerHTML = `
    <div class="message-avatar">
      <i class="fas ${icon}"></i>
    </div>
    <div class="message-content">
      <div class="role">${name}</div>
      <div class="message-body">${role === 'assistant' ? formatMarkdown(content) : escapeHtml(content)}</div>
    </div>
  `;

  chatMessages.appendChild(div);
}

function showTypingIndicator() {
  const div = document.createElement('div');
  div.className = 'message assistant';
  div.innerHTML = `
    <div class="message-avatar">
      <i class="fas fa-balance-scale"></i>
    </div>
    <div class="message-content">
      <div class="role">Mon Avocat IA</div>
      <div class="message-body">
        <div class="typing-indicator">
          <span></span><span></span><span></span>
        </div>
      </div>
    </div>
  `;
  chatMessages.appendChild(div);
  scrollToBottom();
  return div;
}

function scrollToBottom() {
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

// ==================== SIDEBAR MOBILE ====================
function toggleSidebar() {
  const sidebar = document.querySelector('.sidebar');
  sidebar.classList.toggle('open');

  let overlay = document.querySelector('.sidebar-overlay');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.className = 'sidebar-overlay';
    overlay.addEventListener('click', closeSidebar);
    document.body.appendChild(overlay);
  }
  overlay.classList.toggle('active');
}

function closeSidebar() {
  document.querySelector('.sidebar').classList.remove('open');
  const overlay = document.querySelector('.sidebar-overlay');
  if (overlay) overlay.classList.remove('active');
}

// ==================== HELPERS ====================
function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function formatMarkdown(text) {
  let html = escapeHtml(text);

  // Headers
  html = html.replace(/^### (.+)$/gm, '<h3>$1</h3>');
  html = html.replace(/^## (.+)$/gm, '<h2>$1</h2>');

  // Bold
  html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');

  // Italic
  html = html.replace(/\*(.+?)\*/g, '<em>$1</em>');

  // Inline code
  html = html.replace(/`(.+?)`/g, '<code>$1</code>');

  // Unordered lists
  html = html.replace(/^[•\-\*] (.+)$/gm, '<li>$1</li>');
  html = html.replace(/(<li>.*<\/li>\n?)+/g, '<ul>$&</ul>');

  // Numbered lists
  html = html.replace(/^\d+\. (.+)$/gm, '<li>$1</li>');

  // Line breaks
  html = html.replace(/\n\n/g, '</p><p>');
  html = html.replace(/\n/g, '<br>');

  return `<p>${html}</p>`;
}

function getCategoryIcon(category) {
  const icons = {
    travail: 'fa-briefcase',
    famille: 'fa-home',
    logement: 'fa-building',
    consommation: 'fa-shopping-cart',
    penal: 'fa-gavel',
    administratif: 'fa-landmark',
    affaires: 'fa-store',
    general: 'fa-comments'
  };
  return icons[category] || 'fa-comments';
}

function formatDate(dateStr) {
  const date = new Date(dateStr);
  const now = new Date();
  const diff = now - date;
  const mins = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (mins < 1) return "À l'instant";
  if (mins < 60) return `Il y a ${mins} min`;
  if (hours < 24) return `Il y a ${hours}h`;
  if (days < 7) return `Il y a ${days}j`;
  return date.toLocaleDateString('fr-FR');
}

// ==================== START ====================
init();
