<template>
  <div>
    <h2 class="text-3xl font-bold mb-8 text-slate-800">Dashboard</h2>
    
    <div class="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
      <div class="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
        <div class="text-slate-500 text-sm font-medium mb-1">Ofertas Encontradas</div>
        <div class="text-3xl font-bold text-slate-800">{{ stats.totalJobs || 0 }}</div>
      </div>
      <div class="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
        <div class="text-slate-500 text-sm font-medium mb-1">Match Score Promedio</div>
        <div class="text-3xl font-bold text-blue-600">{{ stats.avgScore || 0 }}%</div>
      </div>
      <div class="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
        <div class="text-slate-500 text-sm font-medium mb-1">Postulaciones Activas</div>
        <div class="text-3xl font-bold text-emerald-600">{{ stats.totalApps || 0 }}</div>
      </div>
    </div>
    
    <div class="bg-white p-6 rounded-xl shadow-sm border border-slate-100 h-64 flex items-center justify-center">
      <div class="text-center">
        <p class="text-slate-500 mb-4">Bienvenido a Job Hunter AI. Ve a Configuración para ingresar tu API Key y CV, luego ve a Explorar Ofertas para empezar.</p>
        <router-link to="/jobs" class="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium">Ir a Buscar Ofertas</router-link>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';

const stats = ref({});

onMounted(async () => {
  try {
    const res = await fetch('/api/jobs/stats');
    if (res.ok) {
      stats.value = await res.json();
    }
  } catch (e) {
    console.error('Error fetching stats:', e);
  }
});
</script>
