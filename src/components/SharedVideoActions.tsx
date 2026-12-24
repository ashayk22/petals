'use client';

import { useState } from 'react';

interface SharedVideoActionsProps {
  shareUrl: string;
  downloadUrl: string;
}

export default function SharedVideoActions({ shareUrl, downloadUrl }: SharedVideoActionsProps) {
  const [copied, setCopied] = useState(false);
  const [message, setMessage] = useState('');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setMessage('Link copied to clipboard.');
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setMessage(shareUrl);
    }
  };

  const handleShare = async () => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: 'Petal Portrait',
          text: 'Someone turned a photo into a flower garden reel for you.',
          url: shareUrl,
        });
        return;
      } catch (err) {
        if ((err as Error).name === 'AbortError') return;
      }
    }
    await handleCopy();
  };

  return (
    <div className="flex w-full max-w-sm flex-col items-center gap-3">
      <div className="flex w-full flex-wrap items-center justify-center gap-2.5">
        <a
          href={downloadUrl}
          download="petal-portrait.mp4"
          className="rounded-xl bg-gradient-to-r from-pink-500 to-fuchsia-500 px-5 py-2.5 text-sm font-semibold tracking-wide text-white shadow-lg shadow-pink-500/20 transition hover:brightness-110"
        >
          Download video
        </a>

        <button
          type="button"
          onClick={handleShare}
          className="rounded-xl border border-pink-300/35 bg-pink-500/15 px-4 py-2.5 text-sm font-medium tracking-wide text-pink-50 transition hover:bg-pink-500/25"
        >
          Share link
        </button>

        <button
          type="button"
          onClick={handleCopy}
          className="rounded-xl border border-pink-200/20 bg-plum/90 px-4 py-2.5 text-sm font-medium tracking-wide text-pink-100 transition hover:border-pink-300/40"
        >
          {copied ? 'Copied' : 'Copy link'}
        </button>
      </div>

      {message && <p className="text-center text-xs tracking-wide text-pink-100/70">{message}</p>}
    </div>
  );
}
