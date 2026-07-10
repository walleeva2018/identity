<template>
  <AppHeader />
  <main class="main-container">
    <RouterView v-slot="{ Component }">
      <Transition name="fade" mode="out-in">
        <component :is="Component" />
      </Transition>
    </RouterView>
  </main>
  <footer class="app-footer">
    <p>গণপ্রজাতন্ত্রী বাংলাদেশ সরকার · Job Application Biometric System · Powered by Gemini AI</p>
  </footer>
</template>

<script setup>
import AppHeader from './components/AppHeader.vue';
</script>

<style>
.fade-enter-active,
.fade-leave-active { transition: opacity 0.2s ease; }
.fade-enter-from,
.fade-leave-to { opacity: 0; }
</style>
