import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import api from '../api/index.js';

export const useAdminStore = defineStore('admin', () => {
  const token = ref(sessionStorage.getItem('admin_token') || '');
  const pendingRoute = ref('/admin');

  const isAuthenticated = computed(() => !!token.value);

  function login(secret) {
    token.value = secret;
    sessionStorage.setItem('admin_token', secret);
    api.defaults.headers.common['Authorization'] = `Bearer ${secret}`;
  }

  function logout() {
    token.value = '';
    sessionStorage.removeItem('admin_token');
    delete api.defaults.headers.common['Authorization'];
  }

  // Restore auth header on page reload
  if (token.value) {
    api.defaults.headers.common['Authorization'] = `Bearer ${token.value}`;
  }

  return { token, isAuthenticated, pendingRoute, login, logout };
});
