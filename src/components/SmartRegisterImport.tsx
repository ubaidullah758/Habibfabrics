import React, { useMemo, useState, useRef, useEffect, useCallback } from 'react';
import {
  Camera,
  CheckCircle2,
  FileImage,
  Loader2,
  ScanLine,
  Upload,
  X,
  AlertTriangle,
  UserRound,
  RefreshCw,
  ArrowLeft,
  Trash2,
  Aperture,
  Check,
} from 'lucide-react';
import { Customer, CustomerMeasurementRecord, MeasurementUnit, WorkshopProfile } from '../types';
import { GARMENT_TEMPLATES, GarmentTemplate, MeasurementFieldDef, StyleCheckboxDef } from '../data/garmentTemplates';
import { compressImageToWebP } from '../utils/compressImage';
import { supabase } from '../lib/supabase';
import { useLanguage } from '../context/LanguageContext';

interface ExtractedEntry {
  pageIndex: number;
  customer: {
    name?: string;
    mobile?: string;
    email?: string;
    address?: string;
    city?: string;
    gender?: string;
  };
  garmentType: string;
  unit: MeasurementUnit;
  matchedValues: Record<string, string>;
  unmatchedMeasurements: { label: string; value: string }[];
  notes: string;
  confidence: number;
  reviewFlags: string[];
}

interface Props {
  customers: Customer[];
  workshop: WorkshopProfile;
  onClose: () => void;
  onCreateCustomer: (customer: Customer) => Promise<Customer>;
  onSaveMeasurement: (
    customerId: string,
    garmentType: string,
    unit: MeasurementUnit,
    values: Record<string, string>,
    notes: string,
    updatedBy: string
  ) => Promise<CustomerMeasurementRecord | void>;
}

const normalize = (v = '') => v.toLowerCase().replace(/[^a-z0-9\u0600-\u06ff]/g, '');

export const SmartRegisterImport: React.FC<Props> = ({
  customers,
  workshop,
  onClose,
  onCreateCustomer,
  onSaveMeasurement,
}) => {
  const { isUrdu, isRoman, isRTL, tr } = useLanguage();
  const [images, setImages] = useState<{ name: string; dataUrl: string }[]>([]);
  const [entries, setEntries] = useState<ExtractedEntry[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [importing, setImporting] = useState(false);
  const [imported, setImported] = useState(0);
  const [step, setStep] = useState<'upload' | 'review' | 'done'>('upload');

  // Live Camera state
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraFacing, setCameraFacing] = useState<'environment' | 'user'>('environment');
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const nativeCameraInputRef = useRef<HTMLInputElement | null>(null);

  const templateCatalog = useMemo(
    () =>
      GARMENT_TEMPLATES.map((g) => ({
        name: g.name,
        fields: g.sections.flatMap((s) =>
          s.fields.map((f) => ({ key: f.key, label: f.label, urduScript: f.urduScript }))
        ),
      })),
    []
  );

  const stopCameraStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraReady(false);
  }, []);

  const closeCamera = useCallback(() => {
    stopCameraStream();
    setCameraOpen(false);
  }, [stopCameraStream]);

  const startCamera = useCallback(
    async (facing: 'environment' | 'user') => {
      setError('');
      stopCameraStream();
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        // Fallback to native mobile camera file capture
        nativeCameraInputRef.current?.click();
        return;
      }
      setCameraOpen(true);
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: facing },
            width: { ideal: 1920 },
            height: { ideal: 1080 },
          },
          audio: false,
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
          setCameraReady(true);
        }
      } catch (err) {
        stopCameraStream();
        setCameraOpen(false);
        setError(
          'Camera access blocked or unavailable. Please allow camera permission or use Upload Photos / mobile camera.'
        );
      }
    },
    [stopCameraStream]
  );

  useEffect(() => {
    if (cameraOpen && streamRef.current && videoRef.current && !videoRef.current.srcObject) {
      videoRef.current.srcObject = streamRef.current;
      void videoRef.current.play().catch(() => {});
      setCameraReady(true);
    }
  }, [cameraOpen]);

  useEffect(() => {
    return () => {
      stopCameraStream();
    };
  }, [stopCameraStream]);

  const handleToggleCameraFacing = () => {
    const next = cameraFacing === 'environment' ? 'user' : 'environment';
    setCameraFacing(next);
    void startCamera(next);
  };

  const capturePhoto = async () => {
    const video = videoRef.current;
    if (!video || video.readyState < 2 || !video.videoWidth || !video.videoHeight) {
      setError('Camera is still loading. Please wait a moment and try again.');
      return;
    }
    if (images.length >= 30) {
      setError('Maximum 30 pages can be scanned at once.');
      closeCamera();
      return;
    }
    try {
      const maxDim = 1400;
      const scale = Math.min(1, maxDim / Math.max(video.videoWidth, video.videoHeight));
      const width = Math.max(1, Math.round(video.videoWidth * scale));
      const height = Math.max(1, Math.round(video.videoHeight * scale));

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Camera canvas is not supported.');
      ctx.drawImage(video, 0, 0, width, height);

      let dataUrl = canvas.toDataURL('image/webp', 0.84);
      if (!dataUrl.startsWith('data:image/webp')) {
        dataUrl = canvas.toDataURL('image/jpeg', 0.84);
      }

      const name = `scan-page-${images.length + 1}.jpg`;
      setImages((prev) => [...prev, { name, dataUrl }].slice(0, 30));
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not capture photo from camera.');
    }
  };

  const addFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    setError('');
    try {
      const next: { name: string; dataUrl: string }[] = [];
      for (const file of Array.from(files).slice(0, 30)) {
        const looksLikeImage =
          (file.type && file.type.startsWith('image/')) ||
          /\.(jpe?g|png|webp|gif|bmp|heic|heif)$/i.test(file.name);
        if (!looksLikeImage) throw new Error(`${file.name} is not an image.`);
        next.push({ name: file.name || `photo-${next.length + 1}.jpg`, dataUrl: await compressImageToWebP(file, 1400) });
      }
      setImages((prev) => [...prev, ...next].slice(0, 30));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not process image.');
    }
  };

  const extract = async () => {
    if (!images.length) return setError('Please scan or upload at least one register page.');
    if (!supabase) return setError('Supabase is not configured.');
    closeCamera();
    setBusy(true);
    setError('');
    try {
      const { data, error: fnError } = await supabase.functions.invoke('smart-register-import', {
        body: { images: images.map((x) => x.dataUrl), templates: templateCatalog },
      });
      if (fnError) {
        let detailedMsg = fnError.message || 'Smart Register AI could not process the pages.';
        try {
          const ctx = (fnError as any).context;
          if (ctx && typeof ctx.json === 'function') {
            const body = await ctx.json();
            if (body?.error) detailedMsg = body.error;
          }
        } catch {}
        if (/failed to send a request|edge function|fetch/i.test(detailedMsg)) {
          detailedMsg =
            'AI Scan Edge Function is not deployed on this Supabase project yet. Deploy "smart-register-import" with GEMINI_API_KEY in Supabase, or click "Fill Manually" to enter details from the photo.';
        }
        throw new Error(detailedMsg);
      }
      if (data?.error) throw new Error(data.error);
      const result = Array.isArray(data?.entries) ? data.entries : [];
      if (!result.length)
        throw new Error('No customer or measurement entry could be detected. Try a clearer photo.');
      setEntries(
        result.map((e: any, i: number) => ({
          pageIndex: Number(e.pageIndex ?? i),
          customer: e.customer || {},
          garmentType: e.garmentType || 'Shalwar Kameez',
          unit: e.unit === 'CM' ? 'CM' : 'Inches',
          matchedValues: e.matchedValues || {},
          unmatchedMeasurements: Array.isArray(e.unmatchedMeasurements)
            ? e.unmatchedMeasurements
            : [],
          notes: e.notes || '',
          confidence: Math.max(0, Math.min(1, Number(e.confidence ?? 0))),
          reviewFlags: Array.isArray(e.reviewFlags) ? e.reviewFlags : [],
        }))
      );
      setStep('review');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Extraction failed.');
    } finally {
      setBusy(false);
    }
  };

  const startManualReview = () => {
    if (!images.length) return;
    setError('');
    setEntries(
      images.map((_, i) => ({
        pageIndex: i,
        customer: { name: '', mobile: '' },
        garmentType: 'Shalwar Kameez',
        unit: workshop.defaultUnit || 'Inches',
        matchedValues: {},
        unmatchedMeasurements: [],
        notes: '',
        confidence: 1,
        reviewFlags: [],
      }))
    );
    setStep('review');
  };

  const updateEntry = (index: number, patch: Partial<ExtractedEntry>) =>
    setEntries((prev) => prev.map((e, i) => (i === index ? { ...e, ...patch } : e)));

  const importAll = async () => {
    setImporting(true);
    setError('');
    setImported(0);
    try {
      let count = 0;
      for (const entry of entries) {
        const name = String(entry.customer.name || '').trim();
        const mobile = String(entry.customer.mobile || '').trim();
        if (!name) throw new Error(`Page ${entry.pageIndex + 1}: customer name is required.`);
        if (!mobile)
          throw new Error(
            `Page ${entry.pageIndex + 1}: customer mobile is missing. Enter it before importing.`
          );

        let customer = customers.find((c) => normalize(c.mobile) === normalize(mobile));
        if (!customer) {
          customer = await onCreateCustomer({
            id: `import-${Date.now()}-${count}`,
            name,
            mobile,
            email: entry.customer.email || undefined,
            address: entry.customer.address || undefined,
            city: entry.customer.city || undefined,
            gender: ['Male', 'Female', 'Other'].includes(String(entry.customer.gender))
              ? (entry.customer.gender as any)
              : undefined,
            orderCount: 0,
            lastVisitDate: new Date().toISOString(),
            createdAt: new Date().toISOString(),
            notes: [],
            measurements: [],
            measurementHistory: [],
          });
        }
        const extra = entry.unmatchedMeasurements
          .map((x) => `${x.label}: ${x.value}`)
          .join(' · ');
        const notes = [
          entry.notes,
          extra ? `Additional measurements from register: ${extra}` : '',
        ]
          .filter(Boolean)
          .join('\n');
        const values = Object.fromEntries(
          Object.entries(entry.matchedValues).filter(([, v]) => String(v).trim() !== '')
        );
        if (Object.keys(values).length) {
          await onSaveMeasurement(
            customer.id,
            entry.garmentType,
            entry.unit,
            values,
            notes,
            workshop.ownerName || 'Master Tailor'
          );
        }
        count += 1;
        setImported(count);
      }
      setStep('done');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Import failed.');
    } finally {
      setImporting(false);
    }
  };

  const handleClose = () => {
    closeCamera();
    onClose();
  };

  const stepsMeta = [
    { id: 'upload', num: '1', label: 'Scan / Upload' },
    { id: 'review', num: '2', label: 'Review Data' },
    { id: 'done', num: '3', label: 'Imported' },
  ] as const;
  const activeStepIdx = stepsMeta.findIndex((s) => s.id === step);

  return (
    <div className="fixed inset-0 z-[80] bg-[#0B1F3A]/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5">
      <div className="bg-white rounded-3xl w-full max-w-5xl max-h-[94vh] overflow-hidden shadow-2xl border border-slate-200/80 flex flex-col">
        {/* Clean Navy-Accented Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-4 bg-white">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-[#0B1F3A] text-white flex items-center justify-center shrink-0 shadow-xs">
              <ScanLine className="w-5 h-5 text-[#E4B334]" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-extrabold text-[#0B1F3A] leading-tight truncate">
                Scan Register
              </h2>
              <p className="text-xs text-slate-400 truncate mt-0.5">
                Scan handwritten register pages directly into customers &amp; measurements
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="w-9 h-9 rounded-full text-slate-400 hover:text-[#0B1F3A] hover:bg-slate-100 flex items-center justify-center transition-colors shrink-0 cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Clean Step Indicator Bar */}
        <div className="px-5 sm:px-6 py-3 bg-[#F6F7FA] border-b border-slate-200/70">
          <div className="flex items-center justify-center gap-2 sm:gap-4 max-w-md mx-auto">
            {stepsMeta.map((s, idx) => {
              const isCurrent = idx === activeStepIdx;
              const isCompleted = idx < activeStepIdx;
              return (
                <React.Fragment key={s.id}>
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`w-6 h-6 rounded-full text-[11px] font-extrabold flex items-center justify-center transition-colors ${
                        isCurrent
                          ? 'bg-[#0B1F3A] text-[#E4B334]'
                          : isCompleted
                            ? 'bg-emerald-500 text-white'
                            : 'bg-white border border-slate-300 text-slate-400'
                      }`}
                    >
                      {isCompleted ? '✓' : s.num}
                    </span>
                    <span
                      className={`text-xs font-bold hidden sm:inline ${
                        isCurrent ? 'text-[#0B1F3A]' : isCompleted ? 'text-emerald-700' : 'text-slate-400'
                      }`}
                    >
                      {s.label}
                    </span>
                  </div>
                  {idx < stepsMeta.length - 1 && (
                    <div
                      className={`h-px flex-1 max-w-[48px] ${
                        isCompleted ? 'bg-emerald-400' : 'bg-slate-300'
                      }`}
                    />
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>

        {/* Main Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          {/* Hidden native mobile camera fallback input */}
          <input
            ref={nativeCameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => {
              void addFiles(e.target.files);
              e.target.value = '';
            }}
          />

          {/* STEP 1: SCAN OR UPLOAD */}
          {step === 'upload' && (
            <div className="space-y-5">
              {/* Live Camera Viewfinder Overlay */}
              {cameraOpen ? (
                <div className="rounded-3xl overflow-hidden bg-[#071529] border border-slate-800 shadow-lg">
                  <div className="relative aspect-[4/3] sm:aspect-[16/10] w-full bg-black flex items-center justify-center overflow-hidden">
                    <video
                      ref={videoRef}
                      playsInline
                      muted
                      autoPlay
                      className="w-full h-full object-cover"
                    />
                    {/* Crisp Corner Scanning Frame Guide */}
                    <div className="pointer-events-none absolute inset-6 sm:inset-10">
                      <div className="w-full h-full relative">
                        <span className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-[#E4B334] rounded-tl-xl" />
                        <span className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-[#E4B334] rounded-tr-xl" />
                        <span className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-[#E4B334] rounded-bl-xl" />
                        <span className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-[#E4B334] rounded-br-xl" />
                      </div>
                    </div>

                    {!cameraReady && (
                      <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#071529]/80 text-white gap-2">
                        <Loader2 className="w-6 h-6 animate-spin text-[#E4B334]" />
                        <span className="text-xs font-semibold">Starting camera…</span>
                      </div>
                    )}

                    <div className="absolute top-3 left-3 px-3 py-1 rounded-full bg-black/55 text-white text-[11px] font-bold backdrop-blur-xs">
                      {images.length} / 30 scanned
                    </div>
                  </div>

                  {/* Camera Controls Bar */}
                  <div className="px-5 py-4 bg-[#0B1F3A] flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={closeCamera}
                      className="px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-colors cursor-pointer"
                    >
                      Done
                    </button>

                    <button
                      type="button"
                      onClick={capturePhoto}
                      disabled={!cameraReady}
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#E4B334] hover:bg-[#F0C75E] disabled:opacity-50 text-[#0B1F3A] text-sm font-extrabold shadow-md transition-all active:scale-95 cursor-pointer"
                    >
                      <Aperture className="w-5 h-5" />
                      <span>Capture Page</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleToggleCameraFacing}
                      className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
                      title="Switch Camera"
                    >
                      <RefreshCw className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ) : (
                /* Two Clean Primary Options: Direct Camera Scan + Upload Photos */
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Direct Camera Scan Card */}
                  <button
                    type="button"
                    onClick={() => void startCamera(cameraFacing)}
                    className="group p-6 sm:p-7 rounded-3xl bg-[#0B1F3A] hover:bg-[#102B4F] text-white border border-[#0B1F3A] shadow-[0_8px_24px_rgba(11,31,58,0.14)] flex flex-col items-center justify-center text-center transition-all active:scale-[0.99] cursor-pointer"
                  >
                    <div className="w-14 h-14 rounded-2xl bg-white/10 border border-[#E4B334]/40 text-[#E4B334] flex items-center justify-center mb-3.5 group-hover:scale-105 transition-transform">
                      <Camera className="w-7 h-7 stroke-[1.9]" />
                    </div>
                    <span className="text-base font-extrabold tracking-tight">
                      Scan with Camera
                    </span>
                    <span className="text-xs text-slate-300 mt-1 max-w-[220px]">
                      Capture register pages directly using your camera
                    </span>
                  </button>

                  {/* Upload Photos Card */}
                  <label className="group p-6 sm:p-7 rounded-3xl bg-[#FAFBFD] hover:bg-white border-2 border-dashed border-slate-300 hover:border-[#0B1F3A]/50 flex flex-col items-center justify-center text-center cursor-pointer transition-all">
                    <div className="w-14 h-14 rounded-2xl bg-white border border-slate-200 text-[#0B1F3A] shadow-2xs flex items-center justify-center mb-3.5 group-hover:scale-105 transition-transform">
                      <Upload className="w-7 h-7 stroke-[1.9]" />
                    </div>
                    <span className="text-base font-extrabold text-[#0B1F3A] tracking-tight">
                      Upload Photos
                    </span>
                    <span className="text-xs text-slate-500 mt-1 max-w-[220px]">
                      Select JPG, PNG or WebP images (up to 30 pages)
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      className="hidden"
                      onChange={(e) => {
                        void addFiles(e.target.files);
                        e.target.value = '';
                      }}
                    />
                  </label>
                </div>
              )}

              {/* Scanned Pages Preview Grid */}
              {images.length > 0 && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-[#0B1F3A] uppercase tracking-wider">
                      Ready Pages ({images.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => setImages([])}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 hover:underline cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Clear all
                    </button>
                  </div>

                  <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3">
                    {images.map((img, i) => (
                      <div
                        key={`${img.name}-${i}`}
                        className="relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-50 aspect-[3/4] shadow-2xs group"
                      >
                        <img
                          src={img.dataUrl}
                          alt={`Page ${i + 1}`}
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute bottom-1.5 left-1.5 px-2 py-0.5 rounded-full bg-[#0B1F3A]/85 text-white text-[10px] font-bold">
                          P{i + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() => setImages((p) => p.filter((_, x) => x !== i))}
                          className="absolute top-1.5 right-1.5 w-6 h-6 bg-black/65 hover:bg-red-600 text-white rounded-full flex items-center justify-center transition-colors cursor-pointer"
                          aria-label="Remove page"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {error && (
                <div className="p-3.5 rounded-2xl bg-red-50 text-red-700 text-xs font-medium border border-red-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="flex items-start gap-2 min-w-0">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span className="break-words">{error}</span>
                  </div>
                  {images.length > 0 && (
                    <button
                      type="button"
                      onClick={startManualReview}
                      className="px-3.5 py-1.5 rounded-xl bg-[#0B1F3A] text-white text-xs font-bold shrink-0 cursor-pointer hover:bg-[#102B4F]"
                    >
                      Fill Manually
                    </button>
                  )}
                </div>
              )}

              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <span className="text-xs text-slate-400">
                  Nothing is saved until you review and confirm.
                </span>
                <button
                  type="button"
                  disabled={!images.length || busy}
                  onClick={extract}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#0B1F3A] hover:bg-[#102B4F] text-white text-sm font-bold disabled:opacity-40 shadow-sm transition-all cursor-pointer"
                >
                  {busy ? (
                    <Loader2 className="w-4 h-4 text-[#E4B334] animate-spin" />
                  ) : (
                    <ScanLine className="w-4 h-4 text-[#E4B334]" />
                  )}
                  <span>{busy ? 'Reading register…' : 'Extract Data'}</span>
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: REVIEW */}
          {step === 'review' && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200/80 flex items-center gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
                <p className="text-xs text-amber-900 font-medium">
                  Please check each detected name, mobile number, and measurement before importing.
                </p>
              </div>

              {entries.map((entry, index) => (
                <div
                  key={index}
                  className="rounded-2xl border border-slate-200/80 bg-white overflow-hidden shadow-[0_2px_10px_rgba(11,31,58,0.03)]"
                >
                  <div className="px-4 py-3 bg-[#FAFBFD] border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <FileImage className="w-4 h-4 text-[#0B1F3A]" />
                      <b className="text-sm text-[#0B1F3A]">Page {entry.pageIndex + 1}</b>
                    </div>
                    <span
                      className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                        entry.confidence >= 0.8
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/70'
                          : 'bg-amber-50 text-amber-700 border border-amber-200/70'
                      }`}
                    >
                      {Math.round(entry.confidence * 100)}% match
                    </span>
                  </div>

                  <div className="p-4 space-y-4">
                    {/* Compact Customer & Garment Row */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                      <input
                        value={entry.customer.name || ''}
                        onChange={(e) =>
                          updateEntry(index, {
                            customer: { ...entry.customer, name: e.target.value },
                          })
                        }
                        placeholder={tr('Customer name *', 'کسٹمر کا نام *', 'Customer naam *')}
                        className="w-full px-3 py-2 bg-[#F6F7FA] focus:bg-white border border-slate-200 rounded-xl text-sm font-semibold text-[#0B1F3A] outline-hidden focus:border-[#0B1F3A]"
                      />
                      <input
                        value={entry.customer.mobile || ''}
                        onChange={(e) =>
                          updateEntry(index, {
                            customer: { ...entry.customer, mobile: e.target.value },
                          })
                        }
                        placeholder={tr('Mobile number *', 'موبائل نمبر *', 'Mobile number *')}
                        dir="ltr"
                        className="w-full px-3 py-2 bg-[#F6F7FA] focus:bg-white border border-slate-200 rounded-xl text-sm font-semibold text-[#0B1F3A] tabular-nums outline-hidden focus:border-[#0B1F3A]"
                      />
                      <select
                        value={entry.garmentType}
                        onChange={(e) => updateEntry(index, { garmentType: e.target.value })}
                        className="w-full px-3 py-2 bg-[#F6F7FA] border border-slate-200 rounded-xl text-xs font-bold text-[#0B1F3A] outline-hidden"
                      >
                        {GARMENT_TEMPLATES.map((g) => (
                          <option key={g.id} value={g.name}>
                            {isUrdu ? g.urduName : isRoman ? (g.romanName || g.name) : g.name}
                          </option>
                        ))}
                      </select>
                      <div className="flex items-center gap-2">
                        <select
                          value={entry.unit}
                          onChange={(e) =>
                            updateEntry(index, { unit: e.target.value as MeasurementUnit })
                          }
                          className="flex-1 px-3 py-2 bg-[#F6F7FA] border border-slate-200 rounded-xl text-xs font-bold text-[#0B1F3A] outline-hidden"
                        >
                          <option value="Inches">{tr('Inches', 'انچ', 'Inches')}</option>
                          <option value="CM">{tr('CM', 'سینٹی میٹر', 'CM')}</option>
                        </select>
                        {images[entry.pageIndex]?.dataUrl && (
                          <a
                            href={images[entry.pageIndex].dataUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="px-2.5 py-2 rounded-xl bg-[#EEF3F9] text-[#0B1F3A] text-[11px] font-bold whitespace-nowrap hover:bg-slate-200 transition-colors"
                          >
                            {tr('Photo', 'تصویر', 'Photo')}
                          </a>
                        )}
                      </div>
                    </div>

                    {entry.reviewFlags.length > 0 && (
                      <div className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200/60 px-3 py-2 rounded-xl">
                        {entry.reviewFlags.join(' · ')}
                      </div>
                    )}

                    {/* Exact Same Garment Template Sections + Design Checkboxes */}
                    {(() => {
                      const tpl: GarmentTemplate =
                        GARMENT_TEMPLATES.find((g) => g.name.toLowerCase() === entry.garmentType.toLowerCase()) ||
                        GARMENT_TEMPLATES[0];
                      const styleCheckboxes = tpl.styleCheckboxes || [];
                      const innerCheckboxes = styleCheckboxes.filter((c) => c.columnGroup === 'inner');
                      const outerCheckboxes = styleCheckboxes.filter((c) => c.columnGroup !== 'inner');
                      const hasCheckboxGroups = innerCheckboxes.length > 0 && outerCheckboxes.length > 0;
                      const hasTwoSections = tpl.sections.length >= 2;

                      const setField = (key: string, val: string) => {
                        setEntries((p) =>
                          p.map((x, i) =>
                            i === index
                              ? { ...x, matchedValues: { ...x.matchedValues, [key]: val } }
                              : x
                          )
                        );
                      };

                      const toggleCheckbox = (key: string) => {
                        const curr = entry.matchedValues[key] === 'Y';
                        setField(key, curr ? '' : 'Y');
                      };

                      const renderTemplateField = (field: MeasurementFieldDef) => {
                        const label = isUrdu
                          ? field.urduScript
                          : isRoman
                            ? field.roman || field.label
                            : field.label;
                        const val = entry.matchedValues[field.key] ?? '';

                        if (field.selectOptions && field.selectOptions.length > 0) {
                          const customVal = field.customInputKey
                            ? entry.matchedValues[field.customInputKey] ?? ''
                            : '';
                          const showCustom =
                            Boolean(field.customInputKey) &&
                            (!field.customInputShowWhen || val === field.customInputShowWhen);
                          return (
                            <div key={field.key} className="space-y-1">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-bold text-[#0B1F3A] shrink-0">{label}</span>
                                <select
                                  value={val}
                                  onChange={(e) => setField(field.key, e.target.value)}
                                  className="w-36 sm:w-40 px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-bold text-[#0B1F3A] outline-hidden focus:border-[#0B1F3A]"
                                >
                                  <option value="">{tr('Select...', 'منتخب...', 'Select...')}</option>
                                  {field.selectOptions.map((opt) => (
                                    <option key={opt.value} value={opt.value}>
                                      {isUrdu ? opt.urdu : isRoman ? opt.roman || opt.label : opt.label}
                                    </option>
                                  ))}
                                </select>
                              </div>
                              {showCustom && field.customInputKey && (
                                <div className="flex justify-end">
                                  <input
                                    type="text"
                                    value={customVal}
                                    onChange={(e) => setField(field.customInputKey!, e.target.value)}
                                    placeholder={
                                      isUrdu
                                        ? field.customInputPlaceholderUrdu || 'سائز...'
                                        : field.customInputPlaceholder || 'Size / details...'
                                    }
                                    className="w-36 sm:w-40 px-2.5 py-1 bg-white border border-slate-200 rounded-lg text-xs font-bold text-[#0B1F3A] text-center outline-hidden"
                                  />
                                </div>
                              )}
                            </div>
                          );
                        }

                        return (
                          <div key={field.key} className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-[#0B1F3A] shrink-0">{label}</span>
                            <input
                              type="text"
                              dir="ltr"
                              value={val}
                              onChange={(e) => setField(field.key, e.target.value)}
                              placeholder={field.placeholder || '—'}
                              className="w-28 sm:w-36 px-2.5 py-1.5 bg-white border border-slate-200 focus:border-[#0B1F3A] rounded-lg text-xs font-bold text-[#0B1F3A] text-center tabular-nums outline-hidden"
                            />
                          </div>
                        );
                      };

                      const renderCheckbox = (chk: StyleCheckboxDef) => {
                        const checked = entry.matchedValues[chk.key] === 'Y';
                        const chkLabel = isUrdu ? chk.urdu : isRoman ? chk.roman || chk.label : chk.label;
                        return (
                          <button
                            key={chk.key}
                            type="button"
                            onClick={() => toggleCheckbox(chk.key)}
                            className={`w-full px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center justify-between gap-1.5 cursor-pointer transition text-start border ${
                              checked
                                ? 'bg-white text-[#0B1F3A] border-[#C89214]'
                                : 'bg-white text-[#0B1F3A] border-slate-200 hover:bg-slate-100/70'
                            }`}
                          >
                            <span className="truncate">{chkLabel}</span>
                            <span
                              className={`w-3.5 h-3.5 rounded flex items-center justify-center shrink-0 border ${
                                checked
                                  ? 'bg-[#E4B334] border-[#C89214] text-[#071529]'
                                  : 'bg-white border-slate-400 text-transparent'
                              }`}
                            >
                              <Check className="w-2.5 h-2.5 stroke-[3]" />
                            </span>
                          </button>
                        );
                      };

                      return (
                        <div dir={isRTL ? 'rtl' : 'ltr'} className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start">
                          {tpl.sections.map((section) => {
                            const cleanEng = (section.titleRoman || section.title).replace(/\s*\([^)]*\)/g, '').trim();
                            const secTitle = isUrdu
                              ? section.id === 'kameez'
                                ? 'قمیض'
                                : section.id === 'shalwar'
                                  ? 'شلوار'
                                  : section.title
                              : section.id === 'kameez'
                                ? 'Kameez'
                                : section.id === 'shalwar'
                                  ? 'Shalwar'
                                  : cleanEng;
                            return (
                              <div
                                key={section.id}
                                className={`${
                                  styleCheckboxes.length > 0
                                    ? hasTwoSections
                                      ? 'lg:col-span-4'
                                      : 'lg:col-span-6'
                                    : hasTwoSections
                                      ? 'lg:col-span-6'
                                      : 'lg:col-span-12'
                                } bg-[#FAFBFD] border border-slate-200/70 rounded-2xl p-3.5 space-y-2.5`}
                              >
                                <div className={`pb-1.5 border-b border-slate-200/70 text-[#0B1F3A] ${isUrdu ? 'font-urdu text-sm font-bold' : 'text-xs font-extrabold uppercase tracking-wider'}`}>
                                  {secTitle}
                                </div>
                                <div className="space-y-2">
                                  {section.fields.map((f) => renderTemplateField(f))}
                                </div>
                              </div>
                            );
                          })}

                          {styleCheckboxes.length > 0 && (
                            <div
                              className={`${
                                hasTwoSections ? 'lg:col-span-4' : 'lg:col-span-6'
                              } bg-[#FAFBFD] border border-slate-200/70 rounded-2xl p-3.5 space-y-2.5`}
                            >
                              <div className={`pb-1.5 border-b border-slate-200/70 text-[#0B1F3A] ${isUrdu ? 'font-urdu text-sm font-bold' : 'text-xs font-extrabold uppercase tracking-wider'}`}>
                                {tr('Design', 'ڈیزائن', 'Design')}
                              </div>
                              {hasCheckboxGroups ? (
                                <div className="grid grid-cols-2 gap-1.5">
                                  <div className="space-y-1.5">{innerCheckboxes.map(renderCheckbox)}</div>
                                  <div className="space-y-1.5">{outerCheckboxes.map(renderCheckbox)}</div>
                                </div>
                              ) : (
                                <div className="grid grid-cols-2 gap-1.5">
                                  {styleCheckboxes.map(renderCheckbox)}
                                </div>
                              )}
                              {tpl.styleFields && tpl.styleFields.length > 0 && (
                                <div className="pt-2 border-t border-slate-200/70 space-y-2">
                                  {tpl.styleFields.map((f) => renderTemplateField(f))}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })()}

                      {entry.unmatchedMeasurements.length > 0 && (
                        <div className="p-3 rounded-xl bg-[#FAFBFD] border border-slate-200/70 space-y-1.5">
                          <b className="text-[11px] text-[#0B1F3A]">Additional Measurements</b>
                          {entry.unmatchedMeasurements.map((x, j) => (
                            <div key={j} className="flex gap-2 text-xs">
                              <input
                                value={x.label}
                                onChange={(e) =>
                                  setEntries((p) =>
                                    p.map((a, i) =>
                                      i === index
                                        ? {
                                            ...a,
                                            unmatchedMeasurements: a.unmatchedMeasurements.map(
                                              (u, k) =>
                                                k === j ? { ...u, label: e.target.value } : u
                                            ),
                                          }
                                        : a
                                    )
                                  )
                                }
                                className="w-1/2 px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                              />
                              <input
                                value={x.value}
                                onChange={(e) =>
                                  setEntries((p) =>
                                    p.map((a, i) =>
                                      i === index
                                        ? {
                                            ...a,
                                            unmatchedMeasurements: a.unmatchedMeasurements.map(
                                              (u, k) =>
                                                k === j ? { ...u, value: e.target.value } : u
                                            ),
                                          }
                                        : a
                                    )
                                  )
                                }
                                className="w-1/2 px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-bold"
                              />
                            </div>
                          ))}
                        </div>
                      )}

                      <textarea
                        value={entry.notes}
                        onChange={(e) => updateEntry(index, { notes: e.target.value })}
                        placeholder="Notes / special instructions"
                        className="w-full min-h-[64px] px-3 py-2 bg-[#F6F7FA] focus:bg-white border border-slate-200 rounded-xl text-xs outline-hidden focus:border-[#0B1F3A] resize-none"
                      />
                  </div>
                </div>
              ))}

              {error && (
                <div className="p-3.5 rounded-2xl bg-red-50 text-red-700 text-xs font-medium border border-red-100">
                  {error}
                </div>
              )}

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setStep('upload')}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-slate-100 hover:bg-slate-200 text-[#0B1F3A] text-xs font-bold cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Back
                </button>
                <button
                  type="button"
                  disabled={importing}
                  onClick={importAll}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#0B1F3A] hover:bg-[#102B4F] text-white text-xs sm:text-sm font-bold disabled:opacity-50 cursor-pointer"
                >
                  {importing ? (
                    <Loader2 className="w-4 h-4 text-[#E4B334] animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 text-[#E4B334]" />
                  )}
                  <span>
                    {importing
                      ? `Importing ${imported}/${entries.length}…`
                      : `Confirm & Import ${entries.length}`}
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: DONE */}
          {step === 'done' && (
            <div className="py-12 text-center space-y-3">
              <div className="mx-auto w-16 h-16 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center">
                <CheckCircle2 className="w-9 h-9" />
              </div>
              <h3 className="text-xl font-extrabold text-[#0B1F3A]">Import Complete</h3>
              <p className="text-sm text-slate-500">
                {imported} register {imported === 1 ? 'entry was' : 'entries were'} added to Habib Fabrics.
              </p>
              <button
                type="button"
                onClick={handleClose}
                className="mt-4 px-7 py-3 rounded-full bg-[#0B1F3A] hover:bg-[#102B4F] text-white text-sm font-bold cursor-pointer"
              >
                Done
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
