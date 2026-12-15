import { Toggle } from '@vase-ui/vue';
import { Toggle as FamilyToggle } from '@vase-ui/vue/toggle';
import { createVaporApp, createVaporSSRApp, vaporInteropPlugin, version } from 'vue';
import { heroes } from './heroes.ts';
import Prehydration from './Prehydration.vue';

const vapor = import.meta.env.MODE === 'vapor';
if (Toggle !== FamilyToggle || !!Toggle.__vapor !== vapor) {
  throw new Error('The barrel and the family must give the same part in the requested mode.');
}

export { version };
export function mount(name, hydrate) {
  const component =
    name === 'prehydration' ? Prehydration : heroes.find((hero) => hero.name === name).component;
  if (!component.__vapor) throw new Error(`${name} must compile as a Vapor component.`);
  const app = hydrate ? createVaporSSRApp(component) : createVaporApp(component);
  if (!vapor) app.use(vaporInteropPlugin);
  app.mount('#app');
  return () => app.unmount();
}
