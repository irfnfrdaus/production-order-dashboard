<script setup>
import DashboardView from './components/DashboardView.vue';
import LoginForm from './components/LoginForm.vue';
import { useAuthStore } from './stores/auth.js';

const auth = useAuthStore();
</script>

<template>
  <DashboardView v-if="auth.isSignedIn" />
  <LoginForm v-else />
</template>
