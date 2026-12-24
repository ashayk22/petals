import { notFound } from 'next/navigation';
import type { Metadata } from 'next';

export const dynamic = 'force-dynamic';

const FOLDER = 'petal-portraits';
// Exact match with EAGER_TRANSFORM in src/app/api/share/sign/route.ts so playback
// hits the pre-generated, CDN-cached H.264 MP4 rendition with progressive byte-range streaming.
const STREAM_TRANSFORM = 'f_mp4,vc_h264:main:4.1,q_auto:good';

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

  const encodedCloud = encodeURIComponent(cloudName);
  const encodedId = encodeURIComponent(id);

  const videoUrl = `https://res.cloudinary.com/${encodedCloud}/video/upload/${STREAM_TRANSFORM}/${FOLDER}/${encodedId}.mp4`;
  const posterUrl = `https://res.cloudinary.com/${encodedCloud}/video/upload/so_12,f_jpg,q_auto:good/${FOLDER}/${encodedId}.jpg`;

  return (
    <main className="fixed inset-0 flex items-center justify-center bg-black">
      <video
        controls
        playsInline
        preload="metadata"
        poster={posterUrl}
        className="h-full w-full object-contain"
      >
        <source src={videoUrl} type="video/mp4" />
      </video>
    </main>
  );
}
