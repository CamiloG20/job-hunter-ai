<template>
  <div class="min-h-screen flex">
    <!-- Sidebar -->
    <aside class="w-64 bg-slate-900 text-white flex flex-col">
      <div class="p-6">
        <h1 class="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-emerald-400">
          Job Hunter AI
        </h1>
      </div>
      <nav class="flex-1 px-4 space-y-2">
        <router-link to="/" class="block px-4 py-3 rounded-lg hover:bg-slate-800" active-class="bg-blue-600 hover:bg-blue-700">Dashboard</router-link>
        <router-link to="/jobs" class="block px-4 py-3 rounded-lg hover:bg-slate-800" active-class="bg-blue-600 hover:bg-blue-700">Explorar Ofertas</router-link>
        <router-link to="/applications" class="block px-4 py-3 rounded-lg hover:bg-slate-800" active-class="bg-blue-600 hover:bg-blue-700">Mis Postulaciones</router-link>
        <router-link to="/assistant" class="block px-4 py-3 rounded-lg hover:bg-slate-800" active-class="bg-blue-600 hover:bg-blue-700">Asistente Q&A</router-link>
        <router-link to="/settings" class="block px-4 py-3 rounded-lg hover:bg-slate-800" active-class="bg-blue-600 hover:bg-blue-700">Configuración</router-link>
      </nav>
      <div class="p-4 text-xs text-slate-500 text-center">
        Powered by Gemini & Vue 3
      </div>
    </aside>

    <!-- Main content -->
    <main class="flex-1 p-8 overflow-y-auto h-screen relative">
      <router-view></router-view>
      <ToastNotification />
    </main>
  </div>
</template>

<script setup>
import ToastNotification from './components/ToastNotification.vue';
</script>
