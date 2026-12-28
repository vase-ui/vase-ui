import AvatarGivenAttributes from '../../test/fixtures/AvatarGivenAttributes.vue';
import { testGivenAttributes } from '../../test/givenAttributes';

for (const part of ['Avatar.Root', 'Avatar.Fallback']) {
  testGivenAttributes(part, 'AvatarGivenAttributes', AvatarGivenAttributes, { tag: 'span' });
}
