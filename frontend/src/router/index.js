import { createRouter, createWebHistory } from 'vue-router';
import Dashboard from '../views/Dashboard.vue';
import Jobs from '../views/Jobs.vue';
import Applications from '../views/Applications.vue';
import Settings from '../views/Settings.vue';
import Assistant from '../views/Assistant.vue';

const routes = [
  { path: '/', component: Dashboard },
  { path: '/jobs', component: Jobs },
  { path: '/applications', component: Applications },
  { path: '/assistant', component: Assistant },
  { path: '/settings', component: Settings }
];

export default createRouter({
  history: createWebHistory(),
  routes
});
