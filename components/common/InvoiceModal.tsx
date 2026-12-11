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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div className="dark-surface relative w-full max-w-md rounded-3xl bg-[#0d111a] border border-white/15 p-6 shadow-2xl text-white space-y-4 max-h-[90vh] overflow-y-auto">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-gray-300 hover:text-white transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Invoice Header */}
        <div className="text-center border-b border-white/10 pb-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center mx-auto mb-2">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <h3 className="text-base font-black uppercase tracking-wider">{settings.siteName} Official Receipt</h3>
          <p className="text-xs text-gray-400 mt-0.5">অর্ডার সফলভাবে গ্রহণ করা হয়েছে!</p>
          <div className="inline-block px-3 py-1 rounded-full bg-white/10 text-xs font-mono font-bold mt-2">
            Order ID: <strong>{order.id}</strong>
          </div>
        </div>

        {/* Details List */}
        <div className="space-y-2 text-xs">
          <div className="flex justify-between py-1 border-b border-white/5">
            <span className="text-gray-400">গেম:</span>
            <span className="font-bold">{order.gameName}</span>
          </div>

          <div className="flex justify-between py-1 border-b border-white/5">
            <span className="text-gray-400">প্যাকেজ:</span>
            <span className="font-bold text-right">{order.packages.map(p => p.name).join(', ')}</span>
          </div>

          <div className="flex justify-between py-1 border-b border-white/5">
            <span className="text-gray-400">পেমেন্ট মেথড:</span>
            <span className="font-bold">{order.paymentMethod} (শেষ ৪ সংখ্যা: {order.senderLastDigits})</span>
          </div>

          {Object.entries(order.customData).map(([key, val]) => (
            <div key={key} className="flex justify-between py-1 border-b border-white/5">
              <span className="text-gray-400 capitalize">{key}:</span>
              <span className="font-mono text-gray-200">{val}</span>
            </div>
          ))}

          <div className="flex justify-between py-1 border-b border-white/5">
            <span className="text-gray-400">তারিখ:</span>
            <span>{order.date}</span>
          </div>

          <div className="flex justify-between py-2 border-t border-white/10 text-sm font-extrabold">
            <span className="text-gray-200">মোট পরিশোধিত:</span>
            <span className="text-emerald-400">৳{order.totalAmount}</span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2">
          <button
            type="button"
            onClick={() => downloadOrderInvoicePdf(order, settings)}
            className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-colors cursor-pointer"
          >
            <FileDown className="w-3.5 h-3.5" />
            <span>Download PDF</span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-bold transition-colors cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-gray-300" />
            <span>প্রিন্ট রসিদ</span>
          </button>

          <button
            type="button"
            onClick={handleWhatsAppHelp}
            className="col-span-2 sm:col-span-1 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-white text-xs font-bold transition-colors cursor-pointer"
          >
            <WhatsAppIcon className="w-4 h-4 flex-shrink-0" />
            <span>WhatsApp</span>
          </button>
        </div>

        {onOpenReview && !order.reviewed && (
          <button
            type="button"
            onClick={onOpenReview}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-300 text-xs font-extrabold transition-colors cursor-pointer"
          >
            <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
            <span>অর্ডার অভিজ্ঞতা রেটিং দিন (Write a Review)</span>
          </button>
        )}
      </div>
    </div>
  );
}
