<template>
  <div class="max-w-3xl">
    <h2 class="text-3xl font-bold mb-8 text-slate-800">Configuración</h2>

    <form @submit.prevent="saveSettings" class="space-y-6 bg-white p-8 rounded-xl shadow-sm border border-slate-100">
      
      <div>
        <label class="block text-sm font-medium text-slate-700 mb-2">Gemini API Key</label>
        <input 
          v-model="form.gemini_api_key" 
          type="password" 
          placeholder="AIzaSy..." 
          class="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
        />
        <p class="text-xs text-slate-500 mt-1">Obtén tu API key gratis en aistudio.google.com</p>
      </div>

      <div class="grid grid-cols-2 gap-4">
        <div>
          <label class="block text-sm font-medium text-slate-700 mb-2">Palabras Clave de Búsqueda</label>
          <input 
            v-model="form.search_keywords" 
            type="text" 
            class="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
          />
        </div>
        <div>
          <label class="block text-sm font-medium text-slate-700 mb-2">Ubicación</label>
          <input 
            v-model="form.search_location" 
            type="text" 
            class="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
          />
        </div>
      </div>

      <div>
        <label class="block text-sm font-medium text-slate-700 mb-2">Umbral Modo Auto-Postular (Score Mínimo)</label>
        <div class="flex items-center gap-4">
          <input 
            v-model="form.auto_apply_threshold" 
            type="range" min="0" max="100" step="5"
            class="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer"
          />
          <span class="text-xl font-bold text-slate-700 w-12">{{ form.auto_apply_threshold || 70 }}</span>
        </div>
        <p class="text-xs text-slate-500 mt-1">El Modo Auto-Postular generará cartas automáticamente solo para ofertas con un score igual o mayor a este valor.</p>
      </div>

      <div>
        <label class="block text-sm font-medium text-slate-700 mb-2">Tu CV (Texto Plano)</label>
        <textarea 
          v-model="form.cv_text" 
          rows="12" 
          class="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none font-mono text-sm"
          placeholder="Pega el contenido de tu CV aquí..."
        ></textarea>
        <p class="text-xs text-slate-500 mt-1">El texto de tu CV se usará para calcular el Match Score y redactar las cartas de presentación.</p>
      </div>

      <button type="submit" class="w-full py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium transition-colors">
        Guardar Configuración
      </button>
    </form>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useToast } from '../composables/useToast';

const { success, error } = useToast();

const form = ref({
  gemini_api_key: '',
  search_keywords: '',
  search_location: '',
  cv_text: '',
  auto_apply_threshold: '70'
});
const saved = ref(false);

onMounted(async () => {
  try {
    const res = await fetch('/api/settings');
    const data = await res.json();
    if (data.settings) {
      form.value = { ...data.settings };
      if (form.value.gemini_api_key_set) {
        form.value.gemini_api_key = ''; // don't show the masked key in the input
      }
    }
  } catch (e) {
    error('Error cargando configuración');
  }
});

const saveSettings = async () => {
  try {
    const payload = { ...form.value };

    // Validar formato de la API Key si fue ingresada
    if (payload.gemini_api_key && !payload.gemini_api_key.startsWith('AIzaSy')) {
      error('La API Key de Gemini debe comenzar con "AIzaSy"');
      return;
    }
    if (!payload.gemini_api_key) delete payload.gemini_api_key; // don't overwrite if left blank

    const res = await fetch('/api/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    
    if (res.ok) {
      success('Configuración guardada correctamente');
    } else {
      const data = await res.json().catch(() => ({}));
      error(data.error || 'Error al guardar la configuración');
    }
  } catch (e) {
    error('Error guardando configuración');
  }
};
</script>
