import { playwright } from '@vitest/browser-playwright';
import { appSupport, compileProbe, firstTestFile } from './appSupport.ts';
import { lockClipboard, unlockClipboard } from './clipboard.ts';
import { collectGarbage } from './collectGarbage.ts';
import { inspectBrowserFrame } from './inspectBrowserFrame.ts';
import { renderOnServer } from './renderOnServer.ts';
import { contextOptions } from './engineInstances.ts';

export const browserOptions = {
  enabled: true as const,
  provider: playwright({ contextOptions }),
  headless: true,
  screenshotFailures: false,
  commands: {
    appSupport,
    compileProbe,
    firstTestFile,
    collectGarbage,
    inspectBrowserFrame,
    lockClipboard,
    renderOnServer,
    unlockClipboard,
  },
};
