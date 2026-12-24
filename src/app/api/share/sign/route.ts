import { createHash, randomBytes } from 'node:crypto';
import { NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const FOLDER = 'petal-portraits';
// Must match the delivery transformation in src/app/s/[id]/page.tsx verbatim
// so Cloudinary pre-generates & caches the exact playback MP4 on upload.
const EAGER_TRANSFORM = 'f_mp4,vc_h264:main:4.1,q_auto:good';

export async function POST() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();

  if (!cloudName || !apiKey || !apiSecret) {
    return NextResponse.json(
      {
        error:
          'Link sharing is not configured yet. Add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in Vercel environment variables.',
      },
      { status: 503 }
    );
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const publicId = `pp-${Date.now().toString(36)}-${randomBytes(4).toString('hex')}`;

  // Cloudinary SHA-1 signature: params sorted alphabetically + apiSecret
  // eager < eager_async < folder < public_id < timestamp
  const paramsToSign = `eager=${EAGER_TRANSFORM}&eager_async=true&folder=${FOLDER}&public_id=${publicId}&timestamp=${timestamp}`;
  const signature = createHash('sha1').update(`${paramsToSign}${apiSecret}`).digest('hex');

  return NextResponse.json({
    cloudName,
    apiKey,
    timestamp,
    folder: FOLDER,
    publicId,
    eager: EAGER_TRANSFORM,
    eagerAsync: 'true',
    signature,
    uploadUrl: `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/video/upload`,
  });
}
