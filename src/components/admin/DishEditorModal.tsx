import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ImagePlus, Upload, X } from 'lucide-react';
import {
  DIETARY_PROFILES,
  MENU_CATEGORIES,
  type DietaryProfile,
  type MenuCategory,
  type MenuItem,
} from '../../types/index.ts';
import { validateDishInput, type DishFormInput } from '../../utils/authHelpers.ts';
import { validateImageFile } from '../../utils/formatters.ts';
import { apiRequest } from '../../utils/apiClient.ts';
import { Input, Select, Textarea } from '../ui/Input.tsx';
import { Button } from '../ui/Button.tsx';
import { LuxuryImage } from '../ui/LuxuryImage.tsx';

interface DishEditorModalProps {
  open: boolean;
  editingItem: MenuItem | null;
  token: string;
  onClose: () => void;
  onSaved: (item: MenuItem, isEdit: boolean) => void;
}

const DEFAULT_IMAGES: Record<MenuCategory, string> = {
  Starter: '/src/assets/images/cat_starters_1794999618593.jpg',
  Seafood: '/src/assets/images/cat_seafood_1794999618593.jpg',
  'Main Course': '/src/assets/images/cat_main_course_1794999618593.jpg',
  'Dessert & Beverage': '/src/assets/images/cat_desserts_1794999618593.jpg',
};

export function DishEditorModal({
  open,
  editingItem,
  token,
  onClose,
  onSaved,
}: DishEditorModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState<DishFormInput>({
    name: '',
    description: '',
    category: 'Starter',
    price: '',
    image: DEFAULT_IMAGES.Starter,
    availability: true,
    featured: false,
    pairingNote: '',
    prepTime: '20 mins',
    dietary: '',
    originNote: '',
  });
  const [errors, setErrors] = useState<
    Partial<Record<keyof DishFormInput, string>>
  >({});
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setUploadError(null);
    setServerError(null);
    if (editingItem) {
      setForm({
        name: editingItem.name,
        description: editingItem.description,
        category: editingItem.category,
        price: String(editingItem.price),
        image: editingItem.image,
        availability: editingItem.availability,
        featured: editingItem.featured,
        pairingNote: editingItem.pairingNote ?? '',
        prepTime: editingItem.prepTime ?? '20 mins',
        dietary: editingItem.dietary ?? '',
        originNote: editingItem.originNote ?? '',
      });
    } else {
      setForm({
        name: '',
        description: '',
        category: 'Starter',
        price: '',
        image: DEFAULT_IMAGES.Starter,
        availability: true,
        featured: false,
        pairingNote: '',
        prepTime: '20 mins',
        dietary: '',
        originNote: '',
      });
    }
  }, [open, editingItem]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    const check = validateImageFile({ type: file.type, size: file.size });
    if (!check.valid) {
      setUploadError(check.error ?? 'Invalid image file.');
      return;
    }

    const body = new FormData();
    body.append('image', file);
    setUploading(true);
    try {
      const res = await apiRequest<{ url: string }>('/api/upload', {
        method: 'POST',
        token,
        body,
      });
      setForm((prev) => ({ ...prev, image: res.url }));
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Unable to upload photograph.',
      );
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setServerError(null);
    const validationErrors = validateDishInput(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }
    setErrors({});
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        description: form.description.trim(),
        category: form.category,
        price: Number(form.price),
        image: form.image.trim(),
        availability: form.availability,
        featured: form.featured,
        pairingNote: form.pairingNote?.trim() || undefined,
        prepTime: form.prepTime?.trim() || '20 mins',
        dietary: (form.dietary || undefined) as DietaryProfile | undefined,
        originNote: form.originNote?.trim() || undefined,
      };

      if (editingItem) {
        const res = await apiRequest<{ item: MenuItem }>(
          `/api/menu/${encodeURIComponent(editingItem.id)}`,
          {
            method: 'PATCH',
            token,
            body: JSON.stringify(payload),
          },
        );
        onSaved(res.item, true);
      } else {
        const res = await apiRequest<{ item: MenuItem }>('/api/menu', {
          method: 'POST',
          token,
          body: JSON.stringify(payload),
        });
        onSaved(res.item, false);
      }
      onClose();
    } catch (err) {
      setServerError(
        err instanceof Error ? err.message : 'Unable to save menu dish.',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={editingItem ? `Edit ${editingItem.name}` : 'Add New Dish'}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="fixed inset-0 bg-obsidian/75 backdrop-blur-[4px]"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-xl border border-accent-copper/35 bg-forest p-6 shadow-2xl sm:p-8 space-y-6"
          >
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-forest-border">
              <div>
                <p className="text-xs font-medium text-accent-mint">
                  Culinary Catalog Studio
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-medium text-ink mt-0.5">
                  {editingItem ? 'Edit Dish Plate' : 'Compose New Dish'}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close dish editor"
                className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-forest-border bg-forest-inset text-ink-muted transition-colors hover:text-ink cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {serverError && (
              <div
                role="alert"
                className="px-4 py-3 rounded-lg bg-red-950/30 border border-red-400/40 text-xs text-red-300"
              >
                {serverError}
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              {/* Photo Upload Studio */}
              <div className="p-4 rounded-xl bg-forest-inset border border-forest-border flex flex-col sm:flex-row items-start sm:items-center gap-4">
                <div className="w-28 h-24 rounded-lg overflow-hidden border border-forest-border bg-forest shrink-0">
                  <LuxuryImage
                    src={form.image}
                    alt={form.name || 'Dish photograph preview'}
                    fallbackTitle={form.name || 'Dish Preview'}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex-1 space-y-2 w-full">
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleFileChange}
                      className="sr-only"
                      id="dish-photo-upload"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={uploading}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-accent-copper text-forest-dark hover:bg-accent-copper-hover transition-colors cursor-pointer"
                    >
                      {uploading ? (
                        <>
                          <Upload className="w-3.5 h-3.5 animate-pulse" />
                          Uploading Photo...
                        </>
                      ) : (
                        <>
                          <ImagePlus className="w-3.5 h-3.5" />
                          Upload Dish Photo
                        </>
                      )}
                    </button>
                    <span className="text-xs text-ink-subtle">
                      JPG, PNG, or WEBP up to 5 MB
                    </span>
                  </div>
                  <input
                    type="text"
                    aria-label="Dish image path or URL"
                    value={form.image}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, image: e.target.value }))
                    }
                    placeholder="/uploads/... or /src/assets/images/..."
                    className="w-full px-3 py-1.5 text-xs bg-forest border border-forest-border rounded-lg text-ink-muted focus:outline-none focus:border-accent-copper"
                  />
                  {uploadError && (
                    <p className="text-xs text-red-300">{uploadError}</p>
                  )}
                  {errors.image && (
                    <p className="text-xs text-red-300">{errors.image}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  id="dish-name"
                  label="Dish Name"
                  placeholder="Charred Andaman Langoustine"
                  value={form.name}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, name: e.target.value }))
                  }
                  error={errors.name}
                />
                <Input
                  id="dish-price"
                  label="Price (INR ₹)"
                  type="number"
                  min={50}
                  max={50000}
                  placeholder="1850"
                  value={form.price}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, price: e.target.value }))
                  }
                  error={errors.price}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Select
                  id="dish-category"
                  label="Culinary Category"
                  value={form.category}
                  onChange={(e) => {
                    const nextCat = e.target.value as MenuCategory;
                    setForm((prev) => ({
                      ...prev,
                      category: nextCat,
                      image:
                        !editingItem &&
                        Object.values(DEFAULT_IMAGES).includes(prev.image)
                          ? DEFAULT_IMAGES[nextCat]
                          : prev.image,
                    }));
                  }}
                >
                  {MENU_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </Select>

                <Select
                  id="dish-dietary"
                  label="Dietary Profile"
                  value={form.dietary ?? ''}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      dietary: e.target.value as DietaryProfile | '',
                    }))
                  }
                >
                  <option value="">None Specified</option>
                  {DIETARY_PROFILES.map((prof) => (
                    <option key={prof} value={prof}>
                      {prof}
                    </option>
                  ))}
                </Select>

                <Input
                  id="dish-prep"
                  label="Prep Time"
                  placeholder="20 mins"
                  value={form.prepTime ?? ''}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, prepTime: e.target.value }))
                  }
                />
              </div>

              <Textarea
                id="dish-description"
                label="Culinary Description"
                rows={3}
                placeholder="Describe tasting notes, hearth preparation, and garnish provenance..."
                value={form.description}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, description: e.target.value }))
                }
                error={errors.description}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  id="dish-origin"
                  label="Provenance / Highlight Note"
                  placeholder="Hokkaido Dry-Pack"
                  value={form.originNote ?? ''}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, originNote: e.target.value }))
                  }
                />
                <Input
                  id="dish-pairing"
                  label="Sommelier Pairing Note"
                  placeholder="Puligny-Montrachet Premier Cru"
                  value={form.pairingNote ?? ''}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      pairingNote: e.target.value,
                    }))
                  }
                />
              </div>

              <div className="flex flex-wrap items-center gap-6 pt-1">
                <label className="inline-flex items-center gap-2 text-xs text-ink cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.availability}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        availability: e.target.checked,
                      }))
                    }
                    className="rounded border-forest-border bg-forest-inset accent-accent-copper"
                  />
                  Available for Evening Service
                </label>

                <label className="inline-flex items-center gap-2 text-xs text-ink cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.featured}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        featured: e.target.checked,
                      }))
                    }
                    className="rounded border-forest-border bg-forest-inset accent-accent-copper"
                  />
                  Mark as Chef Signature
                </label>
              </div>

              <div className="pt-4 border-t border-forest-border flex items-center justify-end gap-3">
                <Button type="button" variant="secondary" size="md" onClick={onClose}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="md" disabled={saving}>
                  {saving
                    ? 'Saving...'
                    : editingItem
                      ? 'Save Dish Changes'
                      : 'Publish to Menu'}
                </Button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
