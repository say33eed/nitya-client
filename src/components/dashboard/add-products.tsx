'use client';
import { FormSkeleton } from '@/components/loading';
import { notify } from '@/components/toast';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '../button';
import { Dropdown } from '../dropdown';
import { ProductGallery, type GalleryValue } from './product-gallery';
import { requestData, salePrice, type Product } from '@/lib/catalogue';
import './add-products.css';

type Options = { categories: string[]; storeName: string };
const emptyGallery: GalleryValue = { image: '', images: [] };
export type ManagedProduct = Product & { images?: string[] };
export function AddProducts({
  product,
  onSaved,
  onCancel,
}: { product?: ManagedProduct; onSaved?: () => void; onCancel?: () => void } = {}) {
  const [options, setOptions] = useState<Options | null>(null);
  const [revision, setRevision] = useState(0);
  const [gallery, setGallery] = useState<GalleryValue>(() =>
    product
      ? { image: product.image, images: product.images?.length ? product.images : [product.image] }
      : emptyGallery,
  );
  const [category, setCategory] = useState(product?.category ?? '');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setErrorState] = useState('');
  const setError = useCallback((message: string) => {
    setErrorState(message);
    if (message) notify('error', message);
  }, []);
  const setNotice = useCallback((message: string) => {
    if (message) notify('success', message);
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    requestData<Options>('/api/manager/products', { signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) setOptions(data);
      })
      .catch((e) => {
        if (!controller.signal.aborted)
          setError(e instanceof Error ? e.message : 'Unable to load product options.');
      });
    return () => controller.abort();
  }, [revision, setError]);
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || uploading || !options) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const field = (name: string) => String(data.get(name) ?? '').trim();
    const price = Number(field('price'));
    const discountedPrice = field('discountedPrice') ? Number(field('discountedPrice')) : null;
    const chosenCategory = category === '__new__' ? field('customCategory') : category;
    setNotice('');
    setError('');
    if (
      !gallery.image ||
      !chosenCategory ||
      (discountedPrice !== null && discountedPrice >= price)
    ) {
      setError(
        'Add a cover image, select a category and ensure the discounted price is below the regular price.',
      );
      return;
    }
    setSaving(true);
    try {
      const result = await requestData<{ category: string; storeName: string }>(
        product
          ? `/api/manager/products/${encodeURIComponent(product._id)}`
          : '/api/manager/products',
        {
          method: product ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...gallery,
            name: field('name'),
            description: field('description'),
            category: chosenCategory,
            storeName: options.storeName || field('storeName'),
            unit: field('unit'),
            price,
            discountedPrice,
            stock: Number(field('stock')),
          }),
        },
      );
      setOptions({
        storeName: result.storeName,
        categories: [...new Set([...options.categories, result.category])].sort(),
      });
      if (product) {
        onSaved?.();
        return;
      }
      form.reset();
      setGallery(emptyGallery);
      setCategory('');
      setNotice('Product added successfully.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to add product.');
    } finally {
      setSaving(false);
    }
  }
  return (
    <>
      <header className="workspace-heading">
        <h1>{product ? 'Edit product.' : 'Add products.'}</h1>
        <p className="muted-text">{product ? product.name : 'Grow your store catalogue.'}</p>
      </header>
      {!options ? (
        <section className="surface product-form-panel">
          {error ? (
            <>
              <p role="alert">{error}</p>
              <Button
                onClick={() => {
                  setError('');
                  setRevision((n) => n + 1);
                }}
              >
                Retry
              </Button>
            </>
          ) : (
            <FormSkeleton />
          )}
        </section>
      ) : (
        <form
          onInvalid={(event) => {
            event.preventDefault();
            const field = event.target;
            if (
              field instanceof HTMLInputElement ||
              field instanceof HTMLTextAreaElement ||
              field instanceof HTMLSelectElement
            )
              notify('error', field.validationMessage);
          }}
          className="product-create"
          onSubmit={save}
        >
          <ProductGallery
            value={gallery}
            onChange={setGallery}
            disabled={saving}
            onBusyChange={setUploading}
          />
          <section className="product-form-panel">
            <h2>Product information</h2>
            <label className="auth-label">
              Store name
              <input
                className="field"
                name="storeName"
                defaultValue={product?.storeName ?? options.storeName}
                readOnly={!!options.storeName}
                required
                minLength={2}
                maxLength={120}
                disabled={saving}
              />
            </label>
            <label className="auth-label">
              Product name
              <input
                className="field"
                name="name"
                defaultValue={product?.name}
                required
                minLength={2}
                maxLength={120}
                disabled={saving}
              />
            </label>
            <div className="auth-label">
              Category
              <Dropdown
                label="Category"
                value={category}
                onChange={setCategory}
                options={[
                  ...options.categories.map((value) => ({ value, label: value })),
                  { value: '__new__', label: 'Create new category' },
                ]}
                placeholder="Select category"
                disabled={saving}
              />
            </div>
            {category === '__new__' && (
              <label className="auth-label">
                New category
                <input
                  className="field"
                  name="customCategory"
                  required
                  minLength={2}
                  maxLength={60}
                  disabled={saving}
                />
              </label>
            )}
            <label className="auth-label">
              Description
              <textarea
                className="field"
                name="description"
                defaultValue={product?.description}
                required
                maxLength={3000}
                rows={4}
                disabled={saving}
              />
            </label>
          </section>
          <section className="product-form-panel product-pricing">
            <h2>Pricing &amp; inventory</h2>
            <div className="product-fields">
              <label className="auth-label">
                Regular price (৳)
                <input
                  className="field"
                  name="price"
                  defaultValue={product?.price}
                  type="number"
                  min="0.01"
                  max="1000000"
                  step="0.01"
                  required
                  disabled={saving}
                />
              </label>
              <label className="auth-label">
                Discounted price (optional)
                <input
                  className="field"
                  name="discountedPrice"
                  defaultValue={product && product.discount > 0 ? salePrice(product) : undefined}
                  type="number"
                  min="0.01"
                  max="1000000"
                  step="0.01"
                  disabled={saving}
                />
              </label>
              <label className="auth-label">
                Unit
                <input
                  className="field"
                  name="unit"
                  defaultValue={product?.unit}
                  placeholder="1 kg"
                  required
                  maxLength={40}
                  disabled={saving}
                />
              </label>
              <label className="auth-label">
                Available stock
                <input
                  className="field"
                  name="stock"
                  defaultValue={product?.stock}
                  type="number"
                  min="0"
                  max="1000000"
                  step="1"
                  required
                  disabled={saving}
                />
              </label>
            </div>
          </section>
          <div className="product-submit">
            <Button type="submit" variant="accent" size="lg" loading={saving} disabled={uploading}>
              <Plus size={18} />
              {product ? 'Save changes' : 'Add product'}
            </Button>
            {product && (
              <Button
                type="button"
                variant="outline"
                disabled={saving || uploading}
                onClick={onCancel}
              >
                Cancel
              </Button>
            )}
          </div>
        </form>
      )}
    </>
  );
}
