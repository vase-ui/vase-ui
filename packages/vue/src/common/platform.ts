interface UserAgentData {
  readonly brands: readonly { brand: string }[];
  readonly platform: string;
}

// eslint-disable-next-line no-restricted-globals -- The user agent is the same in each window of a page, and the typeof check makes the read safe with no navigator.
const nav = typeof navigator === 'undefined' ? undefined : navigator;

function readNames(): readonly string[] {
  if (process.env.NODE_ENV !== 'production') {
    // The DevTools of Chrome 111 to 115 show an issue for a page that reads `userAgent` or
    // `platform`. A production build drops this branch.
    const data = (nav as { userAgentData?: UserAgentData } | undefined)?.userAgentData;
    if (data) return [data.brands.map(({ brand }) => brand).join(' '), data.platform];
  }
  // A server runtime can have a `navigator` with no `platform`.
  return [nav?.userAgent ?? '', nav?.platform ?? ''];
}

const [userAgent = '', name = ''] = readNames().map((value) => value.toLowerCase());

// iPadOS 13 and later report `MacIntel`. `maxTouchPoints > 1` marks them as iOS.
// https://github.com/mui/base-ui/issues/1309
const ios = name.startsWith('ip') || (name === 'macintel' && !!nav && nav.maxTouchPoints > 1);

// WebKit: Safari, each iOS browser and GNOME Web. Blink has only the name without the prefix.
const webkit =
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-type-conversion -- An engine with no `CSS.supports` gives `undefined`, and the flag must be a Boolean.
  typeof CSS !== 'undefined' && !!CSS.supports?.('-webkit-backdrop-filter:none');

/**
 * Platform flags. The module reads them one time, when it loads. With no `navigator`, each flag is
 * `false`. Node.js has a `navigator`, so on a server the `os` flags describe the server.
 *
 * Read a flag in an event handler or after the mount. Do not use a flag to compute rendered output,
 * because the server and the browser can disagree.
 */
export const platform = {
  /** For keyboard shortcuts and native menus. */
  os: {
    ios,
    // The brands of Chromium do not name Android, and its `userAgent` does.
    android: name === 'android' || userAgent.includes('android'),
    /** macOS, iOS or iPadOS. */
    apple: ios || name.startsWith('mac'),
  },
  /** For CSS, layout and focus defects. */
  engine: {
    webkit,
    /** `Chrome/`, `Chromium/` or `HeadlessChrome/`. Chrome on iOS has `CriOS/` and is WebKit. */
    blink: !webkit && userAgent.includes('chrom'),
  },
};
