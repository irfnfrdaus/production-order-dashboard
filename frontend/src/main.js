import { createPinia } from 'pinia';
import { createApp } from 'vue';
import { configureClient } from './api/client.js';
import App from './App.vue';
import { useAuthStore } from './stores/auth.js';
import './styles.css';

const app = createApp(App).use(createPinia());

const auth = useAuthStore();
configureClient({ getToken: () => auth.token, onUnauthorized: () => auth.endSession() });

app.mount('#app');
