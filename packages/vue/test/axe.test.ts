import { afterEach, expect, describe, it } from 'vitest';
import { expectNoAxeViolations, screen } from '#test-utils';

describe('expectNoAxeViolations', () => {
  afterEach(() => document.body.replaceChildren());

  it('passes for an element with no violation', async () => {
    document.body.innerHTML = '<button type="button">Press</button>';

    await expectNoAxeViolations(screen.getByRole('button'));
  });

  it('fails for an element with a violation', async () => {
    document.body.innerHTML = '<button type="button"></button>';

    await expect(expectNoAxeViolations(screen.getByRole('button'))).rejects.toThrow(/button-name/);
  });

  it('ignores the report of a rule for an element that `accept` accepts', async () => {
    document.body.innerHTML = '<button type="button" data-testid="accepted"></button>';

    await expectNoAxeViolations(document.body, {
      accept: (rule, element) => rule === 'button-name' && element.matches('[data-testid]'),
    });
  });

  it('fails for another element of a rule that `accept` accepts for one element', async () => {
    document.body.innerHTML =
      '<button type="button" data-testid="accepted"></button><button type="button" class="other"></button>';

    await expect(
      expectNoAxeViolations(document.body, {
        accept: (rule, element) => rule === 'button-name' && element.matches('[data-testid]'),
      }),
    ).rejects.toThrow(
      /^axe found 1 violation\(s\):\n\nbutton-name: [^\n]+\n<button type="button" class="other"><\/button>$/,
    );
  });
});
