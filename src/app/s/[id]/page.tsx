import { notFound } from 'next/navigation';
import type { Metadata } from 'next';

export const dynamic = 'force-dynamic';

const FOLDER = 'petal-portraits';

function isValidId(id: string): boolean {
  return /^[a-zA-Z0-9_-]{6,64}$/.test(id);
}

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: 'Petal Portrait',
    openGraph: {
      title: 'Petal Portrait',
      type: 'video.other',
    },
  };
}

export default function SharedVideoPage({ params }: { params: { id: string } }) {
  const id = decodeURIComponent(params.id || '');
  if (!isValidId(id)) notFound();

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  if (!cloudName) notFound();

  // Deliver MP4 via Cloudinary transformation so iOS Safari, Android Chrome, and desktop play seamlessly
  const videoUrl = `https://res.cloudinary.com/${encodeURIComponent(cloudName)}/video/upload/f_mp4,q_auto/${FOLDER}/${encodeURIComponent(id)}.mp4`;

  return (
    <main className="fixed inset-0 flex items-center justify-center bg-black">
      <video
        src={videoUrl}
        controls
        playsInline
        preload="metadata"
        className="h-full w-full object-contain"
      />
    </main>
  );
}
