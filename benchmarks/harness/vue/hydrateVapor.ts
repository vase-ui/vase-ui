import { createVaporSSRApp } from 'vue-3.6';
import { start } from '../start.ts';
import { VaporApp } from './vaporApp.ts';

start(() => {
  createVaporSSRApp(VaporApp).mount('#app');
  document.documentElement.dataset.benchHydrated = '';
});
