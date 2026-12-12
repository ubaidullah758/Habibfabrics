import React, { useState, useEffect } from 'react';
import { X, Printer, CheckCircle, MessageCircle, FileText } from 'lucide-react';
import { POSSaleRecord, WorkshopProfile } from '../types';
import { openWhatsAppLink } from '../utils/whatsapp';
import { 
  PrintSlipFormat, 
  PRINT_FORMAT_OPTIONS, 
  loadPrintFormat, 
  savePrintFormat 
} from '../utils/printSettings';

interface POSThermalSlipModalProps {
  isOpen: boolean;
  onClose: () => void;
  sale: POSSaleRecord | null;
  workshop: WorkshopProfile;
  onStartNewSale?: () => void;
}

export const POSThermalSlipModal: React.FC<POSThermalSlipModalProps> = ({
  isOpen,
  onClose,
  sale,
  workshop,
  onStartNewSale,
}) => {
  const [activeFormat, setActiveFormat] = useState<PrintSlipFormat>('thermal');

  useEffect(() => {
    if (isOpen) {
      setActiveFormat(loadPrintFormat());
    }
  }, [isOpen]);

  if (!isOpen || !sale) return null;

  const handleFormatChange = (fmt: PrintSlipFormat) => {
    setActiveFormat(fmt);
    savePrintFormat(fmt);
  };

  const handlePrint = () => {
    window.print();
  };

  const handleSendWhatsApp = () => {
    const shopName = workshop.shopName || 'HABIB FABRICS & TAILORING SHOP';
    const itemsList = sale.items
      .map(
        (i) =>
          `• ${i.item.name} (${i.quantity} ${i.item.unit}) @ Rs. ${i.unitPrice} = Rs. ${i.total.toLocaleString()}`
      )
      .join('\n');

    const msg =
      `*Assalam-o-Alaikum ${sale.customerName || 'Valued Customer'}!*\n\n` +
      `*${shopName}* Purchase Receipt:\n\n` +
      `*RECEIPT NO:* #POS-${sale.saleNumber}\n` +
      `*Date:* ${new Date(sale.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}\n` +
      `*Payment Method:* ${sale.paymentMethod}\n\n` +
      `*ITEMS:*\n` +
      `${itemsList}\n\n` +
      `*Total Amount: Rs. ${sale.totalAmount.toLocaleString()} PKR*\n\n` +
      `Thank you for your business!\n*${shopName}*\n` +
      `${workshop.mobile || workshop.phone ? `Phone: ${workshop.mobile || workshop.phone}\n` : ''}` +
      `${workshop.address ? `Address: ${workshop.address}` : ''}`;

    openWhatsAppLink(sale.customerMobile || '', msg);
  };

  return (
    <div className="fixed inset-0 z-[110] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 overflow-y-auto animate-in fade-in duration-200 font-sans">
      
      {/* Dynamic Print Styles for Thermal and A5 */}
      <style>{`
        @page {
          size: ${activeFormat === 'thermal' ? '80mm 210mm' : 'A5 portrait'};
          margin: ${activeFormat === 'thermal' ? '2mm' : '4mm'};
        }
        @media print {
          body * {
            visibility: hidden !important;
          }
          #print-area-wrapper, #print-area-wrapper * {
            visibility: visible !important;
          }
          #print-area-wrapper {
            position: fixed !important;
            left: 0 !important;
            top: 0 !important;
            margin: 0 !important;
            padding: ${activeFormat === 'thermal' ? '4mm' : '12mm'} !important;
            width: ${activeFormat === 'thermal' ? '80mm' : '148mm'} !important;
            background: #fff !important;
            color: #000 !important;
            font-size: ${activeFormat === 'thermal' ? '11px' : '12px'} !important;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>

      <div className={`bg-white rounded-2xl w-full ${
        activeFormat === 'thermal' ? 'max-w-xl' : 'max-w-4xl'
      } shadow-2xl border border-slate-200 overflow-hidden text-sm flex flex-col max-h-[95vh]`}>
        
        {/* Modal Top Bar */}
        <div className="p-4 bg-slate-900 text-white flex items-center justify-between no-print">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-5 h-5 text-emerald-400" />
            <h2 className="text-sm font-bold">Print Receipt Slip & Invoices</h2>
          </div>

          <div className="flex items-center gap-3">
            {/* 2 Format Quick Switcher: Thermal / A4 */}
            <div className="flex items-center bg-slate-800 rounded-xl p-1 border border-slate-700">
              {PRINT_FORMAT_OPTIONS.map((fmt) => (
                <button
                  key={fmt.id}
                  type="button"
                  onClick={() => handleFormatChange(fmt.id)}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                    activeFormat === fmt.id
                      ? 'bg-[#075B3A] text-white shadow-xs'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {fmt.title.split(' ')[0]} {fmt.id === 'a5' ? 'A5 Size' : 'POS'}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Live Receipt & Invoice Preview Area */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 bg-slate-100 flex items-center justify-center">
          
          <div id="print-area-wrapper" className={`w-full ${
            activeFormat === 'thermal' 
              ? 'max-w-[340px] bg-white p-5 rounded-xl shadow-md border border-slate-300 font-mono text-xs text-slate-800 space-y-3'
              : 'max-w-[760px] bg-white p-6 sm:p-8 rounded-xl shadow-md border border-slate-300 font-sans text-xs text-slate-800 space-y-5'
          }`}>

            {/* ========== FORMAT 1: THERMAL 80MM ========== */}
            {activeFormat === 'thermal' && (
              <>
                {/* Header */}
                <div className="text-center space-y-1 pb-3 border-b border-dashed border-slate-400">
                  <h1 className="font-bold text-base uppercase tracking-wider text-slate-900">
                    {workshop.shopName || 'HABIB FABRICS & TAILORING SHOP'}
                  </h1>
                  {workshop.address && <p className="text-[11px] text-slate-600">{workshop.address}</p>}
                  <p className="text-[11px] text-slate-600">
                    {workshop.mobile || workshop.phone ? `Phone: ${workshop.mobile || workshop.phone}` : ''}
                  </p>
                  <div className="pt-1">
                    <span className="inline-block px-2 py-0.5 rounded bg-slate-100 font-bold text-[10px] uppercase text-slate-800">
                      POS RETAIL SALE RECEIPT
                    </span>
                  </div>
                </div>

                {/* Receipt Details */}
                <div className="space-y-1 text-[11px] pb-2 border-b border-dashed border-slate-400">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Receipt No:</span>
                    <span className="font-bold text-slate-900">#POS-{sale.saleNumber || '000'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Date:</span>
                    <span>{new Date(sale.date).toLocaleString('en-US', { dateStyle: 'short', timeStyle: 'short' })}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Customer:</span>
                    <span className="font-semibold">{sale.customerName || 'Walk-in Customer'}</span>
                  </div>
                  {sale.customerMobile && (
                    <div className="flex justify-between">
                      <span className="text-slate-500">Contact:</span>
                      <span>{sale.customerMobile}</span>
                    </div>
                  )}
                  {sale.cashierName && (
                    <div className="flex justify-between">
                      <span className="text-slate-500">Billed By:</span>
                      <span className="font-semibold text-slate-800">{sale.cashierName}</span>
                    </div>
                  )}
                </div>

                {/* Items Table */}
                <div className="space-y-2 pb-3 border-b border-dashed border-slate-400">
                  <div className="flex justify-between font-bold text-[11px] text-slate-700 uppercase border-b border-slate-300 pb-1">
                    <span>Item Description</span>
                    <span>Total</span>
                  </div>
                  {sale.items.map((item, idx) => (
                    <div key={idx} className="space-y-0.5 text-[11px]">
                      <div className="flex justify-between font-semibold text-slate-900">
                        <span className="truncate max-w-[200px]">{item.item.name}</span>
                        <span>Rs. {item.total.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between text-[10px] text-slate-500 pl-2">
                        <span>{item.quantity} {item.item.unit} @ Rs. {item.unitPrice}</span>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Total Calculation */}
                <div className="space-y-1 text-[11px] pt-1">
                  <div className="flex justify-between text-slate-600">
                    <span>Subtotal:</span>
                    <span>Rs. {(sale.totalAmount + (sale.discount || 0)).toLocaleString()}</span>
                  </div>
                  {sale.discount > 0 && (
                    <div className="flex justify-between text-slate-600">
                      <span>Discount:</span>
                      <span>- Rs. {sale.discount.toLocaleString()}</span>
                    </div>
                  )}
                  <div className="flex justify-between font-bold text-sm text-slate-900 pt-1 border-t border-slate-300">
                    <span>Total Due:</span>
                    <span>Rs. {sale.totalAmount.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Amount Paid ({sale.paymentMethod}):</span>
                    <span className="font-bold text-emerald-800">Rs. {sale.paidAmount.toLocaleString()}</span>
                  </div>
                </div>

                {/* Footer */}
                <div className="text-center pt-3 border-t border-dashed border-slate-400 space-y-1">
                  <p className="font-semibold text-[11px] text-slate-700">Thank you for shopping with us!</p>
                  <p className="text-[10px] text-slate-500">HABIB FABRICS &amp; TAILORING SHOP</p>
                </div>
              </>
            )}

            {/* ========== FORMAT 2: A5 PROFESSIONAL CORPORATE INVOICE ========== */}
            {activeFormat === 'a5' && (
              <div className="space-y-6 font-sans">
                
                {/* Header Bar */}
                <div className="flex items-start justify-between border-b-2 border-[#0B1F3A] pb-5">
                  <div className="space-y-1 max-w-md">
                    <h1 className="text-2xl font-black text-[#0B1F3A] tracking-tight">
                      {workshop.shopName || 'HABIB FABRICS & TAILORING SHOP'}
                    </h1>
                    <p className="text-xs font-semibold text-[#A6770C]">
                      {workshop.tagline || 'Gents Specialist • Bespoke Tailoring & Fabrics'}
                    </p>
                    {workshop.address && <p className="text-xs text-slate-600">{workshop.address}</p>}
                    <p className="text-xs text-slate-600 font-mono">
                      Contact: {workshop.mobile || '+92 341 0004 294'}{workshop.phone ? ` | ${workshop.phone}` : ''}
                    </p>
                  </div>

                  <div className="text-right space-y-1">
                    <div className="inline-block px-3 py-1 rounded-md bg-[#0B1F3A] text-white font-black text-xs tracking-widest uppercase">
                      COMMERCIAL SALES INVOICE
                    </div>
                    <div className="font-mono text-sm font-bold text-slate-900 pt-1">
                      Invoice No: <span className="text-[#0B1F3A] font-black">#INV-{sale.saleNumber || '1001'}</span>
                    </div>
                    <p className="text-xs text-slate-600 font-mono">
                      Date: {new Date(sale.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                    </p>
                  </div>
                </div>

                {/* Billed To / Client & Payment Details */}
                <div className="grid grid-cols-2 gap-5 p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs">
                  <div>
                    <span className="font-black uppercase tracking-wider text-slate-400 block mb-1 text-[10px]">
                      CUSTOMER DETAILS:
                    </span>
                    <p className="font-bold text-base text-slate-900">{sale.customerName || 'Walk-in Customer'}</p>
                    {sale.customerMobile && (
                      <p className="text-slate-600 mt-0.5 font-mono text-xs font-semibold">Mobile: {sale.customerMobile}</p>
                    )}
                  </div>

                  <div className="text-right space-y-0.5">
                    <span className="font-black uppercase tracking-wider text-slate-400 block mb-1 text-[10px]">
                      PAYMENT & CASHIER:
                    </span>
                    <p className="font-bold text-slate-800">Payment Mode: {sale.paymentMethod}</p>
                    {sale.cashierName && (
                      <p className="text-xs text-slate-600 font-medium">
                        Cashier: <span className="font-bold text-slate-900">{sale.cashierName}</span>
                      </p>
                    )}
                    <p className="text-[#075B3A] font-bold text-xs">Payment Status: Paid</p>
                  </div>
                </div>

                {/* Professional Itemized Table */}
                <table className="w-full text-left text-xs border border-slate-200 rounded-xl overflow-hidden">
                  <thead className="bg-slate-900 text-white font-bold text-[11px] uppercase tracking-wider">
                    <tr>
                      <th className="py-3 px-3 text-center w-12">#</th>
                      <th className="py-3 px-3">Item Description</th>
                      <th className="py-3 px-3">Category</th>
                      <th className="py-3 px-3 text-center">Qty / Units</th>
                      <th className="py-3 px-3 text-right">Unit Price</th>
                      <th className="py-3 px-3 text-right">Total (PKR)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {sale.items.map((item, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/70">
                        <td className="py-3 px-3 text-center text-slate-500 font-mono">{idx + 1}</td>
                        <td className="py-3 px-3 font-bold text-slate-900">
                          {item.item.name}
                          {item.item.code && (
                            <span className="text-[10.5px] text-slate-400 font-mono ml-1.5 font-normal">[{item.item.code}]</span>
                          )}
                        </td>
                        <td className="py-3 px-3 text-slate-600 font-medium">{item.item.category}</td>
                        <td className="py-3 px-3 text-center font-mono font-bold text-slate-800">
                          {item.quantity} {item.item.unit}
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-slate-700">
                          Rs. {item.unitPrice.toLocaleString()}
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-bold text-slate-900">
                          Rs. {item.total.toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {/* Totals & Signature Block */}
                <div className="flex items-start justify-between gap-6 pt-2">
                  <div className="w-1/2 space-y-4">
                    <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/80 text-[11px] space-y-1">
                      <p className="font-bold text-slate-800">Invoice Terms & Policy:</p>
                      <p className="text-slate-600">1. Goods once sold can be exchanged within 7 days upon presenting this invoice.</p>
                      <p className="text-slate-600">2. Cut fabrics and customized tailoring goods are non-refundable.</p>
                    </div>
                    
                    <div className="pt-6 grid grid-cols-2 gap-4">
                      <div>
                        <div className="w-32 border-t border-slate-400 text-center text-[10px] text-slate-500 font-semibold pt-1">
                          Customer Signature
                        </div>
                      </div>
                      <div>
                        <div className="w-32 border-t border-slate-400 text-center text-[10px] text-slate-500 font-semibold pt-1">
                          Authorized Cashier
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="w-1/2 max-w-xs space-y-2 text-xs bg-slate-50 p-4 rounded-2xl border border-slate-200">
                    <div className="flex justify-between text-slate-600">
                      <span>Gross Subtotal:</span>
                      <span className="font-mono font-bold text-slate-900">
                        Rs. {(sale.totalAmount + (sale.discount || 0)).toLocaleString()}
                      </span>
                    </div>

                    {sale.discount > 0 && (
                      <div className="flex justify-between text-emerald-700 font-semibold">
                        <span>Discount Deducted:</span>
                        <span className="font-mono font-bold">- Rs. {sale.discount.toLocaleString()}</span>
                      </div>
                    )}

                    <div className="flex justify-between font-black text-base text-slate-900 border-t-2 border-slate-200 pt-2">
                      <span>Net Payable:</span>
                      <span className="font-mono text-[#075B3A]">Rs. {sale.totalAmount.toLocaleString()} PKR</span>
                    </div>

                    <div className="flex justify-between text-slate-600 text-[11px] pt-1.5 border-t border-slate-200">
                      <span>Amount Tendered:</span>
                      <span className="font-bold text-slate-900 font-mono">Rs. {sale.paidAmount.toLocaleString()}</span>
                    </div>
                  </div>
                </div>

                {/* Professional Footer Note */}
                <div className="text-center pt-4 border-t border-slate-200 text-slate-400 text-[10.5px]">
                  Thank you for your business! · Commercial Invoice #INV-{sale.saleNumber} · System Generated by DARZZY ERP
                </div>

              </div>
            )}

          </div>

        </div>

        {/* Action Buttons: Close, WhatsApp (Always Shown), Print Slip, New Sale */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 no-print">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-bold text-xs hover:bg-slate-100 transition cursor-pointer"
          >
            Close
          </button>

          <div className="flex items-center gap-2">
            {/* WhatsApp Button ALWAYS visible next to Print */}
            <button
              type="button"
              onClick={handleSendWhatsApp}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#075B3A] text-white font-bold text-xs shadow-xs hover:bg-[#064E31] transition cursor-pointer active:scale-95"
              title="Share receipt via WhatsApp"
            >
              <MessageCircle className="w-4 h-4 text-amber-300" />
              <span>WhatsApp</span>
            </button>

            {/* Print Button */}
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-slate-900 text-white font-bold text-xs shadow-md hover:bg-slate-800 transition cursor-pointer active:scale-95"
            >
              <Printer className="w-4 h-4 text-emerald-400" />
              <span>Print {activeFormat === 'thermal' ? 'Thermal Slip' : 'A4 Invoice'}</span>
            </button>

            {onStartNewSale && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onStartNewSale();
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 text-white font-bold text-xs shadow-xs hover:bg-amber-600 transition cursor-pointer"
              >
                <span>New Sale</span>
              </button>
            )}
          </div>
        </div>

      </div>
    </div>
  );
};
