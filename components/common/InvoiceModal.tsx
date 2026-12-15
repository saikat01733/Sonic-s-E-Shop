'use client';

import React from 'react';
import { OrderItem, SiteSettings } from '@/lib/types';
import { X, CheckCircle2, Printer, Star, FileDown } from 'lucide-react';
import { WhatsAppIcon, WHATSAPP_NUMBER_DISPLAY } from '@/components/common/WhatsAppFloat';
import { downloadOrderInvoicePdf } from '@/lib/pdf';

interface InvoiceModalProps {
  order: OrderItem | null;
  settings: SiteSettings;
  onClose: () => void;
  onOpenReview?: () => void;
}

export default function InvoiceModal({ order, settings, onClose, onOpenReview }: InvoiceModalProps) {
  if (!order) return null;

  const handlePrint = () => {
    window.print();
  };

  const handleWhatsAppHelp = () => {
    const pkgList = order.packages.map(p => p.name).join(', ');
    const customDetails = Object.entries(order.customData || {})
      .filter(([, v]) => Boolean(v))
      .map(([k, v]) => `${k}: ${v}`)
      .join(' | ');
    const phoneDigits = settings?.whatsappUrl?.replace(/\D/g, '') || '8801733185830';
    const text = [
      `🔔 New Order #${order.id}`,
      `Game: ${order.gameName}`,
      `Package: ${pkgList}`,
      `Total: ৳${order.totalAmount} (${order.paymentMethod}: ${order.senderLastDigits})`,
      customDetails ? `Details: ${customDetails}` : '',
    ]
      .filter(Boolean)
      .join('\n');
    window.open(`https://wa.me/${phoneDigits.length >= 11 ? phoneDigits : '8801733185830'}?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md">
      <div className="relative w-full max-w-md rounded-3xl bg-white border border-[#E2E8F0] p-6 shadow-2xl text-[#0F172A] space-y-4 max-h-[90vh] overflow-y-auto">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-[#475569] hover:text-[#0F172A] transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Invoice Header */}
        <div className="text-center border-b border-[#E2E8F0] pb-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center mx-auto mb-2">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <h3 className="text-base font-black uppercase tracking-wider text-[#0F172A]">{settings.siteName} Official Receipt</h3>
          <p className="text-xs text-[#475569] font-medium mt-0.5">অর্ডার সফলভাবে গ্রহণ করা হয়েছে!</p>
          <div className="inline-block px-3 py-1 rounded-full bg-slate-100 border border-[#E2E8F0] text-xs font-mono font-bold text-[#0F172A] mt-2">
            Order ID: <strong>{order.id}</strong>
          </div>
        </div>

        {/* Details List */}
        <div className="space-y-2 text-xs">
          <div className="flex justify-between py-1.5 border-b border-[#E2E8F0]">
            <span className="text-[#475569] font-medium">গেম / প্রোডাক্ট:</span>
            <span className="font-bold text-[#0F172A]">{order.gameName}</span>
          </div>

          <div className="flex justify-between py-1.5 border-b border-[#E2E8F0]">
            <span className="text-[#475569] font-medium">প্যাকেজ:</span>
            <span className="font-bold text-[#0F172A] text-right">{order.packages.map(p => p.name).join(', ')}</span>
          </div>

          <div className="flex justify-between py-1.5 border-b border-[#E2E8F0]">
            <span className="text-[#475569] font-medium">পেমেন্ট মেথড:</span>
            <span className="font-bold text-[#0F172A]">{order.paymentMethod} (শেষ ৪ সংখ্যা: {order.senderLastDigits})</span>
          </div>

          {Object.entries(order.customData).map(([key, val]) => (
            <div key={key} className="flex justify-between py-1.5 border-b border-[#E2E8F0]">
              <span className="text-[#475569] font-medium capitalize">{key.replace('_', ' ')}:</span>
              <span className="font-mono font-bold text-[#0F172A]">{val}</span>
            </div>
          ))}

          <div className="flex justify-between py-1.5 border-b border-[#E2E8F0]">
            <span className="text-[#475569] font-medium">তারিখ:</span>
            <span className="text-[#1E293B] font-semibold">{order.date}</span>
          </div>

          <div className="flex justify-between py-2 border-t border-[#E2E8F0] text-sm font-black">
            <span className="text-[#0F172A]">মোট পরিশোধিত:</span>
            <span className="text-emerald-700">৳{order.totalAmount}</span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2">
          <button
            type="button"
            onClick={() => downloadOrderInvoicePdf(order, settings)}
            className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-[#E11D48] hover:bg-[#FF2D55] text-white text-white-force text-xs font-bold transition-colors cursor-pointer"
          >
            <FileDown className="w-3.5 h-3.5" />
            <span className="text-white-force">Download PDF</span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 border border-[#E2E8F0] text-[#0F172A] text-xs font-bold transition-colors cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-[#334155]" />
            <span>প্রিন্ট রসিদ</span>
          </button>

          <button
            type="button"
            onClick={handleWhatsAppHelp}
            className="col-span-2 sm:col-span-1 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-white text-white-force text-xs font-bold transition-colors cursor-pointer"
          >
            <WhatsAppIcon className="w-4 h-4 flex-shrink-0" />
            <span className="text-white-force">WhatsApp</span>
          </button>
        </div>

        {onOpenReview && !order.reviewed && (
          <button
            type="button"
            onClick={onOpenReview}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-800 text-xs font-extrabold transition-colors cursor-pointer"
          >
            <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
            <span>অর্ডার অভিজ্ঞতা রেটিং দিন (Write a Review)</span>
          </button>
        )}
      </div>
    </div>
  );
}
