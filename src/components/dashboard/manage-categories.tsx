'use client';
import { FailureState } from '@/components/failure-state';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import Image from 'next/image';
import { ImagePlus, Plus, Pencil, Trash2, X } from 'lucide-react';
import { Button } from '../button';
import { CategoryIcon, categoryIconOptions } from '../category-icon';
import { EmptyState } from '../empty-state';
import { CardSkeleton, FormSkeleton } from '../loading';
import { notify } from '../toast';
import { requestData } from '@/lib/catalogue';
import { ConfirmationDialog } from './confirmation-dialog';
import './manage-categories.css';

type Category = {
  name: string;
  image: string | null;
  cover: string | null;
  icon: string | null;
  count: number;
  editable: boolean;
  protected: boolean;
  scope: string;
};
type Choice = { url: string; label: string };

function CategoryPhoto({
  image,
  name,
  icon,
}: {
  image: string | null;
  name: string;
  icon: string | null;
}) {
  const [failed, setFailed] = useState(false);
  return (
    <span className="category-photo">
      {image && !failed ? (
        <Image
          src={image}
          alt=""
          fill
          unoptimized
          sizes="(max-width: 640px) 100vw, 300px"
          onError={() => setFailed(true)}
        />
      ) : (
        <CategoryIcon category={name} icon={icon} />
      )}
    </span>
  );
}

function CategoryEditor({
  item,
  base,
  role,
  onSaved,
  onClose,
}: {
  item: Category | null;
  base: string;
  role: 'manager' | 'admin';
  onSaved: () => void;
  onClose: () => void;
}) {
  const [name, setName] = useState(item?.name ?? '');
  const [image, setImage] = useState<string | null>(item?.cover ?? null);
  const [icon, setIcon] = useState<string | null>(item?.icon ?? null);
  const [choices, setChoices] = useState<Choice[] | null>(null);
  const [showChoices, setShowChoices] = useState(false);
  const [search, setSearch] = useState('');
  const [choiceError, setChoiceError] = useState('');
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const locked = busy || uploading;

  async function browse() {
    setShowChoices(true);
    if (choices) return;
    setChoiceError('');
    try {
      setChoices(await requestData<Choice[]>(base + '/images'));
    } catch (error) {
      setChoiceError(error instanceof Error ? error.message : 'Unable to load product images.');
      notify('error', error instanceof Error ? error.message : 'Unable to load product images.');
    }
  }

  async function upload(file: File) {
    if (locked) return;
    if (
      !['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type) ||
      !file.size ||
      file.size > 3 * 1024 * 1024
    ) {
      notify('error', 'Use JPEG, PNG, WebP or GIF up to 3 MiB.');
      return;
    }
    setUploading(true);
    try {
      const encoded = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('Could not read image.'));
        reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '');
        reader.readAsDataURL(file);
      });
      const { url } = await requestData<{ url: string }>(
        role === 'admin' ? '/api/admin/category-images' : '/api/manager/images',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ image: encoded, mime: file.type }),
        },
      );
      setImage(url);
      notify('success', 'Cover uploaded.');
    } catch (error) {
      notify('error', error instanceof Error ? error.message : 'Image upload failed.');
    } finally {
      setUploading(false);
    }
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (locked) return;
    if (name.trim().length < 2 || name.trim().length > 60) {
      notify('error', 'Enter a category name between 2 and 60 characters.');
      return;
    }
    setBusy(true);
    try {
      const result = await requestData<{ message: string }>(base, {
        method: item ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, original: item?.name, image, icon }),
      });
      notify('success', result.message);
      onSaved();
    } catch (error) {
      notify('error', error instanceof Error ? error.message : 'Unable to save category.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="surface category-editor">
      <div className="category-heading">
        <h2>{item ? 'Edit category' : 'New category'}</h2>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Close category editor"
          disabled={locked}
          onClick={onClose}
        >
          <X size={20} />
        </Button>
      </div>
      <form
        onSubmit={save}
        onInvalid={(event) => {
          event.preventDefault();
          if (event.target instanceof HTMLInputElement)
            notify('error', event.target.validationMessage);
        }}
      >
        <label className="auth-label">
          Category name
          <input
            className="field"
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
            minLength={2}
            maxLength={60}
            readOnly={item?.protected}
            disabled={locked}
          />
        </label>
        <div className="category-editor-grid">
          <div className="category-editor-part">
            <h3>Cover image</h3>
            <CategoryPhoto
              key={image ?? item?.image ?? ''}
              image={image ?? (item?.cover ? null : (item?.image ?? null))}
              name={name}
              icon={icon}
            />
            <p className="muted-text">
              {image ? 'Custom cover' : 'Automatic product cover · falls back to category icon'}
            </p>
            <input
              ref={input}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              hidden
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = '';
                if (file) void upload(file);
              }}
            />
            <div className="category-actions">
              <Button
                variant="outline"
                loading={uploading}
                disabled={busy}
                onClick={() => input.current?.click()}
              >
                <ImagePlus size={17} /> Upload cover
              </Button>
              <Button variant="outline" disabled={locked} onClick={() => void browse()}>
                Choose product image
              </Button>
              {image && (
                <Button variant="ghost" disabled={locked} onClick={() => setImage(null)}>
                  Use automatic cover
                </Button>
              )}
            </div>
          </div>
          <div className="category-editor-part">
            <h3>Category icon</h3>
            <p className="muted-text">Used in the shop aisles and navigation.</p>
            <div className="category-icon-grid">
              <Button
                variant={icon === null ? 'accent' : 'outline'}
                aria-pressed={icon === null}
                disabled={locked}
                onClick={() => setIcon(null)}
              >
                <CategoryIcon category={name} /> Auto
              </Button>
              {categoryIconOptions.map((option) => (
                <Button
                  key={option.value}
                  variant={icon === option.value ? 'accent' : 'outline'}
                  aria-pressed={icon === option.value}
                  disabled={locked}
                  onClick={() => setIcon(option.value)}
                >
                  <option.Icon size={20} /> {option.label}
                </Button>
              ))}
            </div>
          </div>
        </div>
        <div className="category-actions">
          <Button type="submit" variant="accent" loading={busy} disabled={uploading}>
            {item ? 'Save changes' : 'Create category'}
          </Button>
          <Button variant="outline" disabled={locked} onClick={onClose}>
            Cancel
          </Button>
        </div>
      </form>
      {showChoices && (
        <ConfirmationDialog
          label="Choose product image"
          busy={false}
          onClose={() => setShowChoices(false)}
        >
          <div className="category-heading">
            <h2>Choose product image</h2>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Close image picker"
              onClick={() => setShowChoices(false)}
            >
              <X size={20} />
            </Button>
          </div>
          <input
            className="field"
            aria-label="Search product images"
            placeholder="Search product images"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          {choiceError ? (
            <FailureState
              error={choiceError}
              title="Unable to load product images."
              retry={() => void browse()}
            />
          ) : !choices ? (
            <FormSkeleton />
          ) : (
            <div className="category-image-choices">
              {choices
                .filter((choice) => choice.label.toLowerCase().includes(search.toLowerCase()))
                .map((choice) => (
                  <Button
                    key={choice.url}
                    className="category-image-choice"
                    variant="outline"
                    onClick={() => {
                      setImage(choice.url);
                      setShowChoices(false);
                    }}
                  >
                    <CategoryPhoto image={choice.url} name={choice.label} icon={null} />
                    <span>{choice.label}</span>
                  </Button>
                ))}
              {!choices.some((choice) =>
                choice.label.toLowerCase().includes(search.toLowerCase()),
              ) && <p className="muted-text">No matching product images.</p>}
            </div>
          )}
        </ConfirmationDialog>
      )}
    </section>
  );
}

export function ManageCategories({ role }: { role: 'manager' | 'admin' }) {
  const base = '/api/' + role + '/categories';
  const [rows, setRows] = useState<Category[] | null>(null);
  const [revision, setRevision] = useState(0);
  const [error, setError] = useState('');
  const [editor, setEditor] = useState<Category | 'new' | null>(null);
  const [target, setTarget] = useState<Category | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    void requestData<Category[]>(base, { signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) {
          setRows(data);
          setError('');
        }
      })
      .catch((err) => {
        if (!controller.signal.aborted)
          setError(err instanceof Error ? err.message : 'Unable to load categories.');
      });
    return () => controller.abort();
  }, [base, revision]);

  function reload() {
    setRows(null);
    setError('');
    setRevision((value) => value + 1);
  }
  async function remove() {
    if (!target || deleting) return;
    setDeleting(true);
    try {
      const result = await requestData<{ moved: number }>(base, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: target.name }),
      });
      notify('success', `Category deleted. ${result.moved} product(s) moved to Miscellaneous.`);
      setTarget(null);
      reload();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Unable to delete category.');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <header className="workspace-heading category-heading">
        <div>
          <h1>Categories.</h1>
          <p className="muted-text">Organize products, covers and navigation icons.</p>
        </div>
        {!editor && (
          <Button variant="accent" onClick={() => setEditor('new')}>
            <Plus size={18} /> New category
          </Button>
        )}
      </header>
      {editor && (
        <CategoryEditor
          key={editor === 'new' ? 'new' : editor.name}
          item={editor === 'new' ? null : editor}
          base={base}
          role={role}
          onClose={() => setEditor(null)}
          onSaved={() => {
            setEditor(null);
            reload();
          }}
        />
      )}
      {error ? (
        <FailureState error={error} title="Unable to load categories." retry={reload} />
      ) : !rows ? (
        <div
          className="category-management-grid"
          role="status"
          aria-label="Loading categories"
          aria-busy="true"
        >
          {Array.from({ length: 4 }, (_, index) => (
            <CardSkeleton
              key={index}
              card="surface category-management-card"
              media="category-photo"
              kind="category"
            />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <EmptyState
          kind="categories"
          title="No categories yet."
          description="Create a category to organize your products."
        />
      ) : (
        <div className="category-management-grid">
          {rows.map((row) => (
            <article className="surface category-management-card" key={row.name}>
              <CategoryPhoto
                key={row.image ?? ''}
                image={row.image}
                name={row.name}
                icon={row.icon}
              />
              <div className="category-heading">
                <h2>{row.name}</h2>
                <CategoryIcon category={row.name} icon={row.icon} />
              </div>
              <p className="muted-text">
                {row.count} {row.count === 1 ? 'product' : 'products'} · {row.scope}
                {row.protected ? ' · Protected' : ''}
              </p>
              <div className="category-actions">
                {row.editable ? (
                  <>
                    <Button
                      variant="outline"
                      disabled={!!editor}
                      onClick={() => {
                        setEditor(row);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                    >
                      <Pencil size={16} /> Edit
                    </Button>
                    {!row.protected && (
                      <Button variant="ghost" disabled={!!editor} onClick={() => setTarget(row)}>
                        <Trash2 size={16} /> Delete
                      </Button>
                    )}
                  </>
                ) : (
                  <span className="muted-text">Managed by administrator</span>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
      {target && (
        <ConfirmationDialog label="Delete category" busy={deleting} onClose={() => setTarget(null)}>
          <h2>Delete {target.name}?</h2>
          <p>
            All products in this category will move to Miscellaneous. Products, stock, carts and
            order history will not be deleted.
          </p>
          <div className="category-actions">
            <Button variant="destructive" loading={deleting} onClick={() => void remove()}>
              Delete category
            </Button>
            <Button variant="outline" disabled={deleting} onClick={() => setTarget(null)}>
              Cancel
            </Button>
          </div>
        </ConfirmationDialog>
      )}
    </>
  );
}
