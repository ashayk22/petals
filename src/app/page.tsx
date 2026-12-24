import Link from 'next/link';

const FEATURES = [
  {
    title: 'Create & Download',
    description: 'Generate your video and download it to your device.',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="h-5 w-5" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v12m0 0-4-4m4 4 4-4M4 17v1a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-1" />
      </svg>
    ),
  },
  {
    title: 'Upload Video',
    description: 'Upload an existing video.',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="h-5 w-5" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 16V4m0 0-4 4m4-4 4 4M4 17v1a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-1" />
      </svg>
    ),
  },
  {
    title: 'Add Music',
    description: 'Add music to personalise your video.',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="h-5 w-5" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 18V6l11-2v12M9 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Zm11-2a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z" />
      </svg>
    ),
  },
  {
    title: 'Share with a Link',
    description: 'Generate a shareable link to send your video to others.',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="h-5 w-5" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 13.5a3.5 3.5 0 0 0 4.95 0l3-3a3.5 3.5 0 1 0-4.95-4.95l-1.5 1.5M13.5 10.5a3.5 3.5 0 0 0-4.95 0l-3 3a3.5 3.5 0 1 0 4.95 4.95l1.5-1.5" />
      </svg>
    ),
  },
];

export default function HomePage() {
  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-5 py-12">
      {/* Subtle floral & butterfly ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 h-[340px] w-[340px] -translate-x-1/2 rounded-full bg-pink-500/20 blur-[110px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 right-0 h-[280px] w-[280px] rounded-full bg-fuchsia-600/15 blur-[110px]"
      />

      {/* Minimal delicate butterfly accent */}
      <svg
        aria-hidden="true"
        viewBox="0 0 64 48"
        className="mb-4 h-9 w-12 text-pink-300/80 drop-shadow-[0_0_16px_rgba(255,95,162,0.55)]"
        fill="currentColor"
      >
        <path d="M32 24C25 8 6 4 6 18c0 8 10 12 16 11-5 3-11 10-5 15 6 4 13-4 15-16 2 12 9 20 15 16 6-5 0-12-5-15 6 1 16-3 16-11 0-14-19-10-26 6Z" />
      </svg>

      <div className="relative z-10 flex w-full max-w-md flex-col items-center text-center sm:max-w-lg">
        <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.26em] text-pink-200/75">
          Create · Upload · Personalise · Share
        </p>

        <h1 className="font-serifDisplay text-5xl font-semibold tracking-[-0.02em] text-pink-50 sm:text-6xl">
          Petal Portrait
        </h1>

        <p className="mt-3 max-w-sm text-sm leading-6 tracking-wide text-pink-100/75 sm:text-base">
          Turn any photo into a living flower-and-butterfly reel.
        </p>

        <ul className="mt-8 grid w-full grid-cols-1 gap-3 text-left sm:grid-cols-2">
          {FEATURES.map((item) => (
            <li
              key={item.title}
              className="flex items-start gap-3 rounded-2xl border border-pink-200/12 bg-plum/60 p-4 backdrop-blur-sm transition hover:border-pink-300/25"
            >
              <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-pink-500/15 text-pink-200">
                {item.icon}
              </span>
              <div>
                <h2 className="text-sm font-semibold tracking-wide text-pink-50">
                  {item.title}
                </h2>
                <p className="mt-0.5 text-xs leading-5 text-pink-100/65">
                  {item.description}
                </p>
              </div>
            </li>
          ))}
        </ul>

        <Link
          href="/create"
          className="mt-8 inline-flex w-full max-w-xs items-center justify-center rounded-2xl bg-gradient-to-r from-pink-500 via-fuchsia-500 to-purple-500 px-8 py-3.5 text-sm font-semibold tracking-wide text-white shadow-[0_12px_40px_rgba(255,95,162,0.32)] transition hover:brightness-110 active:scale-[0.98]"
        >
          Get Started
        </Link>
      </div>
    </main>
  );
}
