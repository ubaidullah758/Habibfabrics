import React, { useState, useEffect, useRef } from 'react';
import {
  Database,
  Download,
  Upload,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  FileCheck,
  ShieldCheck,
  Building2,
  Users,
  ShoppingBag,
  CreditCard,
  Layers,
  Sparkles,
  ArrowRight,
  Clock,
  X,
  RotateCcw
} from 'lucide-react';
import {
  generateMasterPlatformBackup,
  inspectBackupFile,
  restoreMasterBackup,
  loadLocalBackupLogs,
  MasterBackupPayload,
  LocalBackupLog,
  RestoreResult
} from '../utils/masterBackupVault';

interface SuperAdminBackupVaultProps {
  onRefreshAll?: () => void;
}

export const SuperAdminBackupVault: React.FC<SuperAdminBackupVaultProps> = ({ onRefreshAll }) => {
  const [logs, setLogs] = useState<LocalBackupLog[]>([]);
  const [isExporting, setIsExporting] = useState(false);
  const [isInspecting, setIsInspecting] = useState(false);
  const [inspectedBackup, setInspectedBackup] = useState<MasterBackupPayload | null>(null);
  const [restoreModalOpen, setRestoreModalOpen] = useState(false);
  const [restoreMode, setRestoreMode] = useState<'full' | 'single_workshop'>('full');
  const [selectedWorkshopId, setSelectedWorkshopId] = useState<string>('');
  const [isRestoring, setIsRestoring] = useState(false);
  const [restoreProgress, setRestoreProgress] = useState<{ text: string; pct: number }>({ text: '', pct: 0 });
  const [restoreResult, setRestoreResult] = useState<RestoreResult | null>(null);
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setLogs(loadLocalBackupLogs());
  }, []);

  const handleExportBackup = async () => {
    setIsExporting(true);
    setNotification(null);
    try {
      const { blob, filename, metadata } = await generateMasterPlatformBackup();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      setLogs(loadLocalBackupLogs());
      setNotification({
        type: 'success',
        message: `Master Vault generated successfully! (${metadata.totalWorkshops} Workshops, ${metadata.totalCustomers} Customers, ${metadata.totalOrders} Orders). File saved as ${filename}.`,
      });
    } catch (err: any) {
      setNotification({
        type: 'error',
        message: err?.message || 'Failed to generate Master Backup.',
      });
    } finally {
      setIsExporting(false);
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsInspecting(true);
    setNotification(null);
    try {
      const payload = await inspectBackupFile(file);
      setInspectedBackup(payload);
      if (payload.workshopsList.length > 0) {
        setSelectedWorkshopId(payload.workshopsList[0].id);
      }
      setRestoreModalOpen(true);
    } catch (err: any) {
      setNotification({
        type: 'error',
        message: err?.message || 'Unable to read backup file.',
      });
    } finally {
      setIsInspecting(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleStartRestore = async () => {
    if (!inspectedBackup) return;
    setIsRestoring(true);
    setRestoreProgress({ text: 'Starting restore…', pct: 5 });

    try {
      const result = await restoreMasterBackup({
        backup: inspectedBackup,
        restoreMode,
        selectedWorkshopId: restoreMode === 'single_workshop' ? selectedWorkshopId : undefined,
        onProgress: (text, pct) => {
          setRestoreProgress({ text, pct });
        },
      });

      setRestoreResult(result);
      if (onRefreshAll) onRefreshAll();
    } catch (err: any) {
      setNotification({
        type: 'error',
        message: err?.message || 'Failed during restore execution.',
      });
    } finally {
      setIsRestoring(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Alert Notification */}
      {notification && (
        <div
          className={`p-4 rounded-2xl border flex items-center justify-between gap-3 text-sm animate-in fade-in ${
            notification.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900 font-medium'
              : 'bg-red-50 border-red-200 text-red-900 font-medium'
          }`}
        >
          <div className="flex items-center gap-2">
            {notification.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            ) : (
              <AlertTriangle className="w-5 h-5 text-red-600 shrink-0" />
            )}
            <span>{notification.message}</span>
          </div>
          <button
            onClick={() => setNotification(null)}
            className="p-1 rounded-lg hover:bg-black/5 text-slate-500 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Top Banner & Fast Actions */}
      <div className="rounded-3xl border border-emerald-200 bg-gradient-to-br from-[#073B28] via-[#075B3A] to-[#0A6D47] text-white p-6 sm:p-8 shadow-xl relative overflow-hidden">
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-2xl space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md text-emerald-200 text-xs font-bold uppercase tracking-wider border border-white/20">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
              <span>Super Admin Master Vault (Central Backup &amp; Recovery)</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Universal Platform Data Vault
            </h2>
            <p className="text-sm text-emerald-100/90 leading-relaxed">
              Generate full encrypted snapshots of all tailors, customer records, measurements, orders,
              payments, inventory, and staff. Restore the entire platform or a single tailor workshop with 1 click.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {/* 1-Click Export Master Backup */}
            <button
              onClick={handleExportBackup}
              disabled={isExporting}
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-white hover:bg-emerald-50 text-[#075B3A] font-extrabold text-sm shadow-lg hover:shadow-xl transition-all active:scale-98 cursor-pointer disabled:opacity-60"
            >
              <Download className={`w-4 h-4 ${isExporting ? 'animate-bounce' : ''}`} />
              <span>{isExporting ? 'Generating Vault…' : '1-Click Master Backup (.darzzy)'}</span>
            </button>

            {/* 1-Click Upload & Restore */}
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={isInspecting}
              className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl bg-emerald-500/30 hover:bg-emerald-500/40 text-white font-bold text-sm border border-white/25 backdrop-blur-md shadow-sm transition-all active:scale-98 cursor-pointer disabled:opacity-60"
            >
              <Upload className="w-4 h-4 text-emerald-200" />
              <span>{isInspecting ? 'Inspecting…' : 'Restore Backup File'}</span>
            </button>
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileSelect}
              accept=".darzzy,.json"
              className="hidden"
            />
          </div>
        </div>

        {/* Feature Badges in Header */}
        <div className="mt-6 pt-6 border-t border-white/15 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
          <div className="flex items-center gap-2 text-emerald-100">
            <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
            <span>AES Encrypted Vault</span>
          </div>
          <div className="flex items-center gap-2 text-emerald-100">
            <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
            <span>Relational ID Mapping</span>
          </div>
          <div className="flex items-center gap-2 text-emerald-100">
            <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
            <span>Zero Data Duplication</span>
          </div>
          <div className="flex items-center gap-2 text-emerald-100">
            <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
            <span>Independent of Cloud</span>
          </div>
        </div>
      </div>

      {/* Snapshot Activity & Log History */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-bold text-slate-900 text-base">Recent Master Backup Snapshots</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              History of snapshots exported from this Super Admin console.
            </p>
          </div>
          <button
            onClick={handleExportBackup}
            disabled={isExporting}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isExporting ? 'animate-spin' : ''}`} />
            <span>Take Fresh Snapshot</span>
          </button>
        </div>

        <div className="divide-y divide-slate-100">
          {logs.length === 0 ? (
            <div className="p-12 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-[#075B3A] flex items-center justify-center mx-auto">
                <Database className="w-6 h-6" />
              </div>
              <h4 className="font-bold text-slate-800 text-sm">No Snapshots Generated Yet</h4>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Click "1-Click Master Backup" above to export your first complete DARZZY platform backup.
              </p>
            </div>
          ) : (
            logs.map((log) => (
              <div
                key={log.id}
                className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-50/70 transition"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-2xl bg-[#EAF7EE] text-[#075B3A] flex items-center justify-center shrink-0 mt-0.5">
                    <FileCheck className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-bold text-slate-900 text-sm truncate">{log.filename}</p>
                    <div className="flex items-center gap-3 text-xs text-slate-500 mt-1">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {new Date(log.createdAt).toLocaleString('en-PK')}
                      </span>
                      <span>•</span>
                      <span>{(log.sizeBytes / 1024).toFixed(1)} KB</span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 font-semibold">
                    Workshops: <strong>{log.totalWorkshops}</strong>
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 font-semibold">
                    Customers: <strong>{log.totalCustomers}</strong>
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 font-semibold">
                    Orders: <strong>{log.totalOrders}</strong>
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* RESTORE & INSPECTION MODAL */}
      {restoreModalOpen && inspectedBackup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden text-slate-900 max-h-[92vh] flex flex-col">
            
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-[#073B28] to-[#075B3A] text-white p-6 relative">
              <button
                onClick={() => {
                  setRestoreModalOpen(false);
                  setRestoreResult(null);
                }}
                className="absolute top-4 right-4 p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-white/15 flex items-center justify-center border border-white/20">
                  <RotateCcw className="w-6 h-6 text-emerald-200" />
                </div>
                <div>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-400 text-slate-950 text-[11px] font-extrabold uppercase">
                    <Sparkles className="w-3 h-3" /> Backup Vault Inspector
                  </span>
                  <h3 className="text-xl font-bold text-white mt-1">Smart Restore &amp; Sync</h3>
                </div>
              </div>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-5 flex-1">
              {restoreResult ? (
                /* Restore Success View */
                <div className="p-6 rounded-2xl bg-emerald-50 border border-emerald-200 text-center space-y-3">
                  <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto animate-bounce" />
                  <h4 className="text-lg font-bold text-emerald-950">Restore Completed Successfully!</h4>
                  <p className="text-xs text-emerald-800">{restoreResult.message}</p>
                  
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-3 text-xs">
                    <div className="p-2.5 rounded-xl bg-white border border-emerald-200">
                      <p className="text-slate-500">Workshops</p>
                      <strong className="text-sm text-emerald-900">{restoreResult.restoredCounts.workshops}</strong>
                    </div>
                    <div className="p-2.5 rounded-xl bg-white border border-emerald-200">
                      <p className="text-slate-500">Customers</p>
                      <strong className="text-sm text-emerald-900">{restoreResult.restoredCounts.customers}</strong>
                    </div>
                    <div className="p-2.5 rounded-xl bg-white border border-emerald-200">
                      <p className="text-slate-500">Orders</p>
                      <strong className="text-sm text-emerald-900">{restoreResult.restoredCounts.orders}</strong>
                    </div>
                    <div className="p-2.5 rounded-xl bg-white border border-emerald-200">
                      <p className="text-slate-500">Ledger Payments</p>
                      <strong className="text-sm text-emerald-900">{restoreResult.restoredCounts.payments}</strong>
                    </div>
                  </div>
                </div>
              ) : isRestoring ? (
                /* Live Restoring Progress */
                <div className="p-8 text-center space-y-4">
                  <RefreshCw className="w-10 h-10 text-[#075B3A] animate-spin mx-auto" />
                  <h4 className="font-bold text-slate-900">Restoring Master Database Records…</h4>
                  <p className="text-xs text-slate-500">{restoreProgress.text}</p>
                  <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden border border-slate-200">
                    <div
                      className="bg-[#075B3A] h-full transition-all duration-300"
                      style={{ width: `${restoreProgress.pct}%` }}
                    />
                  </div>
                  <span className="text-xs font-bold text-[#075B3A]">{restoreProgress.pct}%</span>
                </div>
              ) : (
                <>
                  {/* Backup Overview Metrics */}
                  <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
                    <div className="flex justify-between items-center text-xs text-slate-500">
                      <span>Snapshot Date: <strong>{new Date(inspectedBackup.metadata.createdAt).toLocaleString('en-PK')}</strong></span>
                      <span>Vault Version: <strong>{inspectedBackup.metadata.version}</strong></span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-semibold">
                      <div className="p-2.5 bg-white rounded-xl border border-slate-200">
                        <p className="text-slate-500">Workshops</p>
                        <strong className="text-base text-slate-900">{inspectedBackup.metadata.totalWorkshops}</strong>
                      </div>
                      <div className="p-2.5 bg-white rounded-xl border border-slate-200">
                        <p className="text-slate-500">Customers</p>
                        <strong className="text-base text-emerald-700">{inspectedBackup.metadata.totalCustomers}</strong>
                      </div>
                      <div className="p-2.5 bg-white rounded-xl border border-slate-200">
                        <p className="text-slate-500">Orders</p>
                        <strong className="text-base text-slate-900">{inspectedBackup.metadata.totalOrders}</strong>
                      </div>
                      <div className="p-2.5 bg-white rounded-xl border border-slate-200">
                        <p className="text-slate-500">Payments</p>
                        <strong className="text-base text-slate-900">{inspectedBackup.metadata.totalPayments}</strong>
                      </div>
                    </div>
                  </div>

                  {/* Restore Mode Choice */}
                  <div className="space-y-3">
                    <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
                      Choose Restore Scope:
                    </label>

                    <div className="grid sm:grid-cols-2 gap-3">
                      {/* Option 1: Full Platform */}
                      <button
                        type="button"
                        onClick={() => setRestoreMode('full')}
                        className={`p-4 rounded-2xl border text-left transition cursor-pointer ${
                          restoreMode === 'full'
                            ? 'border-[#075B3A] bg-[#EAF7EE] ring-2 ring-[#075B3A]/20'
                            : 'border-slate-200 bg-white hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center gap-2 font-bold text-sm text-slate-900">
                          <Layers className="w-4 h-4 text-[#075B3A]" />
                          <span>Full Platform Restore</span>
                        </div>
                        <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                          Restore all {inspectedBackup.metadata.totalWorkshops} workshops and all customer records in the backup.
                        </p>
                      </button>

                      {/* Option 2: Single Workshop */}
                      <button
                        type="button"
                        onClick={() => setRestoreMode('single_workshop')}
                        className={`p-4 rounded-2xl border text-left transition cursor-pointer ${
                          restoreMode === 'single_workshop'
                            ? 'border-[#075B3A] bg-[#EAF7EE] ring-2 ring-[#075B3A]/20'
                            : 'border-slate-200 bg-white hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center gap-2 font-bold text-sm text-slate-900">
                          <Building2 className="w-4 h-4 text-[#075B3A]" />
                          <span>Single Tailor Workshop</span>
                        </div>
                        <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                          Restore only one specific tailor without touching other tailors' records.
                        </p>
                      </button>
                    </div>
                  </div>

                  {/* If Single Workshop Mode is selected */}
                  {restoreMode === 'single_workshop' && (
                    <div className="space-y-2 animate-in fade-in">
                      <label className="text-xs font-bold text-slate-700 block">
                        Select Workshop to Restore:
                      </label>
                      <select
                        value={selectedWorkshopId}
                        onChange={(e) => setSelectedWorkshopId(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white font-semibold cursor-pointer"
                      >
                        {inspectedBackup.workshopsList.map((w) => (
                          <option key={w.id} value={w.id}>
                            {w.shopName} ({w.ownerName}) — {w.customerCount} Customers, {w.orderCount} Orders
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                    <span>
                      Smart Upsert: Existing matching records will be updated and missing records will be inserted.
                      Live data from other unrelated tailors will remain completely safe.
                    </span>
                  </div>
                </>
              )}
            </div>

            {/* Modal Footer Actions */}
            <div className="p-5 border-t border-slate-100 flex items-center justify-end gap-3 bg-slate-50">
              {restoreResult ? (
                <button
                  type="button"
                  onClick={() => {
                    setRestoreModalOpen(false);
                    setRestoreResult(null);
                  }}
                  className="px-6 py-2.5 rounded-xl bg-[#075B3A] text-white font-bold text-sm cursor-pointer hover:bg-[#064E31] transition"
                >
                  Done
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setRestoreModalOpen(false)}
                    disabled={isRestoring}
                    className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-700 font-bold text-xs hover:bg-slate-50 transition cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleStartRestore}
                    disabled={isRestoring}
                    className="px-6 py-2.5 rounded-xl bg-[#075B3A] hover:bg-[#064E31] text-white font-bold text-xs shadow-md transition cursor-pointer flex items-center gap-2"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Confirm &amp; Restore</span>
                  </button>
                </>
              )}
            </div>

          </div>
        </div>
      )}

    </div>
  );
};
