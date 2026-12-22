import React, { useRef, useState, useEffect } from 'react';
import { Mic, Square, Volume2, Loader2 } from 'lucide-react';
import { synthesizeSpeech } from '../lib/api';

interface AudioRecorderProps {
  onRecorded: (payload: { audioBase64: string; mimeType: string; durationSeconds: number }) => void;
  disabled?: boolean;
}

export const AudioRecorderButton: React.FC<AudioRecorderProps> = ({ onRecorded, disabled }) => {
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const mediaRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const startRef = useRef<number>(0);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const startRecording = async () => {
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Microphone recording is not supported in this browser. Type your response instead.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      mediaRef.current = recorder;
      startRef.current = Date.now();
      setSeconds(0);

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const duration = Math.max(1, Math.round((Date.now() - startRef.current) / 1000));
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        if (previewUrl) URL.revokeObjectURL(previewUrl);
        setPreviewUrl(URL.createObjectURL(blob));

        const reader = new FileReader();
        reader.onloadend = () => {
          const base64 = typeof reader.result === 'string' ? reader.result : '';
          onRecorded({
            audioBase64: base64,
            mimeType: blob.type || 'audio/webm',
            durationSeconds: duration,
          });
        };
        reader.readAsDataURL(blob);
      };

      recorder.start();
      setRecording(true);
      timerRef.current = window.setInterval(() => {
        setSeconds((s) => s + 1);
      }, 1000);
    } catch {
      setError('Microphone access was blocked. Allow microphone permission or type your response.');
    }
  };

  const stopRecording = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (mediaRef.current && mediaRef.current.state !== 'inactive') {
      mediaRef.current.stop();
    }
    setRecording(false);
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center gap-3">
        {!recording ? (
          <button
            type="button"
            disabled={disabled}
            onClick={startRecording}
            className="inline-flex items-center gap-2 rounded-lg bg-[#520380] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#3B025C] transition-colors disabled:opacity-50"
          >
            <Mic className="h-4 w-4" />
            Record Speaking
          </button>
        ) : (
          <button
            type="button"
            onClick={stopRecording}
            className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-red-700 transition-colors"
          >
            <Square className="h-4 w-4" />
            Stop Recording ({seconds}s)
          </button>
        )}
        {previewUrl && !recording && (
          <audio controls src={previewUrl} className="h-9 max-w-full" />
        )}
      </div>
      {error && <p className="text-xs text-red-700">{error}</p>}
    </div>
  );
};

export const PlaySpeechButton: React.FC<{ text: string; label?: string }> = ({
  text,
  label = 'Play Audio',
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [audioSrc, setAudioSrc] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const handlePlay = async () => {
    setError(null);
    if (audioSrc && audioRef.current) {
      audioRef.current.currentTime = 0;
      audioRef.current.play().catch(() => {});
      return;
    }
    setLoading(true);
    try {
      const src = await synthesizeSpeech(text);
      setAudioSrc(src);
      setTimeout(() => audioRef.current?.play().catch(() => {}), 80);
    } catch {
      // Fall back to browser SpeechSynthesis so listening drills stay usable offline or without TTS key
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        utter.lang = 'en-AU';
        utter.rate = 0.96;
        window.speechSynthesis.speak(utter);
      } else {
        setError('Audio playback unavailable right now.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="inline-flex flex-col gap-1">
      <button
        type="button"
        onClick={handlePlay}
        disabled={loading}
        className="inline-flex items-center gap-2 rounded-lg border border-[#E7E3EC] bg-white px-3.5 py-2 text-sm font-medium text-[#520380] hover:bg-[#F6F0FA] transition-colors disabled:opacity-60 whitespace-nowrap shrink-0"
      >
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Volume2 className="h-4 w-4" />}
        {label}
      </button>
      {audioSrc && <audio ref={audioRef} src={audioSrc} className="hidden" />}
      {error && <span className="text-xs text-red-700">{error}</span>}
    </div>
  );
};
