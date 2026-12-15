import { Toggle } from '@vase-ui/vue';
import { createSSRApp } from 'vue';
import App from './App.vue';

if (App.__vapor || Toggle.__vapor) throw new Error('The host and Toggle must use the virtual DOM.');
createSSRApp(App).mount('#app');
