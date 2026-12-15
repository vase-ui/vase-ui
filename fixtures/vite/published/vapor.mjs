import { Toggle } from '@vase-ui/vue';
import { createVaporSSRApp, vaporInteropPlugin } from 'vue';
import App from './App.vue';

const vapor = import.meta.env.MODE === 'vapor';
if (!App.__vapor || !!Toggle.__vapor !== vapor) {
  throw new Error('The Vapor host must use the requested Toggle build.');
}
const app = createVaporSSRApp(App);
if (!vapor) app.use(vaporInteropPlugin);
app.mount('#app');
