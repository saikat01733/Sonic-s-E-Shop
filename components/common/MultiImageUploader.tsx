'use client';

import React, { useState, useRef } from 'react';
import { UploadCloud, X, RefreshCw, Plus, ArrowLeft } from 'lucide-react';

interface MultiImageUploaderProps {
  images: string[];
  onChange: (images: string[]) => void;
  label?: string;
  hint?: string;
}

export function MultiImageUploader({
  images,
  onChange,
  label = 'Product Gallery Photos (Multiple Upload)',
  hint = 'Select multiple PNG/JPG/WEBP photos at once — they will appear as a scrollable gallery',
}: MultiImageUploaderProps) {
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState('');
  const [error, setError] = useState('');
  const [manualUrl, setManualUrl] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const compressLargeImage = (file: File): Promise<File> => {
    if (file.size <= 900 * 1024 || file.type === 'image/gif' || file.type === 'image/svg+xml') {
      return Promise.resolve(file);
    }
    return new Promise(resolve => {
      const img = new Image();
      const objectUrl = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(objectUrl);
        const maxDim = 1920;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(file);
        ctx.drawImage(img, 0, 0, width, height);
        const outputType = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        canvas.toBlob(
          blob => resolve(blob ? new File([blob], file.name, { type: blob.type }) : file),
          outputType,
          0.85
        );
      };
      img.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        resolve(file);
      };
      img.src = objectUrl;
    });
  };

  const handleFilesChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setError('');
    setUploading(true);
    const uploadedUrls: string[] = [];

    try {
      for (let i = 0; i < files.length; i++) {
        setUploadProgress(`Uploading ${i + 1}/${files.length}...`);
        const prepared = await compressLargeImage(files[i]);
        const formData = new FormData();
        formData.append('file', prepared);
        const res = await fetch('/api/upload', { method: 'POST', body: formData });
        const json = await res.json();
        if (!res.ok || !json.success || !json.url) {
          throw new Error(json.error || `Failed to upload ${files[i].name}`);
        }
        uploadedUrls.push(json.url);
      }
      onChange([...images, ...uploadedUrls]);
    } catch (err: any) {
      setError(err?.message || 'Upload failed');
    } finally {
      setUploading(false);
      setUploadProgress('');
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleAddUrl = () => {
    const trimmed = manualUrl.trim();
    if (!trimmed) return;
    if (!images.includes(trimmed)) {
      onChange([...images, trimmed]);
    }
    setManualUrl('');
  };

  const removeAt = (idx: number) => {
    onChange(images.filter((_, i) => i !== idx));
  };

  const moveFirst = (idx: number) => {
    if (idx === 0) return;
    const next = [...images];
    const [picked] = next.splice(idx, 1);
    next.unshift(picked);
    onChange(next);
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="text-xs font-extrabold text-[#0F172A]">{label}</label>
        <button
          type="button"
          disabled={uploading}
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#E11D48] hover:bg-[#FF2D55] text-white text-[11px] font-extrabold shadow-sm cursor-pointer disabled:opacity-50"
        >
          {uploading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <UploadCloud className="w-3.5 h-3.5" />}
          <span>{uploading ? uploadProgress || 'Uploading...' : 'Upload Multiple Photos'}</span>
        </button>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="image/png,image/jpeg,image/webp,image/gif"
        onChange={handleFilesChange}
        className="hidden"
      />

      {error && (
        <div className="text-[11px] font-semibold text-rose-700 bg-rose-50 border border-rose-200 px-3 py-1.5 rounded-lg">
          {error}
        </div>
      )}

      {images.length > 0 ? (
        <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
          {images.map((url, idx) => (
            <div
              key={`${url}-${idx}`}
              className="relative aspect-square rounded-xl overflow-hidden border border-[#E2E8F0] bg-white group"
            >
              <img src={url} alt={`Product photo ${idx + 1}`} className="w-full h-full object-cover" />
              {idx === 0 ? (
                <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-[#E11D48] text-white text-[9px] font-black">
                  #1
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => moveFirst(idx)}
                  title="Move to #1"
                  className="absolute bottom-1 left-1 p-1 rounded bg-black/75 text-white text-[9px] font-bold hover:bg-[#E11D48] cursor-pointer"
                >
                  <ArrowLeft className="w-2.5 h-2.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => removeAt(idx)}
                title="Remove photo"
                className="absolute top-1 right-1 p-1 rounded-full bg-black/75 hover:bg-rose-600 text-white cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      ) : (
        <div
          onClick={() => !uploading && fileInputRef.current?.click()}
          className="border-2 border-dashed border-[#CBD5E1] hover:border-[#E11D48] rounded-xl p-4 text-center cursor-pointer bg-white transition-colors"
        >
          <UploadCloud className="w-5 h-5 text-[#E11D48] mx-auto mb-1" />
          <p className="text-[11px] font-bold text-[#1E293B]">Click to select multiple product images</p>
        </div>
      )}

      <div className="flex items-center gap-2">
        <input
          type="url"
          value={manualUrl}
          onChange={e => setManualUrl(e.target.value)}
          placeholder="Or paste image URL & click Add..."
          className="flex-1 px-3 py-1.5 rounded-xl bg-white border border-[#E2E8F0] text-xs text-[#0F172A] focus:outline-none focus:border-[#E11D48]"
        />
        <button
          type="button"
          onClick={handleAddUrl}
          className="px-3 py-1.5 rounded-xl bg-[#0F172A] hover:bg-[#E11D48] text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add</span>
        </button>
      </div>

      {hint && <p className="text-[10px] text-[#475569]">{hint}</p>}
    </div>
  );
}
