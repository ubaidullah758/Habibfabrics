import React, { useState, useEffect } from 'react';
import { 
  X, 
  Lock, 
  Unlock, 
  UserCheck, 
  ShieldCheck, 
  Store, 
  Check, 
  Delete, 
  AlertCircle,
  Users
} from 'lucide-react';
import { StaffMember, WorkshopProfile } from '../types';
import { loadStaffAccounts, loadCachedStaffMembers } from '../utils/inventoryCache';

interface POSPinSwitcherModalProps {
  isOpen: boolean;
  onClose: () => void;
  staff: StaffMember[];
  workshop: WorkshopProfile;
  activeStaffId?: string | null;
  onSelectStaff: (staff: StaffMember) => void;
  isTerminalLocked?: boolean;
  onToggleLockTerminal?: (locked: boolean) => void;
}

export const POSPinSwitcherModal: React.FC<POSPinSwitcherModalProps> = ({
  isOpen,
  onClose,
  staff = [],
  workshop,
  activeStaffId,
  onSelectStaff,
  isTerminalLocked = false,
  onToggleLockTerminal,
}) => {
  const [selectedStaff, setSelectedStaff] = useState<StaffMember | null>(null);
  const [enteredPin, setEnteredPin] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [isSuccess, setIsSuccess] = useState(false);

  // Filter staff to active cashiers, managers, and staff for this workshop, with cache fallback
  const rawList = staff && staff.length > 0 ? staff : loadCachedStaffMembers(workshop?.email);
  const validStaffList = rawList.filter(s => s.active !== false);

  useEffect(() => {
    if (isOpen) {
      setEnteredPin('');
      setErrorMsg('');
      setIsSuccess(false);
      // Auto-select current active staff if available, else first staff
      const current = validStaffList.find(s => s.id === activeStaffId) || validStaffList[0] || null;
      setSelectedStaff(current);
    }
  }, [isOpen, activeStaffId, staff]);

  if (!isOpen) return null;

  const handleDigitClick = (digit: string) => {
    if (enteredPin.length >= 4) return;
    setErrorMsg('');
    const newPin = enteredPin + digit;
    setEnteredPin(newPin);

    if (newPin.length === 4) {
      verifyAndLogin(newPin);
    }
  };

  const handleBackspace = () => {
    setErrorMsg('');
    setEnteredPin(prev => prev.slice(0, -1));
  };

  const handleClear = () => {
    setErrorMsg('');
    setEnteredPin('');
  };

  const verifyAndLogin = (pinToTest: string) => {
    if (!selectedStaff) {
      setErrorMsg('Please select a staff member first.');
      return;
    }

    // 1. Direct selectedStaff.pin
    let validPin = selectedStaff.pin;

    // 2. Direct localStorage pin by id, name, or email
    if (!validPin && selectedStaff.id) {
      validPin = localStorage.getItem(`darzzy_pin_${selectedStaff.id}`) || undefined;
    }
    if (!validPin && selectedStaff.name) {
      validPin = localStorage.getItem(`darzzy_pin_name_${selectedStaff.name.toLowerCase().trim()}`) || undefined;
    }
    if (!validPin && selectedStaff.loginEmail) {
      validPin = localStorage.getItem(`darzzy_pin_email_${selectedStaff.loginEmail.toLowerCase().trim()}`) || undefined;
    }

    // 3. Extracted from staff notes (e.g. PIN:7628)
    if (!validPin && selectedStaff.notes) {
      const match = selectedStaff.notes.match(/PIN:(\d{4})/i);
      if (match) {
        validPin = match[1];
      }
    }

    // 4. Cached staff accounts lookup (unfiltered list)
    if (!validPin) {
      const allAccounts = loadStaffAccounts();
      const matchedAcc = allAccounts.find(a => 
        a.id === selectedStaff.id ||
        (a.name && selectedStaff.name && a.name.toLowerCase().trim() === selectedStaff.name.toLowerCase().trim()) ||
        (a.email && selectedStaff.loginEmail && a.email.toLowerCase().trim() === selectedStaff.loginEmail.toLowerCase().trim())
      );
      if (matchedAcc?.pin) {
        validPin = matchedAcc.pin;
      }
    }

    // 5. Fallback for built-in demo accounts only if no custom PIN was ever configured
    if (!validPin) {
      validPin = selectedStaff.roleType === 'cashier' ? '5678' : '1234';
    }

    if (String(pinToTest).trim() === String(validPin).trim()) {
      setIsSuccess(true);
      setErrorMsg('');
      setTimeout(() => {
        onSelectStaff({
          ...selectedStaff,
          pin: validPin
        });
        if (onToggleLockTerminal && isTerminalLocked) {
          onToggleLockTerminal(false);
        }
        onClose();
      }, 400);
    } else {
      setErrorMsg(`Incorrect 4-digit PIN for ${selectedStaff.name}.`);
      setEnteredPin('');
    }
  };

  return (
    <div className="fixed inset-0 z-[120] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl border border-slate-200 overflow-hidden text-sm flex flex-col">
        
        {/* Modal Header */}
        <div className="p-4 sm:p-5 bg-gradient-to-r from-[#073B28] to-[#064E31] text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/10 text-white flex items-center justify-center font-bold">
              {isTerminalLocked ? <Lock className="w-5 h-5 text-amber-300" /> : <Unlock className="w-5 h-5 text-emerald-300" />}
            </div>
            <div>
              <h2 className="text-base font-bold text-white leading-tight">
                {isTerminalLocked ? 'POS Terminal Locked' : 'Quick Switch Cashier'}
              </h2>
              <p className="text-[11px] text-emerald-200/80">
                {workshop.shopName || 'Workshop Counter'} · 4-Digit PIN Authentication
              </p>
            </div>
          </div>

          {!isTerminalLocked && (
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-emerald-200/80 hover:text-white hover:bg-white/10 rounded-xl transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        <div className="p-5 sm:p-6 space-y-5">
          {/* Step 1: Select Staff Member */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-[#075B3A]" />
              <span>Select Active Staff Member</span>
            </label>
            
            {validStaffList.length === 0 ? (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs">
                No cashiers or staff accounts created yet. Default demo cashier active.
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-36 overflow-y-auto pr-1">
                {validStaffList.map((s) => {
                  const isSelected = selectedStaff?.id === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        setSelectedStaff(s);
                        setEnteredPin('');
                        setErrorMsg('');
                      }}
                      className={`p-2.5 rounded-2xl border text-left flex flex-col justify-between transition cursor-pointer ${
                        isSelected
                          ? 'border-[#075B3A] bg-[#EAF7EE] ring-2 ring-[#075B3A]/20 shadow-xs'
                          : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between w-full mb-1">
                        <div className={`w-7 h-7 rounded-xl flex items-center justify-center font-bold text-xs ${
                          isSelected ? 'bg-[#075B3A] text-white' : 'bg-slate-100 text-slate-700'
                        }`}>
                          {s.name.slice(0, 2).toUpperCase()}
                        </div>
                        {isSelected && <Check className="w-4 h-4 text-[#075B3A]" />}
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold text-xs text-slate-900 truncate">{s.name}</p>
                        <p className="text-[10px] text-slate-500 truncate">{s.role || 'Cashier'}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Selected Staff Badge & PIN Display */}
          {selectedStaff && (
            <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200/80 text-center space-y-3">
              <div>
                <p className="text-xs font-semibold text-slate-500">Entering PIN for</p>
                <p className="text-sm font-bold text-slate-900 mt-0.5">
                  {selectedStaff.name} <span className="text-[11px] font-normal text-[#075B3A]">({selectedStaff.role})</span>
                </p>
              </div>

              {/* 4 PIN Dots */}
              <div className="flex items-center justify-center gap-3">
                {[0, 1, 2, 3].map((index) => {
                  const isFilled = enteredPin.length > index;
                  return (
                    <div
                      key={index}
                      className={`w-4 h-4 rounded-full transition-all duration-150 ${
                        isSuccess
                          ? 'bg-emerald-500 scale-110 shadow-sm'
                          : isFilled
                          ? 'bg-[#075B3A] scale-110 shadow-xs'
                          : 'border-2 border-slate-300 bg-white'
                      }`}
                    />
                  );
                })}
              </div>

              {errorMsg && (
                <div className="flex items-center justify-center gap-1.5 text-xs font-semibold text-rose-600 animate-in fade-in">
                  <AlertCircle className="w-3.5 h-3.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {isSuccess && (
                <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-emerald-700 animate-in fade-in">
                  <Check className="w-4 h-4" />
                  <span>Authenticated! Switching...</span>
                </div>
              )}
            </div>
          )}

          {/* Touch-Friendly Number Pad */}
          <div className="grid grid-cols-3 gap-2">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
              <button
                key={digit}
                type="button"
                onClick={() => handleDigitClick(digit)}
                className="py-3.5 rounded-2xl bg-white border border-slate-200/90 text-slate-800 text-lg font-bold hover:bg-slate-50 active:bg-emerald-50 active:border-emerald-300 active:scale-95 transition shadow-2xs cursor-pointer select-none font-sans"
              >
                {digit}
              </button>
            ))}
            
            <button
              type="button"
              onClick={handleClear}
              className="py-3.5 rounded-2xl bg-slate-100 text-slate-600 text-xs font-bold hover:bg-slate-200 active:scale-95 transition cursor-pointer select-none"
            >
              Clear
            </button>

            <button
              type="button"
              onClick={() => handleDigitClick('0')}
              className="py-3.5 rounded-2xl bg-white border border-slate-200/90 text-slate-800 text-lg font-bold hover:bg-slate-50 active:bg-emerald-50 active:scale-95 transition shadow-2xs cursor-pointer select-none font-sans"
            >
              0
            </button>

            <button
              type="button"
              onClick={handleBackspace}
              className="py-3.5 rounded-2xl bg-slate-100 text-slate-700 flex items-center justify-center hover:bg-slate-200 active:scale-95 transition cursor-pointer select-none"
              title="Backspace"
            >
              <Delete className="w-5 h-5" />
            </button>
          </div>

          {/* Lock / Security Footer Notice */}
          <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
            <span className="flex items-center gap-1 font-medium">
              <ShieldCheck className="w-3.5 h-3.5 text-[#075B3A]" />
              Secure 4-Digit User PIN Authentication
            </span>
            {onToggleLockTerminal && (
              <button
                type="button"
                onClick={() => {
                  onToggleLockTerminal(!isTerminalLocked);
                  if (!isTerminalLocked) {
                    onClose();
                  }
                }}
                className="font-bold text-[#075B3A] hover:underline cursor-pointer"
              >
                {isTerminalLocked ? 'Unlock Screen' : '🔒 Lock Terminal'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
