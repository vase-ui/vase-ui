import type { NVDAPlaywright } from '@guidepup/playwright';

export async function utterances(
  nvda: Pick<NVDAPlaywright, 'clearSpokenPhraseLog' | 'spokenPhraseLog'>,
  action: () => Promise<void>,
  record: (log: string[]) => void,
) {
  await nvda.clearSpokenPhraseLog();
  let log: string[];
  try {
    await action();
  } finally {
    // Guidepup stops capture before the action resolves and joins its speech events with ". ".
    log = await nvda.spokenPhraseLog();
    record(log);
  }
  return log.flatMap((entry) => entry.toLowerCase().replaceAll(/\s+/g, ' ').trim().split('. '));
}

export function outsideFocus(log: string[]) {
  // The focus utterance can include the group name, heading and description.
  return log.filter((phrase) => !/^notifications, region(?:,|$)/.test(phrase)).join(' ');
}

// Playwright runs this function in the page.
export function watchLiveRegions() {
  const selector = '[role="alert"], [role="status"], [aria-live="polite"], [aria-live="assertive"]';
  let written = false;
  function inspect(records: MutationRecord[]) {
    for (const { target, type, addedNodes } of records) {
      const element = target instanceof Element ? target : target.parentElement;
      if ((type === 'characterData' || addedNodes.length) && element?.closest(selector)) {
        written = true;
      }
      for (const node of addedNodes) {
        if (node instanceof Element && (node.matches(selector) || node.querySelector(selector))) {
          written = true;
        }
      }
    }
  }
  const observer = new MutationObserver(inspect);
  observer.observe(document.body, { childList: true, characterData: true, subtree: true });
  return () => {
    inspect(observer.takeRecords());
    observer.disconnect();
    return written;
  };
}
