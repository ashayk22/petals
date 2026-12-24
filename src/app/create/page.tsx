import Link from 'next/link';
import PetalStudio from '@/components/PetalStudio';

export default function CreatePage() {
  return (
    <main className="min-h-screen">
      <header className="mx-auto flex max-w-4xl flex-col items-center px-4 pb-8 pt-8 text-center sm:pt-12">
        <Link
          href="/"
          className="mb-5 inline-flex items-center gap-1.5 text-xs font-medium tracking-wider text-pink-200/70 transition hover:text-pink-50"
        >
          <span aria-hidden="true">←</span> Home
        </Link>

        <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-pink-200/20 bg-pink-500/10 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-pink-100/90">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
          100% client-side — your photo never leaves your device
        </div>

        <h1 className="font-serifDisplay text-4xl font-semibold tracking-[-0.02em] text-pink-50 sm:text-5xl">
          Petal Portrait
        </h1>

        <p className="mt-2.5 max-w-xl text-sm leading-7 tracking-wide text-pink-100/75 sm:text-base">
          Upload a clear front-facing portrait and watch thousands of roses, daisies,
          tulips, and glowing butterflies spiral up from a heart-shaped garden to form
          their face — ready to download or share as a 9:16 video reel.
        </p>
      </header>

      <PetalStudio />
    </main>
  );
}
