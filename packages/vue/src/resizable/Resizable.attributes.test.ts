import ResizableGivenAttributes from '../../test/fixtures/ResizableGivenAttributes.vue';
import { testGivenAttributes } from '../../test/givenAttributes';

for (const part of ['Resizable.Root', 'Resizable.Panel']) {
  testGivenAttributes(part, 'ResizableGivenAttributes', ResizableGivenAttributes);
}
testGivenAttributes('Resizable.Handle', 'ResizableGivenAttributes', ResizableGivenAttributes, {
  acts: { noClick: true },
});
