<template>
  <div>
    <!-- Header -->
    <div class="flex justify-between items-center mb-6">
      <h2 class="text-3xl font-bold text-slate-800">Explorar Ofertas</h2>
      <div class="flex gap-3">
        <button @click="searchJobs" :disabled="loading || autoApplyLoading" class="px-6 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 font-medium flex items-center gap-2 disabled:opacity-50">
          <span v-if="loading">Buscando...</span>
          <span v-else>🔍 Buscar Nuevas</span>
        </button>
        <button @click="autoApply" :disabled="loading || autoApplyLoading" class="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium flex items-center gap-2 disabled:opacity-50 shadow-sm shadow-blue-600/30">
          <span v-if="autoApplyLoading">Auto-Postulando...</span>
          <span v-else>⚡ Auto-Postular</span>
        </button>
      </div>
    </div>

    <!-- Filtros por región -->
    <div class="flex gap-2 mb-6 flex-wrap">
      <button
        v-for="tab in regionTabs"
        :key="tab.id"
        @click="activeRegion = tab.id"
        class="flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all duration-200 border"
        :class="activeRegion === tab.id
          ? 'bg-slate-900 text-white border-slate-900 shadow-md'
          : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400 hover:bg-slate-50'"
      >
        <span>{{ tab.emoji }}</span>
        <span>{{ tab.label }}</span>
        <span
          class="text-xs rounded-full px-2 py-0.5 font-bold"
          :class="activeRegion === tab.id ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'"
        >{{ getCountByRegion(tab.id) }}</span>
      </button>
    </div>

    <!-- Sin resultados -->
    <div v-if="jobs.length === 0 && !loading" class="text-slate-500 py-8 text-center">
      No hay ofertas. Haz clic en "Buscar Nuevas Ofertas" para empezar.
    </div>
    <div v-else-if="filteredJobs.length === 0 && !loading" class="py-12 text-center text-slate-400">
      <div class="text-4xl mb-3">🔍</div>
      <p class="font-medium">No hay ofertas en esta región todavía.</p>
      <p class="text-sm mt-1">Prueba buscar nuevas ofertas o cambia de categoría.</p>
    </div>

    <!-- Grid de ofertas -->
    <div class="grid grid-cols-1 xl:grid-cols-2 gap-6">
      <div v-for="job in filteredJobs" :key="job.id" class="bg-white p-6 rounded-xl shadow-sm border border-slate-200 hover:shadow-md transition-shadow flex flex-col h-full">
        <div class="flex justify-between items-start mb-4">
          <div class="flex-1 mr-4">
            <h3 class="text-xl font-bold text-slate-800 mb-1">{{ job.title }}</h3>
            <div class="text-slate-500 font-medium">{{ job.company }} &bull; {{ job.location }}</div>
            <div class="flex gap-2 mt-2 flex-wrap">
              <!-- Badge de fuente con color por plataforma -->
              <span
                class="px-2 py-1 text-xs rounded font-medium"
                :class="sourceBadgeClass(job.source)"
              >{{ job.source }}</span>
              <span v-if="job.modality" class="px-2 py-1 bg-blue-50 text-xs rounded text-blue-600 font-medium">{{ job.modality }}</span>
              <span v-if="job.salary" class="px-2 py-1 bg-emerald-50 text-xs rounded text-emerald-600 font-medium">{{ job.salary }}</span>
              <!-- Badge de región -->
              <span
                class="px-2 py-1 text-xs rounded font-medium"
                :class="regionBadgeClass(classifyRegion(job.location))"
              >{{ regionLabel(classifyRegion(job.location)) }}</span>
            </div>
          </div>
          
          <div class="flex flex-col items-center shrink-0">
            <div class="relative w-16 h-16 flex items-center justify-center">
              <svg class="transform -rotate-90 w-16 h-16" viewBox="0 0 36 36">
                <path
                  class="text-slate-100"
                  stroke-width="3"
                  stroke="currentColor"
                  fill="none"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                />
                <path
                  :class="getScoreStrokeClass(job.match_score)"
                  stroke-width="3"
                  :stroke-dasharray="`${job.match_score}, 100`"
                  stroke="currentColor"
                  fill="none"
                  stroke-linecap="round"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                />
              </svg>
              <span class="absolute text-lg font-bold" :class="getScoreTextClass(job.match_score)">{{ job.match_score }}</span>
            </div>
            <span class="text-[10px] uppercase font-bold text-slate-400 mt-1 tracking-wider">Match</span>
          </div>
        </div>

        <div class="flex-1">
          <p class="text-sm text-slate-700 bg-slate-50 p-3 rounded-lg border border-slate-100 mb-4 h-20 overflow-y-auto italic">
            "{{ job.match_reason }}"
          </p>
          <p class="text-sm text-slate-600 line-clamp-3 mb-4">
            {{ job.description }}
          </p>
        </div>

        <div class="pt-4 border-t border-slate-100 flex justify-between items-center mt-auto">
          <a :href="job.url" target="_blank" class="text-blue-600 hover:text-blue-800 text-sm font-medium">Ver oferta original ↗</a>
          <button @click="generateCoverLetter(job)" class="px-4 py-2 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-lg text-sm font-medium transition-colors">
            ✨ Generar Carta
          </button>
        </div>
      </div>
    </div>

    <!-- Modal de Carta -->
    <div v-if="selectedJob" class="fixed inset-0 bg-slate-900/50 flex items-center justify-center p-4 z-50">
      <div class="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-xl flex flex-col max-h-[90vh]">
        <div class="flex justify-between items-center mb-6">
          <h3 class="text-xl font-bold">Carta para {{ selectedJob.company }}</h3>
          <button @click="selectedJob = null" class="text-slate-400 hover:text-slate-600">✕</button>
        </div>
        
        <div v-if="generatingLetter" class="flex-1 flex items-center justify-center py-12">
          <p class="text-slate-500 animate-pulse">Redactando carta con Gemini AI...</p>
        </div>
        
        <div v-else class="flex-1 flex flex-col">
          <textarea v-model="currentLetter" class="flex-1 w-full p-4 border border-slate-200 rounded-lg outline-none focus:border-blue-500 resize-none min-h-[300px] mb-4"></textarea>
          
          <div class="flex justify-end gap-3">
            <button @click="copyToClipboard" class="px-4 py-2 border border-slate-200 rounded-lg hover:bg-slate-50">📋 Copiar</button>
            <button @click="saveApplication" :disabled="savingApp" class="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium disabled:opacity-50">
              {{ savingApp ? 'Guardando...' : 'Marcar como Aplicado' }}
            </button>
          </div>
        </div>
      </div>
    </div>
    <!-- Modal de Resultados de Auto-Postulación -->
    <div v-if="autoApplyResult" class="fixed inset-0 bg-slate-900/50 flex items-center justify-center p-4 z-50">
      <div class="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-xl flex flex-col max-h-[90vh]">
        <div class="flex justify-between items-center mb-6">
          <h3 class="text-xl font-bold">Resultados Auto-Postular</h3>
          <button @click="autoApplyResult = null" class="text-slate-400 hover:text-slate-600">✕</button>
        </div>
        
        <div class="flex-1 overflow-y-auto">
          <div class="grid grid-cols-3 gap-4 mb-6">
            <div class="bg-slate-50 p-4 rounded-xl text-center border border-slate-100">
              <div class="text-2xl font-black text-slate-800">{{ autoApplyResult.totalFound }}</div>
              <div class="text-xs text-slate-500 uppercase font-bold tracking-wider mt-1">Encontradas</div>
            </div>
            <div class="bg-blue-50 p-4 rounded-xl text-center border border-blue-100">
              <div class="text-2xl font-black text-blue-700">≥ {{ autoApplyResult.threshold }}</div>
              <div class="text-xs text-blue-600 uppercase font-bold tracking-wider mt-1">Umbral</div>
            </div>
            <div class="bg-emerald-50 p-4 rounded-xl text-center border border-emerald-100">
              <div class="text-2xl font-black text-emerald-600">{{ autoApplyResult.autoApplied }}</div>
              <div class="text-xs text-emerald-700 uppercase font-bold tracking-wider mt-1">Aplicadas</div>
            </div>
          </div>

          <div v-if="autoApplyResult.applied.length > 0">
            <h4 class="font-bold text-slate-800 mb-3 flex items-center gap-2">✅ Aplicaciones Guardadas</h4>
            <div class="space-y-3">
              <div v-for="app in autoApplyResult.applied" :key="app.id" class="p-3 bg-white border border-slate-200 rounded-lg flex justify-between items-center">
                <div>
                  <div class="font-medium text-slate-800">{{ app.job_title }}</div>
                  <div class="text-sm text-slate-500">{{ app.company }}</div>
                </div>
                <div class="flex items-center gap-3">
                  <span class="px-2 py-1 bg-emerald-50 text-emerald-700 text-xs font-bold rounded-md border border-emerald-100">Score: {{ app.match_score }}</span>
                  <a :href="app.url" target="_blank" class="text-blue-600 hover:text-blue-800 text-sm font-medium">Ver ↗</a>
                </div>
              </div>
            </div>
          </div>
          <div v-else class="text-center py-8 text-slate-500">
            Ninguna oferta superó el umbral configurado ({{ autoApplyResult.threshold }}) o ya aplicaste a todas las que lo superan.
          </div>
        </div>
        
        <div class="flex justify-end gap-3 mt-6 pt-4 border-t border-slate-100">
          <button @click="autoApplyResult = null" class="px-6 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 font-medium">Cerrar</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { useToast } from '../composables/useToast';

const { success, error } = useToast();

const jobs = ref([]);
const loading = ref(false);
const autoApplyLoading = ref(false);
const autoApplyResult = ref(null);
const selectedJob = ref(null);
const currentLetter = ref('');
const generatingLetter = ref(false);
const savingApp = ref(false);
const activeRegion = ref('all');

// ── Clasificación geográfica ────────────────────────────────────────────────

const ECUADOR_KEYWORDS = [
  'ecuador', 'quito', 'pichincha', 'guayaquil', 'cuenca', 'loja',
  'ambato', 'manta', 'esmeraldas', 'sto. domingo', 'santo domingo'
];

const LATAM_KEYWORDS = [
  'colombia', 'mexico', 'méxico', 'argentina', 'peru', 'perú', 'chile',
  'bolivia', 'venezuela', 'uruguay', 'paraguay', 'panama', 'panamá',
  'costa rica', 'guatemala', 'honduras', 'el salvador', 'nicaragua',
  'dominicana', 'cuba', 'brasil', 'brazil', 'latam', 'latinoamérica',
  'latin america', 'bogotá', 'bogota', 'lima', 'santiago', 'buenos aires',
  'medellín', 'medellin', 'montevideo', 'caracas', 'asunción', 'la paz',
  'remoto' // remoto en GetOnBoard/Torre generalmente significa LATAM
];

function classifyRegion(location) {
  if (!location) return 'latam';
  const loc = location.toLowerCase();
  if (ECUADOR_KEYWORDS.some(k => loc.includes(k))) return 'ecuador';
  if (LATAM_KEYWORDS.some(k => loc.includes(k))) return 'latam';
  return 'global';
}

const regionTabs = [
  { id: 'all',     emoji: '📋', label: 'Todas' },
  { id: 'ecuador', emoji: '🇪🇨', label: 'Ecuador / Quito' },
  { id: 'latam',   emoji: '🌎', label: 'Latinoamérica' },
  { id: 'global',  emoji: '🌍', label: 'Internacional' },
];

function getCountByRegion(regionId) {
  if (regionId === 'all') return jobs.value.length;
  return jobs.value.filter(j => classifyRegion(j.location) === regionId).length;
}

const filteredJobs = computed(() => {
  if (activeRegion.value === 'all') return jobs.value;
  return jobs.value.filter(j => classifyRegion(j.location) === activeRegion.value);
});

function regionLabel(region) {
  return { ecuador: '🇪🇨 Ecuador', latam: '🌎 LATAM', global: '🌍 Internacional' }[region] || '';
}

function regionBadgeClass(region) {
  return {
    ecuador: 'bg-yellow-50 text-yellow-700',
    latam:   'bg-green-50 text-green-700',
    global:  'bg-purple-50 text-purple-700',
  }[region] || 'bg-slate-100 text-slate-500';
}

function sourceBadgeClass(source) {
  if (!source) return 'bg-slate-100 text-slate-600';
  const s = source.toLowerCase();
  if (s.includes('linkedin'))     return 'bg-blue-700 text-white';
  if (s.includes('getonboard'))   return 'bg-teal-50 text-teal-700';
  if (s.includes('torre'))        return 'bg-indigo-50 text-indigo-700';
  if (s.includes('computrabajo')) return 'bg-orange-50 text-orange-700';
  return 'bg-slate-100 text-slate-600';
}

// ── Score helpers ───────────────────────────────────────────────────────────

const getScoreStrokeClass = (score) => {
  if (score >= 80) return 'text-emerald-500';
  if (score >= 50) return 'text-amber-500';
  if (score > 0) return 'text-red-500';
  return 'text-slate-200';
};

const getScoreTextClass = (score) => {
  if (score >= 80) return 'text-emerald-600';
  if (score >= 50) return 'text-amber-600';
  if (score > 0) return 'text-red-600';
  return 'text-slate-400';
};

// ── API calls ───────────────────────────────────────────────────────────────

const fetchJobs = async () => {
  try {
    const res = await fetch('/api/jobs');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    jobs.value = data.jobs;
  } catch (e) {
    error('Error al cargar las ofertas');
  }
};

const searchJobs = async () => {
  loading.value = true;
  try {
    const res = await fetch('/api/jobs/search', { method: 'POST' });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      error(data.error || `Error del servidor (${res.status})`);
    } else {
      await fetchJobs();
      success('¡Búsqueda completada!');
    }
  } catch (e) {
    error('Error de red al buscar ofertas');
  }
  loading.value = false;
};

const autoApply = async () => {
  autoApplyLoading.value = true;
  autoApplyResult.value = null;
  try {
    const res = await fetch('/api/jobs/search-and-apply', { method: 'POST' });
    const data = await res.json();
    if (!res.ok) {
      error(data.error || `Error del servidor (${res.status})`);
    } else {
      await fetchJobs();
      autoApplyResult.value = data;
      if (data.autoApplied > 0) {
        success(`¡${data.autoApplied} aplicaciones generadas con éxito!`);
      } else {
        success('Búsqueda completada, pero ninguna superó el umbral.');
      }
    }
  } catch (e) {
    error('Error de red al auto-postular');
  }
  autoApplyLoading.value = false;
};

const generateCoverLetter = async (job) => {
  selectedJob.value = job;
  generatingLetter.value = true;
  currentLetter.value = '';
  try {
    const res = await fetch('/api/cover-letter/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jobId: job.id })
    });
    const data = await res.json();
    if (!res.ok || data.error) {
      error(data.error || 'Error generando carta');
      selectedJob.value = null;
    } else {
      currentLetter.value = data.letter;
    }
  } catch (e) {
    error('Error de red al generar carta');
    selectedJob.value = null;
  }
  generatingLetter.value = false;
};

const copyToClipboard = async () => {
  try {
    await navigator.clipboard.writeText(currentLetter.value);
    success('Carta copiada al portapapeles');
  } catch (e) {
    error('No se pudo copiar al portapapeles');
  }
};

const saveApplication = async () => {
  savingApp.value = true;
  try {
    const res = await fetch('/api/applications', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        job_id: selectedJob.value.id,
        job_title: selectedJob.value.title,
        company: selectedJob.value.company,
        job_url: selectedJob.value.url,
        cover_letter: currentLetter.value
      })
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      error(data.error || 'Error al guardar la postulación');
    } else {
      success('Aplicación guardada en Mis Postulaciones');
      selectedJob.value = null;
    }
  } catch (e) {
    error('Error de red al guardar la postulación');
  }
  savingApp.value = false;
};

onMounted(fetchJobs);
</script>
