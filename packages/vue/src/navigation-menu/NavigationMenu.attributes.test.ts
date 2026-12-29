import NavigationMenuGivenAttributes from '../../test/fixtures/NavigationMenuGivenAttributes.vue';
import { testGivenAttributes } from '../../test/givenAttributes';

for (const [part, tag] of [
  ['Root', 'nav'],
  ['List', 'ul'],
  ['Item', 'li'],
  ['Icon', 'span'],
  ['Content', 'div'],
  ['Backdrop', 'div'],
  ['Popup', 'nav'],
  ['Arrow', 'div'],
  ['Viewport', 'div'],
] as const) {
  testGivenAttributes(
    `NavigationMenu.${part}`,
    'NavigationMenuGivenAttributes',
    NavigationMenuGivenAttributes,
    { tag },
  );
}
// In Vapor mode, the style of the tag of `as` comes back with its variables in another order.
testGivenAttributes(
  'NavigationMenu.Positioner',
  'NavigationMenuGivenAttributes',
  NavigationMenuGivenAttributes,
  { notGiven: ['style'] },
);
testGivenAttributes(
  'NavigationMenu.Trigger',
  'NavigationMenuGivenAttributes',
  NavigationMenuGivenAttributes,
  { tag: 'button', acts: {} },
);
testGivenAttributes(
  'NavigationMenu.Link',
  'NavigationMenuGivenAttributes',
  NavigationMenuGivenAttributes,
  { tag: 'a', acts: { neverDisabled: true } },
);
