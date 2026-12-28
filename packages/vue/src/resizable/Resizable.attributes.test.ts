import ResizableGivenAttributes from '../../test/fixtures/ResizableGivenAttributes.vue';
import { testGivenAttributes } from '../../test/givenAttributes';

for (const part of ['Resizable.Root', 'Resizable.Panel', 'Resizable.Handle']) {
  testGivenAttributes(part, 'ResizableGivenAttributes', ResizableGivenAttributes);
}
