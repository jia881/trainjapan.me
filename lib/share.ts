export type ShareOutcome = 'shared' | 'copied' | 'cancelled' | 'prompted';

export interface ShareOrCopyLinkInput {
  title: string;
  text?: string;
  url: string;
  promptLabel?: string;
}

export async function shareOrCopyLink({
  title,
  text,
  url,
  promptLabel,
}: ShareOrCopyLinkInput): Promise<ShareOutcome> {
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    const shareData: ShareData = text ? { title, text, url } : { title, url };
    let canUseShare = true;
    if (typeof navigator.canShare === 'function') {
      try {
        canUseShare = navigator.canShare(shareData);
      } catch {
        canUseShare = false;
      }
    }
    if (canUseShare) {
      try {
        await navigator.share(shareData);
        return 'shared';
      } catch (err) {
        if (err && typeof err === 'object' && 'name' in err && err.name === 'AbortError') {
          return 'cancelled';
        }
        // Fall back to clipboard on non-cancellation errors (e.g. NotAllowedError on desktop)
      }
    }
  }

  try {
    await navigator.clipboard.writeText(url);
    return 'copied';
  } catch {
    if (promptLabel && typeof window !== 'undefined') {
      window.prompt(promptLabel, url);
      return 'prompted';
    }
    return 'cancelled';
  }
}
