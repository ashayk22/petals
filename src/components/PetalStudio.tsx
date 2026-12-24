'use client';

import { useEffect, useRef, useState } from 'react';
import { CANVAS_H, CANVAS_W, createPetalEngine, type PetalEngine } from '@/lib/petal-engine';
import { samplePhotoToFlowers } from '@/lib/vision';
import { uploadSharedVideo } from '@/lib/share';
import ShareModal, { type ShareModalStage } from '@/components/ShareModal';

export default function PetalStudio() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<PetalEngine | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const audioDestRef = useRef<MediaStreamAudioDestinationNode | null>(null);
  const audioSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const audioBufferRef = useRef<AudioBuffer | null>(null);
  const rawAudioBytesRef = useRef<ArrayBuffer | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const lastVideoRef = useRef<{ blob: Blob; mimeType: string } | null>(null);

  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [recording, setRecording] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [uploadPct, setUploadPct] = useState<number | null>(null);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [shareStage, setShareStage] = useState<ShareModalStage>('closed');
  const [shareError, setShareError] = useState('');

  const [cap1, setCap1] = useState('you said you wanted flowers.');
  const [cap2, setCap2] = useState('every flower led me to you');
  const [musicName, setMusicName] = useState<string | null>(null);
  const [status, setStatus] = useState('Upload a clear, front-facing photo. It never leaves your device.');

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = createPetalEngine(canvas);
    engineRef.current = engine;
    engine.setCaptions(cap1, cap2);

    // Preload the extracted reference soundtrack bytes so playback & recording are instant
    fetch('/reference-audio.mp3')
      .then((res) => (res.ok ? res.arrayBuffer() : null))
      .then((buf) => {
        if (buf && !rawAudioBytesRef.current) rawAudioBytesRef.current = buf;
      })
      .catch((err) => console.warn('[Audio] Failed to preload reference soundtrack:', err));

    return () => {
      engine.dispose();
      engineRef.current = null;
      try {
        audioSourceRef.current?.stop();
      } catch {
        // Ignore if already stopped
      }
      audioCtxRef.current?.close().catch(() => {});
      streamRef.current?.getVideoTracks().forEach((t) => t.stop());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    engineRef.current?.setCaptions(cap1, cap2);
    lastVideoRef.current = null;
    setShareUrl(null);
    setShareStage('closed');
    setShareError('');
  }, [cap1, cap2]);

  const unlockAudioContext = () => {
    if (!audioCtxRef.current) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AC();
      const dest = ctx.createMediaStreamDestination();
      audioCtxRef.current = ctx;
      audioDestRef.current = dest;
    }
    if (audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume().catch(() => {});
    }
    return audioCtxRef.current;
  };

  const ensureAudioBuffer = async (): Promise<AudioBuffer | null> => {
    const ctx = unlockAudioContext();
    if (audioBufferRef.current) return audioBufferRef.current;
    try {
      let bytes = rawAudioBytesRef.current;
      if (!bytes) {
        const res = await fetch('/reference-audio.mp3');
        if (!res.ok) throw new Error(`Audio fetch failed (${res.status})`);
        bytes = await res.arrayBuffer();
        rawAudioBytesRef.current = bytes;
      }
      // Clone slice because decodeAudioData detaches the passed ArrayBuffer
      const decoded = await ctx.decodeAudioData(bytes.slice(0));
      audioBufferRef.current = decoded;
      return decoded;
    } catch (err) {
      console.error('[Audio] Could not decode soundtrack:', err);
      return null;
    }
  };

  const stopAudio = () => {
    if (audioSourceRef.current) {
      try {
        audioSourceRef.current.stop();
        audioSourceRef.current.disconnect();
      } catch {
        // Already stopped
      }
      audioSourceRef.current = null;
    }
  };

  const playAudio = async () => {
    const ctx = unlockAudioContext();
    if (ctx.state === 'suspended') {
      await ctx.resume().catch(() => {});
    }
    const buffer = await ensureAudioBuffer();
    if (!buffer || !audioDestRef.current) return;

    stopAudio();
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.connect(ctx.destination);
    src.connect(audioDestRef.current);
    src.start(0);
    audioSourceRef.current = src;
  };

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const engine = engineRef.current;
    if (!file || !engine) return;

    // Unlock AudioContext immediately inside the user gesture before async photo segmentation
    unlockAudioContext();

    setBusy(true);
    lastVideoRef.current = null;
    setShareUrl(null);
    setShareStage('closed');
    setShareError('');
    setStatus('Removing background & arranging flowers locally…');
    try {
      const pts = await samplePhotoToFlowers(file, engine.flowerBudget);
      engine.setFlowers(pts);
      engine.play();
      void playAudio();
      setReady(true);
      setStatus(
        `${pts.length.toLocaleString()} flowers arranged on your device (${engine.isMobile ? 'mobile' : 'desktop'} mode).`
      );
    } catch (err) {
      console.error(err);
      setStatus("Couldn't read that image. Try a JPG or PNG.");
    } finally {
      setBusy(false);
    }
  };

  const handleMusicChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const ctx = unlockAudioContext();
    try {
      const bytes = await file.arrayBuffer();
      const decoded = await ctx.decodeAudioData(bytes.slice(0));
      rawAudioBytesRef.current = bytes;
      audioBufferRef.current = decoded;
      lastVideoRef.current = null;
      setShareUrl(null);
      setShareStage('closed');
      setShareError('');
      setMusicName(file.name);
      setStatus(`Music added: ${file.name}`);
    } catch (err) {
      console.error('[Audio] Failed to load custom music:', err);
      setStatus("Couldn't read that audio file. Try an MP3 or M4A.");
    }
  };

  const handleReplay = () => {
    unlockAudioContext();
    engineRef.current?.play();
    void playAudio();
  };

  const captureVideoBlob = async (): Promise<{ blob: Blob; mimeType: string } | null> => {
    const canvas = canvasRef.current;
    const engine = engineRef.current;
    if (!canvas || !engine || recorderRef.current?.state === 'recording') return null;

    unlockAudioContext();
    const buffer = await ensureAudioBuffer();
    const hasAudio = Boolean(buffer && audioDestRef.current);
    const stream = canvas.captureStream(30);
    if (hasAudio && audioDestRef.current) {
      audioDestRef.current.stream.getAudioTracks().forEach((t) => stream.addTrack(t));
    }
    streamRef.current = stream;

    const candidates = hasAudio
      ? [
          'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
          'video/mp4;codecs=avc1',
          'video/mp4',
          'video/webm;codecs=vp9,opus',
          'video/webm;codecs=vp8,opus',
          'video/webm',
        ]
      : [
          'video/mp4;codecs=avc1.42E01E',
          'video/mp4;codecs=avc1',
          'video/mp4',
          'video/webm;codecs=vp9',
          'video/webm;codecs=vp8',
          'video/webm',
        ];

    const type = candidates.find((t) => {
      try {
        return MediaRecorder.isTypeSupported(t);
      } catch {
        return false;
      }
    });

    const chunks: Blob[] = [];
    const options: MediaRecorderOptions = {
      videoBitsPerSecond: engine.isMobile ? 8_000_000 : 14_000_000,
    };
    if (type) options.mimeType = type;

    let recorder: MediaRecorder;
    try {
      recorder = new MediaRecorder(stream, options);
    } catch (err) {
      console.error(err);
      stream.getVideoTracks().forEach((t) => t.stop());
      setStatus('Video recording is not supported in this browser.');
      return null;
    }

    recorderRef.current = recorder;

    return new Promise<{ blob: Blob; mimeType: string } | null>((resolve) => {
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data);
      };

      recorder.onerror = (ev) => {
        console.error('Recorder error:', ev);
        stream.getVideoTracks().forEach((t) => t.stop());
        engine.setRecordingActive(false);
        setRecording(false);
        setStatus('Recording failed. Please try again.');
        resolve(null);
      };

      recorder.onstop = () => {
        stopAudio();
        stream.getVideoTracks().forEach((t) => t.stop());
        streamRef.current = null;
        const outType = recorder.mimeType || type || 'video/webm';
        setRecording(false);
        if (chunks.length) {
          const blob = new Blob(chunks, { type: outType });
          lastVideoRef.current = { blob, mimeType: outType };
          resolve({ blob, mimeType: outType });
        } else {
          setStatus('No video frames were captured. Keep the tab active and retry.');
          resolve(null);
        }
      };

      setRecording(true);
      setStatus('Recording 1080×1920… keep this tab open (~18 seconds).');
      (async () => {
        await playAudio();
        engine.setRecordingActive(true, () => {
          if (recorder.state === 'recording') recorder.stop();
        });
        engine.play();
        recorder.start(1000);
      })();
    });
  };

  // Option A: Preserve direct video download to device
  const handleDownload = async () => {
    const result = lastVideoRef.current ?? (await captureVideoBlob());
    if (!result) return;

    const url = URL.createObjectURL(result.blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `petal-portrait.${result.mimeType.includes('mp4') ? 'mp4' : 'webm'}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    setStatus('Video saved to your device.');
  };

  // Option B: Immediately open 4-state ShareModal (preparing -> uploading -> success | error)
  const handleShareLink = async () => {
    console.log('[Share] 1. Share button clicked');
    if (sharing || recording) return;

    // If this exact video was already uploaded, reopen the modal immediately
    if (shareUrl) {
      console.log('[Share] 6. Modal updated -> success (reopening existing URL):', shareUrl);
      setShareStage('success');
      return;
    }

    setShareError('');
    setShareStage('preparing');
    console.log('[Share] 6. Modal updated -> preparing');

    let result = lastVideoRef.current;
    if (!result) {
      result = await captureVideoBlob();
      if (!result) {
        setShareError('No video could be prepared. Please keep the tab open and try again.');
        setShareStage('error');
        console.error('[Share] Video capture returned null');
        return;
      }
    }

    console.log('[Share] 2. Video detected', { size: result.blob.size, type: result.mimeType });

    setSharing(true);
    setUploadPct(0);
    setShareStage('uploading');
    setStatus('Uploading securely to create your shareable link…');
    console.log('[Share] 3. Upload initiated');
    console.log('[Share] 6. Modal updated -> uploading');

    try {
      const uploaded = await uploadSharedVideo(result.blob, result.mimeType, (pct) => {
        setUploadPct(pct);
        setStatus(`Uploading video… ${pct}%`);
      });

      console.log('[Share] 4. Upload completed');
      console.log('[Share] 5. Public URL received:', uploaded.shareUrl);
      setShareUrl(uploaded.shareUrl);
      setShareStage('success');
      console.log('[Share] 6. Modal updated -> success');
      setStatus('Your video is ready to share!');
    } catch (err) {
      const message = (err as Error).message || 'Could not create share link. Please try again.';
      console.error('[Share] Upload failed:', err);
      setShareError(message);
      setShareStage('error');
      console.log('[Share] 6. Modal updated -> error');
      setStatus(message);
    } finally {
      setSharing(false);
      setUploadPct(null);
    }
  };

  const handleUploadExistingVideo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || sharing || recording) return;

    console.log('[Share] 1. Upload video selected');
    console.log('[Share] 2. Video detected', { size: file.size, type: file.type });

    setShareUrl(null);
    setShareError('');
    setSharing(true);
    setUploadPct(0);
    setShareStage('uploading');
    setStatus(`Uploading ${file.name}…`);
    console.log('[Share] 3. Upload initiated');

    try {
      const uploaded = await uploadSharedVideo(file, file.type || 'video/mp4', (pct) => {
        setUploadPct(pct);
        setStatus(`Uploading video… ${pct}%`);
      });

      console.log('[Share] 4. Upload completed');
      console.log('[Share] 5. Public URL received:', uploaded.shareUrl);
      setShareUrl(uploaded.shareUrl);
      setShareStage('success');
      console.log('[Share] 6. Modal updated -> success');
      setStatus('Your video is ready to share!');
    } catch (err) {
      const message = (err as Error).message || 'Could not upload video. Please try again.';
      console.error('[Share] Upload failed:', err);
      setShareError(message);
      setShareStage('error');
      console.log('[Share] 6. Modal updated -> error');
      setStatus(message);
    } finally {
      setSharing(false);
      setUploadPct(null);
      e.target.value = '';
    }
  };

  const isLocked = recording || sharing;

  return (
    <section
      id="studio"
      className="mx-auto flex w-full max-w-4xl flex-col items-center gap-6 px-4 pb-16"
    >
      <div className="relative w-full max-w-[380px] overflow-hidden rounded-3xl border border-pink-200/15 bg-night/90 shadow-[0_24px_90px_rgba(255,95,162,0.16)]">
        <canvas
          ref={canvasRef}
          width={CANVAS_W}
          height={CANVAS_H}
          className="block aspect-[9/16] w-full bg-night"
        />
        {!ready && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-b from-transparent via-night/40 to-night/75 px-6 text-center">
            <p className="font-serifDisplay text-2xl font-medium italic tracking-wide text-pink-50/95">
              Your 9:16 flower reel appears here
            </p>
            <p className="mt-2.5 text-xs leading-relaxed tracking-wide text-pink-100/65">
              Roses, tulips, daisies, orchids, lilies &amp; a glowing hero butterfly — rendered privately at 1080×1920.
            </p>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2.5">
        <label className="cursor-pointer rounded-xl bg-gradient-to-r from-pink-500 to-fuchsia-500 px-5 py-2.5 text-sm font-semibold tracking-wide text-white shadow-lg shadow-pink-500/20 transition hover:brightness-110">
          {busy ? 'Processing…' : ready ? 'Change photo' : 'Upload photo'}
          <input
            type="file"
            accept="image/*"
            onChange={handlePhotoChange}
            disabled={busy || isLocked}
            className="hidden"
          />
        </label>

        <label className="cursor-pointer rounded-xl border border-pink-200/20 bg-plum/90 px-4 py-2.5 text-sm font-medium tracking-wide text-pink-100 transition hover:border-pink-300/40 hover:bg-plum">
          {musicName ? 'Change music' : 'Add music'}
          <input
            type="file"
            accept="audio/*"
            onChange={handleMusicChange}
            disabled={isLocked}
            className="hidden"
          />
        </label>

        <button
          type="button"
          onClick={handleReplay}
          disabled={!ready || isLocked}
          className="rounded-xl border border-pink-200/20 bg-plum/90 px-4 py-2.5 text-sm font-medium tracking-wide text-pink-100 transition hover:border-pink-300/40 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Replay
        </button>

        <button
          type="button"
          onClick={handleDownload}
          disabled={!ready || isLocked}
          className="rounded-xl border border-pink-300/35 bg-pink-500/15 px-4 py-2.5 text-sm font-semibold tracking-wide text-pink-50 transition hover:bg-pink-500/25 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {recording ? 'Recording…' : 'Download video'}
        </button>

        <button
          type="button"
          onClick={handleShareLink}
          disabled={!ready || isLocked}
          className="rounded-xl border border-fuchsia-300/35 bg-fuchsia-500/20 px-4 py-2.5 text-sm font-semibold tracking-wide text-pink-50 transition hover:bg-fuchsia-500/30 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {sharing ? (uploadPct !== null ? `Uploading ${uploadPct}%` : 'Sharing…') : 'Share link'}
        </button>

        <label className="cursor-pointer rounded-xl border border-pink-200/20 bg-plum/90 px-4 py-2.5 text-sm font-medium tracking-wide text-pink-100 transition hover:border-pink-300/40 hover:bg-plum">
          Upload video
          <input
            type="file"
            accept="video/*"
            onChange={handleUploadExistingVideo}
            disabled={isLocked}
            className="hidden"
          />
        </label>
      </div>

      {uploadPct !== null && (
        <div className="h-1.5 w-full max-w-sm overflow-hidden rounded-full bg-plum/90">
          <div
            className="h-full rounded-full bg-gradient-to-r from-pink-500 to-fuchsia-400 transition-all duration-200"
            style={{ width: `${uploadPct}%` }}
          />
        </div>
      )}

      <ShareModal
        stage={shareStage}
        shareUrl={shareUrl || ''}
        progress={uploadPct}
        errorMessage={shareError}
        onClose={() => setShareStage('closed')}
      />

      <div className="grid w-full max-w-xl grid-cols-1 gap-3 sm:grid-cols-2">
        <input
          type="text"
          value={cap1}
          onChange={(e) => setCap1(e.target.value)}
          aria-label="Opening caption"
          placeholder="Opening caption"
          className="rounded-xl border border-pink-200/20 bg-plum/80 px-4 py-2.5 text-sm font-medium tracking-wide text-pink-50 placeholder:text-pink-100/35 focus:border-pink-400/60 focus:outline-none"
        />
        <input
          type="text"
          value={cap2}
          onChange={(e) => setCap2(e.target.value)}
          aria-label="Ending caption"
          placeholder="Ending caption"
          className="rounded-xl border border-pink-200/20 bg-plum/80 px-4 py-2.5 text-sm font-medium tracking-wide text-pink-50 placeholder:text-pink-100/35 focus:border-pink-400/60 focus:outline-none"
        />
      </div>

      <p className="min-h-[20px] text-center text-sm leading-relaxed tracking-wide text-pink-100/70">
        {status}
      </p>
    </section>
  );
}
