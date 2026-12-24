import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Petal Portrait — Turn Any Photo Into a Living Flower Reel',
  description:
    'Upload a portrait and watch roses, daisies, tulips, orchids, lilies, and glowing butterflies gather from a heart-shaped garden into their face. 100% client-side and private.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400;1,500;1,600&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="font-sans antialiased selection:bg-pink-500/30 selection:text-pink-100">
        {children}
      </body>
    </html>
  );
}
