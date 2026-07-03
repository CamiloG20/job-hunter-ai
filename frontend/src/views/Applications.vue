<template>
  <div>
    <h2 class="text-3xl font-bold mb-8 text-slate-800">Mis Postulaciones</h2>

    <div class="flex gap-4 overflow-x-auto pb-4 h-[calc(100vh-160px)]">
      
      <!-- Columnas Kanban -->
      <div v-for="col in columns" :key="col.id" class="flex-1 min-w-[300px] bg-slate-50 rounded-xl p-4 border border-slate-200 flex flex-col">
        <h3 class="font-bold text-slate-700 mb-4 flex justify-between">
          {{ col.title }}
          <span class="bg-slate-200 text-slate-600 px-2 rounded-full text-sm">{{ getApps(col.id).length }}</span>
        </h3>
        
        <div class="flex-1 overflow-y-auto space-y-3 pr-2">
          <div v-for="app in getApps(col.id)" :key="app.id" class="bg-white p-4 rounded-lg shadow-sm border border-slate-200 cursor-move relative group">
            <h4 class="font-bold text-slate-800 line-clamp-1" :title="app.job_title">{{ app.job_title }}</h4>
            <div class="text-sm text-slate-500 mb-3">{{ app.company }}</div>
            
            <div class="flex gap-2">
              <select v-model="app.status" @change="updateStatus(app)" class="text-xs border border-slate-200 rounded p-1 text-slate-600 bg-slate-50 outline-none w-full">
                <option v-for="c in columns" :key="c.id" :value="c.id">{{ c.title }}</option>
              </select>
            </div>

            <div class="mt-3 pt-3 border-t border-slate-100 flex justify-between items-center">
              <span class="text-[10px] text-slate-400">{{ formatDate(app.applied_at) }}</span>
              <button @click="deleteApp(app.id)" class="text-red-500 hover:bg-red-50 p-1 rounded opacity-0 group-hover:opacity-100 transition-opacity">🗑️</button>
            </div>
          </div>
        </div>
      </div>

    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useToast } from '../composables/useToast';

const { success, error } = useToast();
const apps = ref([]);

const columns = [
  { id: 'applied', title: 'Aplicado' },
  { id: 'in_progress', title: 'En Proceso' },
  { id: 'interview', title: 'Entrevista' },
  { id: 'offer', title: 'Oferta 🎉' },
  { id: 'rejected', title: 'Rechazado' }
];

const getApps = (status) => apps.value.filter(a => a.status === status);

const fetchApps = async () => {
  try {
    const res = await fetch('/api/applications');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    apps.value = data.applications || [];
  } catch (e) {
    error('Error al cargar las postulaciones');
  }
};

const updateStatus = async (app) => {
  try {
    const res = await fetch(`/api/applications/${app.id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: app.status })
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      error(data.error || 'Error al actualizar el estado');
      await fetchApps(); // revert to server state on error
    } else {
      success('Estado actualizado');
    }
  } catch (e) {
    error('Error de red al actualizar el estado');
    await fetchApps();
  }
};

const deleteApp = async (id) => {
  if (!confirm('¿Eliminar esta postulación?')) return;
  try {
    const res = await fetch(`/api/applications/${id}`, { method: 'DELETE' });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      error(data.error || 'Error al eliminar la postulación');
    } else {
      success('Postulación eliminada');
      await fetchApps();
    }
  } catch (e) {
    error('Error de red al eliminar');
  }
};

const formatDate = (iso) => {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString();
};

onMounted(fetchApps);
</script>
