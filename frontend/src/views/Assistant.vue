<template>
  <div class="h-full flex flex-col">
    <div class="mb-6">
      <h2 class="text-3xl font-bold text-slate-800">Asistente Q&A</h2>
      <p class="text-slate-500 mt-2">Pega aquí las preguntas de los formularios de postulación y Gemini las responderá basándose en tu CV.</p>
    </div>

    <div class="flex-1 flex gap-6 min-h-0">
      <!-- Input Panel -->
      <div class="w-1/2 flex flex-col bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div class="p-4 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
          <h3 class="font-bold text-slate-700">Preguntas del Formulario</h3>
          <button @click="clearQuestions" class="text-sm text-slate-500 hover:text-slate-800">Limpiar</button>
        </div>
        <textarea 
          v-model="questionsText" 
          class="flex-1 p-4 resize-none outline-none focus:ring-2 focus:ring-inset focus:ring-blue-500"
          placeholder="Pega las preguntas aquí. Por ejemplo:
1. Please list your top 3 tools or technologies...
2. Which cloud platforms have you worked with...
3. Briefly describe your most challenging project..."
        ></textarea>
        <div class="p-4 bg-slate-50 border-t border-slate-100">
          <button 
            @click="generateAnswers" 
            :disabled="!questionsText.trim() || loading"
            class="w-full py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium transition-colors disabled:opacity-50 flex justify-center items-center gap-2"
          >
            <span v-if="loading">Analizando CV y generando respuestas...</span>
            <span v-else>✨ Generar Respuestas</span>
          </button>
        </div>
      </div>

      <!-- Output Panel -->
      <div class="w-1/2 flex flex-col bg-slate-900 rounded-xl shadow-sm border border-slate-800 overflow-hidden relative text-slate-300">
        <div class="p-4 bg-slate-950 border-b border-slate-800 flex justify-between items-center">
          <h3 class="font-bold text-white">Respuestas Generadas</h3>
          <button v-if="answersText" @click="copyAnswers" class="text-sm bg-slate-800 hover:bg-slate-700 text-white px-3 py-1 rounded transition-colors">
            📋 Copiar Todo
          </button>
        </div>
        
        <div v-if="loading" class="absolute inset-0 flex items-center justify-center bg-slate-900/80 z-10">
          <div class="flex flex-col items-center">
            <div class="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mb-4"></div>
            <p class="text-blue-400 font-medium animate-pulse">Pensando...</p>
          </div>
        </div>

        <textarea 
          v-model="answersText" 
          readonly
          class="flex-1 p-6 resize-none outline-none bg-transparent font-mono text-sm leading-relaxed"
          placeholder="Tus respuestas aparecerán aquí..."
        ></textarea>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { useToast } from '../composables/useToast';

const { success, error } = useToast();

const questionsText = ref('');
const answersText = ref('');
const loading = ref(false);

const clearQuestions = () => {
  questionsText.value = '';
  answersText.value = '';
};

const copyAnswers = async () => {
  try {
    await navigator.clipboard.writeText(answersText.value);
    success('Respuestas copiadas al portapapeles');
  } catch (e) {
    error('No se pudo copiar al portapapeles');
  }
};

const generateAnswers = async () => {
  if (!questionsText.value.trim()) return;
  
  loading.value = true;
  try {
    const res = await fetch('/api/ai/answer', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ questions: questionsText.value })
    });
    const data = await res.json();
    
    if (!res.ok || data.error) {
      error(data.error || 'Error al generar respuestas');
    } else {
      answersText.value = data.answers;
      success('¡Respuestas generadas exitosamente!');
    }
  } catch (e) {
    error('Error de red al conectar con la API');
  }
  loading.value = false;
};
</script>
