<script setup>
import { reactive, ref } from 'vue';
import { useAuthStore } from '../stores/auth.js';
import FormField from './FormField.vue';

const auth = useAuthStore();
const credentials = reactive({ username: '', password: '' });
const error = ref('');
const submitting = ref(false);

async function submit() {
  if (submitting.value) return;
  submitting.value = true;
  error.value = '';
  try {
    await auth.signIn(credentials);
  } catch (err) {
    error.value = err.message;
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <main class="login">
    <form class="panel" @submit.prevent="submit">
      <h1>Production orders</h1>
      <p v-if="error || auth.notice" class="alert" role="alert">{{ error || auth.notice }}</p>
      <FormField
        id="username"
        v-model="credentials.username"
        label="Username"
        autocomplete="username"
        required
      />
      <FormField
        id="password"
        v-model="credentials.password"
        label="Password"
        type="password"
        autocomplete="current-password"
        required
      />
      <button class="primary" type="submit" :aria-disabled="submitting">
        {{ submitting ? 'Signing in…' : 'Sign in' }}
      </button>
    </form>
  </main>
</template>
