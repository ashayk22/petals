'use client';

import { useEffect, useRef, useState } from 'react';

interface ShareModalProps {
  open: boolean;
  shareUrl: string;
  onClose: () => void;
}

export default function ShareModal({ open, shareUrl, onClose }: ShareModalProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    if (!open) {
      setCopied(false);
      setFeedback('');
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open || !shareUrl) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setFeedback('Link copied to clipboard.');
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback for older mobile webviews / non-HTTPS contexts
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
            setTimeout(() => setCopied(false), 2500);
            return;
          }
        }
      } catch {
        // Ignore and let user copy manually from the selected input
      }
      setFeedback('Select and copy the link above.');
    }
  };

  const handleShare = async () => {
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
        console.warn('Native share failed, falling back to copy:', err);
      }
    }
    await handleCopy();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-3xl border border-pink-200/20 bg-[#140a21] p-6 text-center shadow-[0_24px_80px_rgba(0,0,0,0.65)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-pink-500/15 text-pink-200">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            className="h-5 w-5"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M10.5 13.5a3.5 3.5 0 0 0 4.95 0l3-3a3.5 3.5 0 1 0-4.95-4.95l-1.5 1.5M13.5 10.5a3.5 3.5 0 0 0-4.95 0l-3 3a3.5 3.5 0 1 0 4.95 4.95l1.5-1.5"
            />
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

        <button
          type="button"
          onClick={onClose}
          className="mt-3 w-full rounded-xl border border-pink-200/15 bg-transparent px-4 py-2 text-xs font-medium tracking-wide text-pink-100/70 transition hover:border-pink-200/30 hover:text-pink-50"
        >
          Close
        </button>

        {feedback && (
          <p className="mt-2.5 text-xs tracking-wide text-emerald-300/90">{feedback}</p>
        )}
      </div>
    </div>
  );
}
