'use client';
import { notify } from '@/components/toast';
import { useCallback, useRef, useState } from 'react';
import Image from 'next/image';
import { ArrowLeft, ArrowRight, ImagePlus, Star, X } from 'lucide-react';
import { Button } from '../button';
import { requestData } from '@/lib/catalogue';
import './product-gallery.css';
export type GalleryValue = { image: string; images: string[] };
export function ProductGallery({
  value,
  onChange,
  disabled = false,
  onBusyChange,
}: {
  value: GalleryValue;
  onChange: (value: GalleryValue) => void;
  disabled?: boolean;
  onBusyChange?: (busy: boolean) => void;
}) {
  const [busy, setBusy] = useState(false);
  const setError = useCallback((message: string) => {
    if (message) notify('error', message);
  }, []);
  const input = useRef<HTMLInputElement>(null);
  const gallery = value.images.length ? value.images : value.image ? [value.image] : [];
  function update(images: string[], image = value.image) {
    onChange({ images, image: images.includes(image) ? image : (images[0] ?? '') });
  }
  async function upload(selected: File[]) {
    if (!selected.length || busy || disabled) return;
    setError('');
    if (gallery.length + selected.length > 10) {
      setError('Maximum 10 images.');
      return;
    }
    if (
      selected.some(
        (file) =>
          !['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type) ||
          file.size > 3 * 1024 * 1024 ||
          !file.size,
      )
    ) {
      setError('Use JPEG, PNG, WebP or GIF up to 3 MiB.');
      return;
    }
    setBusy(true);
    onBusyChange?.(true);
    const images = [...gallery];
    try {
      for (const file of selected) {
        const image = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onerror = () => reject(new Error('Could not read image.'));
          reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '');
          reader.readAsDataURL(file);
        });
        const result = await requestData<{ url: string }>('/api/manager/images', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ image, mime: file.type }),
        });
        if (!images.includes(result.url)) images.push(result.url);
        update([...images], value.image || images[0]);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Upload failed.');
    } finally {
      setBusy(false);
      onBusyChange?.(false);
    }
  }
  function move(index: number, offset: number) {
    const images = [...gallery];
    const item = images[index];
    if (!item || index + offset < 0 || index + offset >= images.length) return;
    images.splice(index, 1);
    images.splice(index + offset, 0, item);
    update(images);
  }
  return (
    <section className="product-gallery" aria-label="Product images">
      <h2>Product images</h2>
      <p className="muted-text">{gallery.length}/10 · JPEG, PNG, WebP or GIF · 3 MiB each</p>
      {value.image && (
        <div className="gallery-cover">
          <Image
            src={value.image}
            alt="Product cover"
            fill
            unoptimized
            sizes="(max-width: 768px) 100vw, 600px"
          />
        </div>
      )}
      <div className="gallery-grid">
        {gallery.map((url, index) => (
          <div className="gallery-item" key={url}>
            <div className="gallery-thumb">
              <Image src={url} alt={`Product image ${index + 1}`} fill unoptimized sizes="160px" />
            </div>
            <Button
              size="sm"
              variant={url === value.image ? 'accent' : 'outline'}
              disabled={busy || disabled}
              onClick={() => update(gallery, url)}
              aria-pressed={url === value.image}
            >
              <Star size={14} />
              {url === value.image ? 'Cover' : 'Set cover'}
            </Button>
            <div className="gallery-actions">
              <Button
                size="icon"
                variant="ghost"
                aria-label="Move image left"
                disabled={busy || disabled || index === 0}
                onClick={() => move(index, -1)}
              >
                <ArrowLeft size={16} />
              </Button>
              <Button
                size="icon"
                variant="ghost"
                aria-label="Move image right"
                disabled={busy || disabled || index === gallery.length - 1}
                onClick={() => move(index, 1)}
              >
                <ArrowRight size={16} />
              </Button>
              <Button
                size="icon"
                variant="ghost"
                aria-label="Remove image"
                disabled={busy || disabled}
                onClick={() => update(gallery.filter((item) => item !== url))}
              >
                <X size={16} />
              </Button>
            </div>
          </div>
        ))}
      </div>
      <input
        ref={input}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp,image/gif"
        hidden
        onChange={(event) => {
          const selected = Array.from(event.target.files ?? []);
          event.target.value = '';
          void upload(selected);
        }}
      />
      <Button
        variant="outline"
        loading={busy}
        disabled={disabled || gallery.length >= 10}
        onClick={() => input.current?.click()}
      >
        <ImagePlus size={18} />
        {busy ? 'Uploading…' : 'Add images'}
      </Button>
    </section>
  );
}
