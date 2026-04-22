import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_URL } from './constants';

class ApiClient {
  constructor() {
    this.token = null;
  }

  async init() {
    this.token = await AsyncStorage.getItem('token');
  }

  async setAuth(token, user) {
    this.token = token;
    await AsyncStorage.setItem('token', token);
    await AsyncStorage.setItem('user', JSON.stringify(user));
  }

  async clearAuth() {
    this.token = null;
    await AsyncStorage.removeItem('token');
    await AsyncStorage.removeItem('user');
  }

  async getUser() {
    const user = await AsyncStorage.getItem('user');
    return user ? JSON.parse(user) : null;
  }

  async request(path, method = 'GET', body = null) {
    const headers = { 'Content-Type': 'application/json' };
    if (this.token) headers['Authorization'] = `Bearer ${this.token}`;

    const opts = { method, headers };
    if (body) opts.body = JSON.stringify(body);

    const res = await fetch(`${API_URL}${path}`, opts);
    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.error || 'Une erreur est survenue.');
    }

    return data;
  }

  // Auth
  login(email, password) {
    return this.request('/auth/login', 'POST', { email, password });
  }

  register(name, email, password) {
    return this.request('/auth/register', 'POST', { name, email, password });
  }

  // Conversations
  getConversations() {
    return this.request('/conversations');
  }

  getConversation(id) {
    return this.request(`/conversations/${id}`);
  }

  deleteConversation(id) {
    return this.request(`/conversations/${id}`, 'DELETE');
  }

  // Chat
  sendMessage(message, conversationId = null) {
    return this.request('/chat/send', 'POST', { message, conversationId });
  }
}

export default new ApiClient();
