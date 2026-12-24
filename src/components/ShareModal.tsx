'use client';

import { useEffect, useRef, useState } from 'react';

export type ShareModalStage = 'closed' | 'preparing' | 'uploading' | 'success' | 'error';

interface ShareModalProps {
  stage: ShareModalStage;
  shareUrl: string;
  progress: number | null;
  errorMessage: string;
  onClose: () => void;
}

export default function ShareModal({
  stage,
  shareUrl,
  progress,
  errorMessage,
  onClose,
}: ShareModalProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    if (stage === 'closed') {
      setCopied(false);
      setFeedback('');
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [stage, onClose]);

  if (stage === 'closed') return null;

  const handleCopy = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setFeedback('Link copied to clipboard.');
      console.log('[Share] 7. Copy action completed (clipboard API)');
      setTimeout(() => setCopied(false), 2500);
    } catch (err) {
      console.warn('[Share] Clipboard API failed, using fallback:', err);
      try {
        const el = inputRef.current;
        if (el) {
          el.focus();
          el.select();
          el.setSelectionRange(0, shareUrl.length);
          const ok = document.execCommand('copy');
          if (ok) {
            setCopied(true);
            setFeedback('Link copied to clipboard.');
            console.log('[Share] 7. Copy action completed (execCommand fallback)');
            setTimeout(() => setCopied(false), 2500);
            return;
          }
        }
      } catch (fallbackErr) {
        console.error('[Share] Copy fallback failed:', fallbackErr);
      }
      setFeedback('Clipboard blocked — please select and copy the link above.');
    }
  };

  const handleShare = async () => {
    if (!shareUrl) return;
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: 'Petal Portrait',
          text: 'Watch the flower garden reel I made for you.',
          url: shareUrl,
        });
        return;
      } catch (err) {
        if ((err as Error).name === 'AbortError') return;
        console.warn('[Share] Native share failed, falling back to copy:', err);
      }
    }
    await handleCopy();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-modal-title"
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 px-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-3xl border border-pink-200/20 bg-[#140a21] p-6 text-center shadow-[0_24px_80px_rgba(0,0,0,0.7)]"
        onClick={(e) => e.stopPropagation()}
      >
        {stage === 'preparing' && (
          <>
            <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-2 border-pink-300/25 border-t-pink-400" />
            <h2
              id="share-modal-title"
              className="font-serifDisplay text-2xl font-semibold tracking-tight text-pink-50"
            >
              Preparing your video...
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-pink-100/70">
              Getting your 9:16 reel ready for upload. Keep this tab open.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-5 w-full rounded-xl border border-pink-200/15 bg-transparent px-4 py-2 text-xs font-medium tracking-wide text-pink-100/70 transition hover:border-pink-200/30 hover:text-pink-50"
            >
              Close
            </button>
          </>
        )}

        {stage === 'uploading' && (
          <>
            <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-2 border-fuchsia-300/25 border-t-fuchsia-400" />
            <h2
              id="share-modal-title"
              className="font-serifDisplay text-2xl font-semibold tracking-tight text-pink-50"
            >
              Uploading your video...
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-pink-100/70">
              {progress !== null ? `${progress}% uploaded` : 'Uploading to cloud storage…'}
            </p>
            <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-night/90">
              <div
                className="h-full rounded-full bg-gradient-to-r from-pink-500 to-fuchsia-400 transition-all duration-200"
                style={{ width: `${Math.max(4, progress ?? 0)}%` }}
              />
            </div>
            <button
              type="button"
              onClick={onClose}
              className="mt-5 w-full rounded-xl border border-pink-200/15 bg-transparent px-4 py-2 text-xs font-medium tracking-wide text-pink-100/70 transition hover:border-pink-200/30 hover:text-pink-50"
            >
              Close
            </button>
          </>
        )}

        {stage === 'success' && (
          <>
            <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-300">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className="h-5 w-5"
                aria-hidden="true"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="m5 13 4 4L19 7" />
              </svg>
            </div>

            <h2
              id="share-modal-title"
              className="font-serifDisplay text-2xl font-semibold tracking-tight text-pink-50"
            >
              Your video is ready to share!
            </h2>

            <p className="mt-1.5 text-sm leading-relaxed text-pink-100/70">
              Share this link with anyone you want.
            </p>

            <input
              ref={inputRef}
              type="text"
              readOnly
              value={shareUrl}
              aria-label="Shareable video link"
              onFocus={(e) => e.currentTarget.select()}
              onClick={(e) => e.currentTarget.select()}
              className="mt-5 w-full rounded-xl border border-pink-200/20 bg-night/80 px-3.5 py-2.5 text-xs text-pink-50/95 focus:border-pink-400/60 focus:outline-none"
            />

            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleCopy}
                className="rounded-xl border border-pink-200/25 bg-plum/90 px-4 py-2.5 text-sm font-semibold tracking-wide text-pink-50 transition hover:border-pink-300/45"
              >
                {copied ? 'Copied!' : 'Copy Link'}
              </button>

              <button
                type="button"
                onClick={handleShare}
                className="rounded-xl bg-gradient-to-r from-pink-500 to-fuchsia-500 px-4 py-2.5 text-sm font-semibold tracking-wide text-white shadow-lg shadow-pink-500/20 transition hover:brightness-110"
              >
                Share
              </button>
            </div>

            <a
              href={shareUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2.5 block w-full rounded-xl border border-pink-200/20 bg-night/60 px-4 py-2.5 text-sm font-medium tracking-wide text-pink-100 transition hover:border-pink-300/40"
            >
              Open Link
            </a>

            <button
              type="button"
              onClick={onClose}
              className="mt-2.5 w-full rounded-xl border border-pink-200/15 bg-transparent px-4 py-2 text-xs font-medium tracking-wide text-pink-100/70 transition hover:border-pink-200/30 hover:text-pink-50"
            >
              Close
            </button>

            {feedback && (
              <p className="mt-2.5 text-xs tracking-wide text-emerald-300/90">{feedback}</p>
            )}
          </>
        )}

        {stage === 'error' && (
          <>
            <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-rose-500/15 text-rose-300">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className="h-5 w-5"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 9v4m0 4h.01M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z"
                />
              </svg>
            </div>

            <h2
              id="share-modal-title"
              className="font-serifDisplay text-2xl font-semibold tracking-tight text-pink-50"
            >
              Could not share video
            </h2>

            <p className="mt-2 rounded-xl border border-rose-300/20 bg-rose-950/30 px-3.5 py-2.5 text-xs leading-relaxed text-rose-100/90">
              {errorMessage || 'Upload failed. Please try again.'}
            </p>

            <button
              type="button"
              onClick={onClose}
              className="mt-5 w-full rounded-xl border border-pink-200/25 bg-plum/90 px-4 py-2.5 text-sm font-semibold tracking-wide text-pink-50 transition hover:border-pink-300/45"
            >
              Close
            </button>
          </>
        )}
      </div>
    </div>
  );
}
