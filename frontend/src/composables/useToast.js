import { ref } from 'vue';

const toasts = ref([]);

export function useToast() {
  const showToast = (message, type = 'info', duration = 3000) => {
    const id = Date.now();
    toasts.value.push({ id, message, type });
    setTimeout(() => {
      removeToast(id);
    }, duration);
  };

  const success = (msg, dur) => showToast(msg, 'success', dur);
  const error = (msg, dur) => showToast(msg, 'error', dur);
  const info = (msg, dur) => showToast(msg, 'info', dur);

  const removeToast = (id) => {
    toasts.value = toasts.value.filter(t => t.id !== id);
  };

  return { toasts, success, error, info, removeToast };
}
