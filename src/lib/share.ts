export interface ShareSignResponse {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  folder: string;
  publicId: string;
  eager: string;
  eagerAsync: string;
  signature: string;
  uploadUrl: string;
}

export interface ShareUploadResult {
  id: string;
  shareUrl: string;
  videoUrl: string;
}

export async function uploadSharedVideo(
  blob: Blob,
  mimeType: string,
  onProgress?: (percent: number) => void
): Promise<ShareUploadResult> {
  if (!blob || blob.size === 0) {
    throw new Error('No video data is available to upload yet. Please generate or select a video first.');
  }

  const signRes = await fetch('/api/share/sign', { method: 'POST' });
  const signData = await signRes.json().catch(() => ({}));

  if (!signRes.ok) {
    throw new Error(
      signData.error ||
        'Cloud video storage is not configured. Please add your Cloudinary credentials to enable link sharing.'
    );
  }

  const { apiKey, timestamp, folder, publicId, eager, eagerAsync, signature, uploadUrl } =
    signData as ShareSignResponse;
  if (!apiKey || !timestamp || !publicId || !signature || !uploadUrl) {
    throw new Error('Server returned an incomplete upload signature.');
  }

  const ext = mimeType.includes('mp4') ? 'mp4' : 'webm';
  const form = new FormData();
  form.append('file', new File([blob], `${publicId}.${ext}`, { type: mimeType || 'video/webm' }));
  form.append('api_key', apiKey);
  form.append('timestamp', String(timestamp));
  form.append('folder', folder);
  form.append('public_id', publicId);
  if (eager) form.append('eager', eager);
  if (eagerAsync) form.append('eager_async', eagerAsync);
  form.append('signature', signature);

  const uploaded = await new Promise<{ secure_url?: string; public_id?: string; error?: { message?: string } }>(
    (resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', uploadUrl);
      xhr.upload.onprogress = (ev) => {
        if (ev.lengthComputable && onProgress) {
          onProgress(Math.min(100, Math.round((ev.loaded / ev.total) * 100)));
        }
      };
      xhr.onload = () => {
        try {
          const json = JSON.parse(xhr.responseText);
          if (xhr.status >= 200 && xhr.status < 300) {
            resolve(json);
          } else {
            reject(new Error(json?.error?.message || `Upload failed (${xhr.status}).`));
          }
        } catch {
          reject(new Error(`Upload failed (${xhr.status}).`));
        }
      };
      xhr.onerror = () => reject(new Error('Network error during video upload. Please try again.'));
      xhr.send(form);
    }
  );

  if (!uploaded.secure_url || !uploaded.secure_url.startsWith('https://')) {
    throw new Error('Upload completed, but storage did not return a valid public video URL.');
  }

  const storedId = (uploaded.public_id || publicId).split('/').pop() || publicId;
  const shareUrl = `${window.location.origin}/s/${encodeURIComponent(storedId)}`;

  return {
    id: storedId,
    shareUrl,
    videoUrl: uploaded.secure_url,
  };
}
