import { getNumberFormat } from '../common/formatNumber';

/** The text of a number in a locale and a format, and the number of a text. */
export interface NumberText {
  /** The text of the value: empty for `null`. */
  format(value: number | null): string;
  /** The number of the text: `null` for an empty text, and `undefined` when it is not a number. */
  parse(text: string): number | null | undefined;
  /**
   * Each character of the text is one that the input accepts. Minus signs and the parentheses of
   * an accounting format count only with `negative`.
   */
  accepts(text: string, negative: boolean): boolean;
  /** The text has a decimal separator, a sign, a percent sign, a currency or a unit twice. */
  hasDuplicates(text: string): boolean;
  /** The number as the format rounds it, when the format has a rounding option. */
  round(value: number): number;
}

// The characters that a user can type for each sign that the parser reads. `_` is a group sign and
// `٫` is a decimal sign in each locale. `.` and `,` are one or the other.
const signForms = {
  '-': '-−－‒–—﹣',
  '+': '+＋﹢',
  '%': '%٪％﹪',
  '‰': '‰؉',
  '.': '.．',
  ',': ',，',
  '٫': '٫',
  _: '٬',
};
// The digits from 0 to 9 that a user can type in each locale. Han has two forms of zero.
const digitForms = [
  '0123456789',
  '٠١٢٣٤٥٦٧٨٩',
  '۰۱۲۳۴۵۶۷۸۹',
  '０１２３４５６７８９',
  '〇一二三四五六七八九',
  '零',
];
const roundingOptions = [
  'minimumFractionDigits',
  'maximumFractionDigits',
  'minimumSignificantDigits',
  'maximumSignificantDigits',
  'roundingIncrement',
  'roundingMode',
  'roundingPriority',
] as const;
// Labels change with the plural form (`1 foot`, `2 feet`; `7 n-acra` in ga; `1,02 eura` in bs).
const samples = [0, 1, 2, 3, 5, 6, 7, 11, 21, 100, 0.02, 1.01, 1.5, 1.49, 1e6, 1234567.8];

const controls = /\p{Cf}/gu;
const groupsOfThree = /^\d{1,3}([.,_])(?:\d{3}\1)*\d{3}$/;

/** The text with no control characters. A run of spaces counts as its first one. */
const clean = (text: string) => text.replace(controls, '').replace(/(\s)\s+/g, '$1');

export function createNumberText(
  locale: Intl.LocalesArgument,
  options: Intl.NumberFormatOptions = {},
): NumberText {
  const formatter = getNumberFormat(locale, options);
  const { characters, labelPattern, groupSigns, simplify, parse } = createParser(locale, options);

  const accepted = new Set<string>();
  const negativeOnly = new Set<string>();
  for (const [character, sign] of characters) {
    if (sign === '-') negativeOnly.add(character);
    else if (!'%‰'.includes(sign) || options.style === 'percent') accepted.add(character);
  }
  const isAccepted = (character: string) => accepted.has(character) || /\p{Zs}/u.test(character);
  // The suffix of a compact format, such as `K`, is not text that a user types.
  const partsOf = (value: number) =>
    formatter.formatToParts(value).filter((part) => part.type !== 'compact');
  for (const { type, value } of samples.flatMap(partsOf)) {
    for (const character of value) {
      accepted.add(character);
      // A minus sign that the format writes in an exponent is text for each range.
      if (type === 'exponentMinusSign') negativeOnly.delete(character);
    }
  }
  for (const { value } of partsOf(-1234567.8)) {
    for (const character of value) if (!isAccepted(character)) negativeOnly.add(character);
  }

  return {
    format: (value) => (value === null ? '' : formatter.format(value)),
    parse,
    accepts: (text, negative) =>
      Array.from(text.replace(controls, '')).every((character) =>
        negativeOnly.has(character) ? negative : isAccepted(character),
      ),
    hasDuplicates(text) {
      const rest = clean(text);
      const simple = simplify(rest);
      const labels = Array.from(rest.matchAll(labelPattern), ([label]) => label);
      return (
        ['.', ',', '٫'].some((sign) => !groupSigns.has(sign) && simple.split(sign).length > 2) ||
        // The sign of an exponent, such as `1E-3`, is not the sign of the number.
        /[+-].*[+-]/.test(simple.replace(/[eE][+-]/g, '')) ||
        /[%‰].*[%‰]/.test(simple) ||
        new Set(labels).size < labels.length
      );
    },
    round: createRounding(options),
  };
}

/** The signs of a format, and the shape of its groups, also when the format writes no group. */
function separatorsOf(
  locale: Intl.LocalesArgument,
  { style, currency, unit, numberingSystem }: Intl.NumberFormatOptions,
) {
  const parts = getNumberFormat(locale, {
    style,
    currency,
    unit,
    numberingSystem,
    minimumFractionDigits: 1,
    useGrouping: true,
  }).formatToParts(1234567.8);
  const valuesOf = (type: string) =>
    parts.filter((part) => part.type === type).map((part) => part.value);
  const [group = ''] = valuesOf('group');
  const [decimal = '.'] = valuesOf('decimal');
  // Some locales have groups of two digits (`12,34,567.8` in en-IN, `1 23 45 67,8` in tok).
  const sizes = valuesOf('integer').map((digits) => Array.from(digits).length);
  const [size = 3, ...others] = sizes.slice(1);
  const last = others.at(-1) ?? size;
  const shape = new RegExp(`^\\d{1,${size}}([.,_])(?:\\d{${size}}\\1)*\\d{${last}}$`);
  return { group, decimal, shape };
}

/** Reads the number of a text that a user typed or pasted, in the locale and the format. */
function createParser(locale: Intl.LocalesArgument, options: Intl.NumberFormatOptions) {
  const formatter = getNumberFormat(locale, options);
  const { minimumIntegerDigits, numberingSystem, style, useGrouping } = formatter.resolvedOptions();
  const own = separatorsOf(locale, options);
  const separators = [own];

  // Each character that a user can type in a number, with the one that the parser reads.
  const characters = new Map<string, string>();
  for (const [sign, forms] of Object.entries(signForms)) {
    for (const form of forms) characters.set(form, sign);
  }
  const addDigits = (digits: string[]) =>
    digits.forEach((digit, value) => characters.set(digit, String(value)));
  for (const digits of digitForms) addDigits(Array.from(digits));
  // A currency can have other separators than a number of its locale (`€1,234.5` and `1.234,5` in
  // en-BE), and a numbering system other ones than the usual digits. A user can paste each text.
  for (const system of [numberingSystem, undefined, 'latn']) {
    separators.push(separatorsOf(locale, { numberingSystem: system }));
    const digits = getNumberFormat(locale, { numberingSystem: system, useGrouping: false })
      .formatToParts(9876543210)
      .find((part) => part.type === 'integer');
    addDigits(Array.from(digits?.value ?? '').reverse());
  }
  for (const { group, decimal } of separators) {
    // Some environments group with an ASCII apostrophe, and others with a curly one.
    for (const form of /['’]/.test(group) ? "'’" : group) {
      if (!characters.has(form)) characters.set(form, '_');
    }
    if (!characters.has(decimal)) characters.set(decimal, '٫');
  }
  const toSimple = (text: string) =>
    Array.from(text, (character) => characters.get(character) ?? character).join('');

  const decimalSign = toSimple(own.decimal);
  const groupSigns = new Set(separators.map(({ group }) => toSimple(group)));
  groupSigns.delete(decimalSign);
  // The group sign that the format writes, so that a text with a digit less still has it.
  const writtenGroup = useGrouping ? toSimple(own.group) : '';

  const parts = samples.flatMap((value) => formatter.formatToParts(value));
  const exponentSeparator = parts.find((part) => part.type === 'exponentSeparator')?.value ?? 'E';
  // The longest first, so that a short label (`g`) does not cut into a longer one (`grame` in ak).
  const labels = parts
    .filter((part) => part.type === 'currency' || part.type === 'unit')
    .map((part) => clean(part.value))
    .filter((label, index, all) => label !== '' && all.indexOf(label) === index)
    .sort((a, b) => b.length - a.length)
    .map((label) => label.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&'));
  const anyLabel = labels.join('|') || '(?!)';
  // A label between two digits stays: `12€50` is not 1250, and the `$` of `12$50` can be a sign.
  const labelPattern = new RegExp(
    `(?<!\\p{Nd}\\s?)(?:${anyLabel})|(?:${anyLabel})(?!\\s?\\p{Nd})`,
    'gu',
  );

  /** The text with one form of each digit and sign, with `e` before an exponent and no label. */
  const simplify = (text: string) =>
    toSimple(text.replace(labelPattern, '')).replaceAll(toSimple(exponentSeparator), 'e');

  const shapes = [groupsOfThree, ...separators.map(({ shape }) => shape)];
  /** The signs of the digits are group signs: the one that the format writes, or one at each group. */
  const isGrouped = (digits: string) =>
    /^\d*$/.test(digits.replaceAll(writtenGroup, '')) || shapes.some((shape) => shape.test(digits));

  /** The only sign of `digits` is a group sign, and not a decimal sign. */
  function isLoneGroup(digits: string, sign: string) {
    // A number below 1 has no groups (`0.5`, `.5`), except in a format that fills up the integer
    // (`0,005`). A deletion can leave a group with no digit before it (`,234`).
    if (/^0[.,]/.test(digits) && minimumIntegerDigits < 4) return false;
    if (/^[.,](?!\d{3}$)/.test(digits)) return false;
    if (sign === writtenGroup) return true;
    // A dot in a plain number (`1.234`) is the decimal sign of a number that a program wrote.
    return groupSigns.has(sign) && (sign !== '.' || style !== 'decimal');
  }

  /** The digits with a dot as the decimal sign and no group signs. */
  function toDecimal(digits: string): string | undefined {
    const [, head = '', sign, end = ''] = /^(.*)([.,٫])([\d_]*)$/.exec(digits) ?? [];
    const fraction = end.replaceAll('_', '');
    const whole = `${head}${sign}${fraction}`;
    const isLone = /^\d*$/.test(head);
    if (!sign || (isGrouped(whole) && (!isLone || isLoneGroup(whole, sign)))) {
      return isGrouped(digits) ? digits.replace(/\D/g, '') : undefined;
    }
    if (isGrouped(head)) return `${head.replace(/\D/g, '')}.${fraction}`;
    // A sign at the end has no meaning (`12,50.`).
    return fraction === '' ? toDecimal(head) : undefined;
  }

  function parse(text: string): number | null | undefined {
    const input = clean(text).trim();
    if (input === '') return null;
    const simple = simplify(input);
    // A space between two digits is a group sign in each locale.
    const unscaled = simple.replace(/[%‰]/g, '').replace(/(?<=\d)\p{Zs}(?=\d)/gu, '_');
    const match = /([\d.,٫](?:[\d.,٫_]*[\d.,٫])?)(?:[eE]([+-]?\d+))?/.exec(unscaled);
    if (!match) return undefined;
    const [number, digits = '', exponent = '0'] = match;
    const before = unscaled.slice(0, match.index).replace(/[\s_]/g, '');
    const after = unscaled.slice(match.index + number.length);
    // An accounting format writes a negative number in parentheses. The first one is enough.
    const opening = options.currencySign === 'accounting' ? /^[+-]?\(?$/ : /^[+-]?$/;
    // The rest of a label can stay after the number, and a digit there is a part of no number.
    if (!opening.test(before) || /\p{Nd}/u.test(after)) return undefined;
    // Signs with no digit between them count as one: the decimal sign, if it is one of them.
    const decimal = toDecimal(
      digits.replace(/[.,٫_]{2,}/g, (signs) =>
        signs.includes(decimalSign) ? decimalSign : signs.replaceAll('_', '').charAt(0) || '_',
      ),
    );
    // A hyphen after a letter is the rest of a label (`US-` of `US-Dollar`) or of an exponent.
    const isNegative = /[-(]/.test(before) || /(?<![\p{L}\p{M}])-\s*$/u.test(after);
    let result = Number(`${isNegative ? '-' : ''}${decimal}e${exponent}`);
    // A percent sign counts after the labels go, so that a label with one (`celsius-per-percent`)
    // does not scale the number.
    if (simple.includes('‰')) result = shiftDecimal(result, -3);
    else if (
      !(options.style === 'unit' && options.unit === 'percent') &&
      (simple.includes('%') || options.style === 'percent')
    ) {
      result = shiftDecimal(result, -2);
    }
    return Number.isFinite(result) ? result : undefined;
  }

  return { characters, labelPattern, groupSigns, simplify, parse };
}

function shiftDecimal(value: number, places: number) {
  const [coefficient, exponent = '0'] = String(value).split('e');
  return Number(`${coefficient}e${Number(exponent) + places}`);
}

/**
 * Rounds a number as the format shows it. The text of the format in `en-US`, with no grouping and
 * no sign decoration, gives the rounded number. A compact format rounds as a standard one.
 */
function createRounding(options: Intl.NumberFormatOptions) {
  if (!roundingOptions.some((option) => options[option] !== undefined)) {
    return (value: number) => value;
  }
  const formatter = getNumberFormat('en-US', {
    ...options,
    signDisplay: 'auto',
    currencySign: 'standard',
    notation: options.notation === 'compact' ? 'standard' : options.notation,
    useGrouping: false,
  });
  const { parse } = createParser('en-US', options);
  return (value: number) => {
    if (!Number.isFinite(value)) return value;
    const text = formatter.format(value);
    const rounded = parse(text);
    // A rounding that the text cannot give back, such as an overflow, keeps the number.
    return typeof rounded === 'number' && formatter.format(rounded) === text ? rounded : value;
  };
}
