import React, { useMemo, useState } from 'react';
import { Camera, CheckCircle2, FileImage, Loader2, ScanLine, Upload, X, AlertTriangle, UserRound } from 'lucide-react';
import { Customer, CustomerMeasurementRecord, MeasurementUnit, WorkshopProfile } from '../types';
import { GARMENT_TEMPLATES } from '../data/garmentTemplates';
import { compressImageToWebP } from '../utils/compressImage';
import { supabase } from '../lib/supabase';

interface ExtractedEntry {
  pageIndex: number;
  customer: { name?: string; mobile?: string; email?: string; address?: string; city?: string; gender?: string };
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
  onSaveMeasurement: (customerId: string, garmentType: string, unit: MeasurementUnit, values: Record<string, string>, notes: string, updatedBy: string) => Promise<CustomerMeasurementRecord | void>;
}

const normalize = (v = '') => v.toLowerCase().replace(/[^a-z0-9\u0600-\u06ff]/g, '');

export const SmartRegisterImport: React.FC<Props> = ({ customers, workshop, onClose, onCreateCustomer, onSaveMeasurement }) => {
  const [images, setImages] = useState<{ name: string; dataUrl: string }[]>([]);
  const [entries, setEntries] = useState<ExtractedEntry[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [importing, setImporting] = useState(false);
  const [imported, setImported] = useState(0);
  const [step, setStep] = useState<'upload' | 'review' | 'done'>('upload');

  const templateCatalog = useMemo(() => GARMENT_TEMPLATES.map((g) => ({
    name: g.name,
    fields: g.sections.flatMap((s) => s.fields.map((f) => ({ key: f.key, label: f.label, urduScript: f.urduScript }))),
  })), []);

  const addFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    setError('');
    try {
      const next: { name: string; dataUrl: string }[] = [];
      for (const file of Array.from(files).slice(0, 30)) {
        if (!file.type.startsWith('image/')) throw new Error(`${file.name} is not an image.`);
        next.push({ name: file.name, dataUrl: await compressImageToWebP(file, 1600) });
      }
      setImages((prev) => [...prev, ...next].slice(0, 30));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not process image.');
    }
  };

  const extract = async () => {
    if (!images.length) return setError('Please upload at least one register page.');
    if (!supabase) return setError('Supabase is not configured.');
    setBusy(true); setError('');
    try {
      const { data, error: fnError } = await supabase.functions.invoke('smart-register-import', {
        body: { images: images.map((x) => x.dataUrl), templates: templateCatalog },
      });
      if (fnError) throw new Error(fnError.message || 'Smart Register AI could not process the pages.');
      const result = Array.isArray(data?.entries) ? data.entries : [];
      if (!result.length) throw new Error('No customer/measurement entry could be detected. Try a clearer photo.');
      setEntries(result.map((e: any, i: number) => ({
        pageIndex: Number(e.pageIndex ?? i),
        customer: e.customer || {},
        garmentType: e.garmentType || 'Shalwar Kameez',
        unit: e.unit === 'CM' ? 'CM' : 'Inches',
        matchedValues: e.matchedValues || {},
        unmatchedMeasurements: Array.isArray(e.unmatchedMeasurements) ? e.unmatchedMeasurements : [],
        notes: e.notes || '',
        confidence: Math.max(0, Math.min(1, Number(e.confidence ?? 0))),
        reviewFlags: Array.isArray(e.reviewFlags) ? e.reviewFlags : [],
      })));
      setStep('review');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Extraction failed.');
    } finally { setBusy(false); }
  };

  const updateEntry = (index: number, patch: Partial<ExtractedEntry>) => setEntries((prev) => prev.map((e, i) => i === index ? { ...e, ...patch } : e));

  const importAll = async () => {
    setImporting(true); setError(''); setImported(0);
    try {
      let count = 0;
      for (const entry of entries) {
        const name = String(entry.customer.name || '').trim();
        const mobile = String(entry.customer.mobile || '').trim();
        if (!name) throw new Error(`Page ${entry.pageIndex + 1}: customer name is required.`);
        if (!mobile) throw new Error(`Page ${entry.pageIndex + 1}: customer mobile is missing. Select/create the customer manually before import.`);

        let customer = customers.find((c) => normalize(c.mobile) === normalize(mobile));
        if (!customer) {
          customer = await onCreateCustomer({
            id: `import-${Date.now()}-${count}`,
            name,
            mobile,
            email: entry.customer.email || undefined,
            address: entry.customer.address || undefined,
            city: entry.customer.city || undefined,
            gender: ['Male', 'Female', 'Other'].includes(String(entry.customer.gender)) ? entry.customer.gender as any : undefined,
            orderCount: 0,
            lastVisitDate: new Date().toISOString(),
            createdAt: new Date().toISOString(),
            notes: [],
            measurements: [],
            measurementHistory: [],
          });
        }
        const extra = entry.unmatchedMeasurements.map((x) => `${x.label}: ${x.value}`).join(' · ');
        const notes = [entry.notes, extra ? `Additional measurements from old register: ${extra}` : ''].filter(Boolean).join('\n');
        const values = Object.fromEntries(Object.entries(entry.matchedValues).filter(([, v]) => String(v).trim() !== ''));
        if (Object.keys(values).length) {
          await onSaveMeasurement(customer.id, entry.garmentType, entry.unit, values, notes, workshop.ownerName || 'Master Tailor');
        }
        count += 1; setImported(count);
      }
      setStep('done');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Import failed.');
    } finally { setImporting(false); }
  };

  return <div className="fixed inset-0 z-[80] bg-black/55 flex items-center justify-center p-3 sm:p-5">
    <div className="bg-white rounded-3xl w-full max-w-5xl max-h-[94vh] overflow-hidden shadow-2xl border border-slate-200 flex flex-col">
      <div className="px-5 py-4 border-b flex items-center justify-between gap-4">
        <div><div className="flex items-center gap-2"><ScanLine className="w-5 h-5 text-[#075B3A]"/><h2 className="text-lg font-bold">Smart Register Import</h2></div><p className="text-xs text-slate-500 mt-1">Photo of handwritten register → review → DARZZY customers & measurements.</p></div>
        <button onClick={onClose} className="p-2 rounded-xl hover:bg-slate-100"><X className="w-5 h-5"/></button>
      </div>

      <div className="flex-1 overflow-y-auto p-5 sm:p-6">
        {step === 'upload' && <div className="space-y-5">
          <div className="grid sm:grid-cols-3 gap-3">
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-100"><b className="text-sm">1. Upload</b><p className="text-[11px] text-slate-600 mt-1">Up to 30 clear register pages.</p></div>
            <div className="p-4 rounded-2xl bg-slate-50 border"><b className="text-sm">2. Review</b><p className="text-[11px] text-slate-600 mt-1">Nothing is saved before you confirm.</p></div>
            <div className="p-4 rounded-2xl bg-slate-50 border"><b className="text-sm">3. Import</b><p className="text-[11px] text-slate-600 mt-1">Existing customers are matched by mobile.</p></div>
          </div>
          <label className="min-h-52 border-2 border-dashed border-slate-300 rounded-3xl flex flex-col items-center justify-center cursor-pointer hover:border-[#075B3A] hover:bg-emerald-50/30 transition">
            <div className="w-12 h-12 rounded-2xl bg-[#EAF7EE] text-[#075B3A] flex items-center justify-center"><Camera className="w-6 h-6"/></div>
            <b className="mt-3 text-sm">Upload Register Photos</b><span className="text-xs text-slate-500 mt-1">JPG, PNG or WebP · clear handwriting works best</span>
            <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => { void addFiles(e.target.files); e.target.value=''; }}/>
          </label>
          {!!images.length && <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3">{images.map((img, i)=><div key={`${img.name}-${i}`} className="relative rounded-xl overflow-hidden border bg-slate-50 aspect-[3/4]"><img src={img.dataUrl} className="w-full h-full object-cover"/><button onClick={()=>setImages((p)=>p.filter((_,x)=>x!==i))} className="absolute top-1.5 right-1.5 bg-black/65 text-white rounded-full p-1"><X className="w-3 h-3"/></button></div>)}</div>}
          {error && <div className="p-3 rounded-xl bg-red-50 text-red-700 text-xs border border-red-100">{error}</div>}
          <div className="flex justify-end"><button disabled={!images.length || busy} onClick={extract} className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#075B3A] text-white text-sm font-bold disabled:opacity-50">{busy?<Loader2 className="w-4 h-4 animate-spin"/>:<ScanLine className="w-4 h-4"/>}{busy?'Reading register…':'Extract Data'}</button></div>
        </div>}

        {step === 'review' && <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex gap-3"><AlertTriangle className="w-5 h-5 text-amber-600 shrink-0"/><div><b className="text-sm">Review before importing</b><p className="text-xs text-slate-600 mt-1">AI will never invent a missing measurement. Unmatched values stay in Additional Measurements/Notes.</p></div></div>
          {entries.map((entry, index) => <div key={index} className="rounded-2xl border border-slate-200 overflow-hidden">
            <div className="px-4 py-3 bg-slate-50 flex flex-wrap items-center justify-between gap-2"><div className="flex items-center gap-2"><FileImage className="w-4 h-4 text-[#075B3A]"/><b className="text-sm">Page {entry.pageIndex + 1}</b></div><span className={`text-[10px] font-bold px-2 py-1 rounded-full ${entry.confidence >= .8 ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>{Math.round(entry.confidence*100)}% confidence</span></div>
            <div className="p-4 grid lg:grid-cols-[1fr_1.5fr] gap-5">
              <div className="space-y-3"><div className="flex items-center gap-2 text-xs font-bold text-slate-700"><UserRound className="w-4 h-4"/>Customer</div><input value={entry.customer.name || ''} onChange={(e)=>updateEntry(index,{customer:{...entry.customer,name:e.target.value}})} placeholder="Customer name" className="w-full px-3 py-2.5 border rounded-xl text-sm"/><input value={entry.customer.mobile || ''} onChange={(e)=>updateEntry(index,{customer:{...entry.customer,mobile:e.target.value}})} placeholder="Mobile number" className="w-full px-3 py-2.5 border rounded-xl text-sm"/><select value={entry.garmentType} onChange={(e)=>updateEntry(index,{garmentType:e.target.value})} className="w-full px-3 py-2.5 border rounded-xl text-sm">{templateCatalog.map((g)=><option key={g.name}>{g.name}</option>)}</select><select value={entry.unit} onChange={(e)=>updateEntry(index,{unit:e.target.value as MeasurementUnit})} className="w-full px-3 py-2.5 border rounded-xl text-sm"><option>Inches</option><option>CM</option></select>{entry.reviewFlags.length>0&&<div className="text-[11px] text-amber-700 bg-amber-50 p-3 rounded-xl">{entry.reviewFlags.join(' · ')}</div>}</div>
              <div><b className="text-xs text-slate-700">Detected measurements</b><div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mt-2">{Object.entries(entry.matchedValues).map(([key,value])=><label key={key} className="text-[10px] text-slate-500">{key}<input value={value} onChange={(e)=>setEntries((p)=>p.map((x,i)=>i===index?{...x,matchedValues:{...x.matchedValues,[key]:e.target.value}}:x))} className="w-full mt-1 px-2.5 py-2 border rounded-lg text-xs font-semibold text-slate-900"/></label>)}</div>{entry.unmatchedMeasurements.length>0&&<div className="mt-3 p-3 rounded-xl bg-slate-50 border"><b className="text-xs">Additional / unmatched measurements</b>{entry.unmatchedMeasurements.map((x,j)=><div key={j} className="flex gap-2 text-xs mt-1"><input value={x.label} onChange={(e)=>setEntries(p=>p.map((a,i)=>i===index?{...a,unmatchedMeasurements:a.unmatchedMeasurements.map((u,k)=>k===j?{...u,label:e.target.value}:u)}:a))} className="w-1/2 px-2 py-1.5 border rounded-lg"/><input value={x.value} onChange={(e)=>setEntries(p=>p.map((a,i)=>i===index?{...a,unmatchedMeasurements:a.unmatchedMeasurements.map((u,k)=>k===j?{...u,value:e.target.value}:u)}:a))} className="w-1/2 px-2 py-1.5 border rounded-lg"/></div>)}</div>}<textarea value={entry.notes} onChange={(e)=>updateEntry(index,{notes:e.target.value})} placeholder="Notes / special instructions" className="w-full mt-3 min-h-20 px-3 py-2 border rounded-xl text-xs"/></div>
            </div>
          </div>)}
          {error && <div className="p-3 rounded-xl bg-red-50 text-red-700 text-xs border border-red-100">{error}</div>}
          <div className="flex justify-between gap-2"><button onClick={()=>setStep('upload')} className="px-4 py-2.5 rounded-xl bg-slate-100 text-xs font-semibold">Back</button><button disabled={importing} onClick={importAll} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#075B3A] text-white text-xs font-bold disabled:opacity-50">{importing?<Loader2 className="w-4 h-4 animate-spin"/>:<CheckCircle2 className="w-4 h-4"/>}{importing?`Importing ${imported}/${entries.length}…`:`Confirm & Import ${entries.length}`}</button></div>
        </div>}

        {step === 'done' && <div className="py-12 text-center"><div className="mx-auto w-16 h-16 rounded-full bg-emerald-100 text-[#075B3A] flex items-center justify-center"><CheckCircle2 className="w-9 h-9"/></div><h3 className="text-xl font-bold mt-5">Import completed</h3><p className="text-sm text-slate-500 mt-2">{imported} register entries were imported into DARZZY.</p><button onClick={onClose} className="mt-6 px-5 py-3 rounded-xl bg-[#075B3A] text-white text-sm font-bold">Done</button></div>}
      </div>
    </div>
  </div>;
};
