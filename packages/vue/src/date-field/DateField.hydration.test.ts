import { describe, expect, test } from 'vitest';
import { nextTick } from 'vue';
import DateFieldInField from '../../test/fixtures/DateFieldInField.vue';
import DateTimeFieldsOnServer from '../../test/fixtures/DateTimeFieldsOnServer.vue';
import { allowedMismatchMessages, hydrateInFrame } from '../../test/hydrateInFrame';
import { hydrate, renderOnServer } from '../../test/render';
import { takeReportedMessages } from '../../test/reportedMessages';

const segmentsOf = (root: Element) => [
  ...root.querySelectorAll<HTMLInputElement>('[role="spinbutton"]'),
];
const layoutOf = (root: Element) =>
  [...root.querySelectorAll('[role="group"] > div > *')].map((element) =>
    element.localName === 'input'
      ? `${element.getAttribute('data-type')} ${element.getAttribute('aria-label')}`
      : JSON.stringify(element.textContent),
  );

describe('server render and hydration', () => {
  // A server renders a part before the `setup` of the parts after it, so the root defers its render.
  test('the server HTML of a field names the group with the label and the description of the Field', async () => {
    const root = await renderOnServer('DateFieldInField', { field: {} });
    const group = root.querySelector('[role="group"]')!;
    expect(group).toHaveAttribute('aria-labelledby', root.querySelector('label')!.id);
    expect(group).toHaveAttribute('aria-describedby', 'description');
  });

  test('the server HTML of an invalid field gives each segment the ids of the group, and the hydration keeps them', async () => {
    const props = { field: { invalid: true } };
    const root = await renderOnServer('DateFieldInField', props);
    const ids = () =>
      [root.querySelector('[role="group"]')!, ...segmentsOf(root)].map((element) =>
        element.getAttribute('aria-describedby'),
      );
    expect(ids()).toEqual(Array.from({ length: 4 }, () => 'description error'));
    hydrate(DateFieldInField, props, root);
    await nextTick();
    expect(ids()).toEqual(Array.from({ length: 4 }, () => 'description error'));
  });

  test('the server HTML has each segment with its text and attributes, each literal and the form input; the hydration keeps each element', async () => {
    const props = { family: 'date', value: '2026-11-14', name: 'when' };
    const root = await renderOnServer('DateTimeFieldsOnServer', props);
    const segments = segmentsOf(root);
    expect(segments.map((segment) => segment.getAttribute('value'))).toEqual(['11', '14', '2026']);
    expect(segments[0]).toHaveAttribute('id', 'when');
    expect(segments[0]).toHaveAttribute('aria-valuetext', 'November');
    expect(root.querySelector('input[aria-hidden]')).toHaveAttribute('value', '2026-11-14');
    // A native label names the group only after the mount.
    expect(root.querySelector('[role="group"]')).not.toHaveAttribute('aria-labelledby');
    hydrate(DateTimeFieldsOnServer, props, root);
    await nextTick();
    expect(segmentsOf(root)).toEqual(segments);
    await nextTick();
    expect(root.querySelector('[role="group"]')).toHaveAttribute('aria-labelledby', 'when-label');
  });

  // Node can have other `Intl` data than the browser. The server here renders `de-DE`, and the
  // browser `en-US`: another order and another literal text, with the same count.
  test('a server with another order and text: the segments and literals of the browser after the mount, with no message', async () => {
    const root = await renderOnServer('DateTimeFieldsOnServer', {
      family: 'date',
      value: '2026-11-14',
      locale: 'de-DE',
    });
    expect(layoutOf(root)).toEqual(['day Tag', '"."', 'month Monat', '"."', 'year Jahr']);
    hydrate(DateTimeFieldsOnServer, { family: 'date', value: '2026-11-14', locale: 'en-US' }, root);
    await nextTick();
    expect(layoutOf(root)).toEqual(['month month', '"/"', 'day day', '"/"', 'year year']);
    expect(segmentsOf(root).map((segment) => segment.value)).toEqual(['11', '14', '2026']);
    expect(segmentsOf(root)[0]).toHaveAttribute('id', 'when');
    expect(segmentsOf(root)[1]).not.toHaveAttribute('id');
    expect(segmentsOf(root)[0]).toHaveAttribute('aria-valuetext', 'November');
    expect(takeReportedMessages()).toEqual([]);
  });

  // The server renders `de-DE` with a 24-hour cycle, and the browser `ja-JP` with a 12-hour cycle.
  // The browser has one more segment, and a literal where the server had the zone name.
  test('a server with another count of items: the layout of the browser', async () => {
    const value = '2026-11-14T15:04[America/New_York]';
    const root = await renderOnServer('DateTimeFieldsOnServer', {
      family: 'date',
      value,
      locale: 'de-DE',
      hourCycle: 24,
    });
    expect(segmentsOf(root)).toHaveLength(5);
    const hydrated = await hydrateInFrame(
      'DateTimeFieldsOnServer',
      { family: 'date', value, locale: 'ja-JP', hourCycle: 12 },
      root,
    );
    expect(layoutOf(hydrated)).toEqual([
      'year 年',
      '"/"',
      'month 月',
      '"/"',
      'day 日',
      '" "',
      'dayPeriod 午前/午後',
      'hour 時',
      '":"',
      'minute 分',
      '" "',
      '"GMT-5"',
    ]);
    const spans = [...hydrated.querySelectorAll('[role="group"] span')];
    expect(spans.map((span) => span.getAttribute('aria-hidden'))).toEqual([
      ...Array.from({ length: 5 }, () => 'true'),
      null,
    ]);
    expect(spans.at(-2)).toHaveAttribute('data-type', 'literal');
    expect(takeReportedMessages()).toEqual(allowedMismatchMessages);
  });
});
