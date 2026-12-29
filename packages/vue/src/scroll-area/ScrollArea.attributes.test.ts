import ScrollAreaGivenAttributes from '../../test/fixtures/ScrollAreaGivenAttributes.vue';
import { testGivenAttributes } from '../../test/givenAttributes';

for (const part of ['Root', 'Viewport', 'Content', 'Scrollbar', 'Thumb', 'Corner']) {
  testGivenAttributes(`ScrollArea.${part}`, 'ScrollAreaGivenAttributes', ScrollAreaGivenAttributes);
}
