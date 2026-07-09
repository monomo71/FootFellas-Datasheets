import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { Button } from '../ui/Button';
import { Checkbox } from '../ui/Checkbox';
import { Input, Label } from '../ui/Input';
import { Select } from '../ui/Select';
import { Textarea } from '../ui/Textarea';
import type {
  AdditionalRequirement,
  Category,
  CompanySettings,
  Product,
  ProductFormValues,
  ProductImage,
  ProductImageType,
  ProductLabelKey,
} from '../../types/footfellas';

const imageTypes: Array<{ type: ProductImageType; label: string }> = [
  { type: 'main', label: 'Hoofdfoto' },
  { type: 'detail1', label: 'Detailfoto 1' },
  { type: 'detail2', label: 'Detailfoto 2' },
  { type: 'detail3', label: 'Detailfoto 3' },
];

function normalizeOptionalUrl(value: string) {
  const trimmed = value.trim();

  if (!trimmed) {
    return '';
  }

  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

function isOptionalUrl(value: string) {
  if (!value) {
    return true;
  }

  try {
    new URL(value);
    return true;
  } catch {
    return false;
  }
}

const schema = z.object({
  articleName: z.string().min(1, 'Article name is verplicht'),
  articleNumber: z.string().min(1, 'Article number is verplicht'),
  colour: z.string().min(1, 'Colour is verplicht'),
  sizeRange: z.string().min(1, 'Size range is verplicht'),
  appliedStandard: z.string().min(1, 'Applied standard is verplicht'),
  safetyClass: z.string().min(1, 'Safety class is verplicht'),
  protectionCategory: z.string().min(1, 'Protection category is verplicht'),
  protectionCodes: z.string().min(1, 'Protection codes zijn verplicht'),
  upper: z.string().min(1, 'Upper is verplicht'),
  lining: z.string().min(1, 'Lining is verplicht'),
  outsole: z.string().min(1, 'Outsole is verplicht'),
  toecap: z.string().min(1, 'Toecap is verplicht'),
  insole: z.string().min(1, 'Insole is verplicht'),
  inlaySole: z.string().min(1, 'Inlay sole is verplicht'),
  versionNumber: z.string().min(1, 'Version number is verplicht'),
  productUrl: z.string().transform(normalizeOptionalUrl).refine(isOptionalUrl, 'Gebruik een geldige URL of laat dit veld leeg'),
  categoryId: z.string().min(1, 'Categorie is verplicht'),
  labelKey: z.enum(['men', 'women']),
  additionalRequirementIds: z.array(z.string()),
  status: z.enum(['draft', 'published', 'archived']),
});

type FormValues = z.infer<typeof schema>;

function imageRecord(product?: Product): ProductFormValues['images'] {
  return {
    main: product?.images.find((image) => image.type === 'main') ?? null,
    detail1: product?.images.find((image) => image.type === 'detail1') ?? null,
    detail2: product?.images.find((image) => image.type === 'detail2') ?? null,
    detail3: product?.images.find((image) => image.type === 'detail3') ?? null,
  };
}

function createImage(productId: string, type: ProductImageType, file: File, url: string): ProductImage {
  return {
    id: `${productId || 'draft'}-${type}-${Date.now().toString(36)}`,
    productId,
    type,
    url,
    fileName: file.name,
    alt: file.name.replace(/\.[^.]+$/, ''),
  };
}

async function fileToCompressedDataUrl(file: File) {
  const objectUrl = URL.createObjectURL(file);

  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const nextImage = new Image();
      nextImage.onload = () => resolve(nextImage);
      nextImage.onerror = reject;
      nextImage.src = objectUrl;
    });

    const maxDimension = 1200;
    const scale = Math.min(1, maxDimension / Math.max(image.width || 1, image.height || 1));
    const width = Math.max(1, Math.round((image.width || 1) * scale));
    const height = Math.max(1, Math.round((image.height || 1) * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');

    if (!context) {
      return fileToDataUrl(file);
    }

    context.fillStyle = '#f4f2f0';
    context.fillRect(0, 0, width, height);
    context.drawImage(image, 0, 0, width, height);
    return canvas.toDataURL('image/jpeg', 0.88);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function fileToDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export function ProductForm({
  product,
  categories,
  settings,
  requirements,
  onCancel,
  onSubmit,
}: {
  product?: Product;
  categories: Category[];
  settings: CompanySettings;
  requirements: AdditionalRequirement[];
  onCancel: () => void;
  onSubmit: (values: FormValues & { images: ProductFormValues['images'] }) => void;
}) {
  const [images, setImages] = useState<ProductFormValues['images']>(() => imageRecord(product));
  const [imageError, setImageError] = useState('');
  const defaultRequirementIds = useMemo(
    () => requirements.filter((requirement) => requirement.active).map((requirement) => requirement.id),
    [requirements],
  );
  const defaults = useMemo<FormValues>(
    () => ({
      articleName: product?.articleName ?? '',
      articleNumber: product?.articleNumber ?? '',
      colour: product?.colour ?? '',
      sizeRange: product?.sizeRange ?? '',
      appliedStandard: product?.appliedStandard ?? settings.defaultAppliedStandard,
      safetyClass: product?.safetyClass ?? 'Class I *',
      protectionCategory: product?.protectionCategory ?? 'S3S',
      protectionCodes: product?.protectionCodes ?? '',
      upper: product?.upper ?? '',
      lining: product?.lining ?? '',
      outsole: product?.outsole ?? '',
      toecap: product?.toecap ?? '',
      insole: product?.insole ?? '',
      inlaySole: product?.inlaySole ?? '',
      versionNumber: product?.versionNumber ?? 'v2601001',
      productUrl: product?.productUrl ?? 'https://www.footfellas.nl/products/',
      categoryId: product?.categoryId ?? categories[0]?.id ?? '',
      labelKey: product?.labelKey ?? 'men',
      additionalRequirementIds: product?.additionalRequirementIds ?? defaultRequirementIds,
      status: product?.status ?? 'draft',
    }),
    [categories, defaultRequirementIds, product, settings.defaultAppliedStandard],
  );

  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
    setValue,
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: defaults });

  const watchedStatus = watch('status');
  const watchedRequirementIds = watch('additionalRequirementIds');

  async function handleImage(type: ProductImageType, file?: File) {
    if (!file) {
      return;
    }

    try {
      const compressedUrl = await fileToCompressedDataUrl(file);
      setImages((current) => ({ ...current, [type]: createImage(product?.id ?? '', type, file, compressedUrl) }));
      setImageError('');
    } catch {
      const message = 'Afbeelding kon niet worden verwerkt. Gebruik PNG, JPG of WEBP.';
      setImageError(message);
      toast.error(message);
    }
  }

  return (
    <form
      className="space-y-6"
      onSubmit={handleSubmit(
        (values: FormValues) => {
          const missing = imageTypes.filter(({ type }) => !images[type]?.url);
          if (values.status === 'published' && missing.length > 0) {
            const message = `Voor publiceren en definitieve PDF zijn alle 4 foto's verplicht: ${missing.map((item) => item.label).join(', ')}.`;
            setImageError(message);
            toast.error(message);
            return;
          }
          onSubmit({ ...values, images });
        },
        (formErrors) => {
          const firstError = Object.values(formErrors).find((error) => error?.message)?.message;
          toast.error(firstError ? `Kan product niet opslaan: ${firstError}` : 'Kan product niet opslaan. Controleer de verplichte velden.');
        },
      )}
    >
      {Object.keys(errors).length > 0 ? (
        <div className="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <div className="font-semibold">Product is nog niet opgeslagen.</div>
          <div className="mt-1">Controleer de gemarkeerde velden en probeer opnieuw.</div>
        </div>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Field label="Article name" error={errors.articleName?.message}><Input {...register('articleName')} /></Field>
        <Field label="Article number" error={errors.articleNumber?.message}><Input {...register('articleNumber')} /></Field>
        <Field label="Colour" error={errors.colour?.message}><Input {...register('colour')} /></Field>
        <Field label="Size range" error={errors.sizeRange?.message}><Input {...register('sizeRange')} /></Field>
        <Field label="Applied standard" error={errors.appliedStandard?.message}><Input {...register('appliedStandard')} /></Field>
        <Field label="Safety class" error={errors.safetyClass?.message}><Input {...register('safetyClass')} /></Field>
        <Field label="Protection category" error={errors.protectionCategory?.message}><Input {...register('protectionCategory')} /></Field>
        <Field label="Extra protection codes" error={errors.protectionCodes?.message}><Input {...register('protectionCodes')} placeholder="SR-FO-HRO-LG-CI" /></Field>
        <Field label="Version number" error={errors.versionNumber?.message}><Input {...register('versionNumber')} /></Field>
        <Field label="Product URL" error={errors.productUrl?.message}><Input {...register('productUrl')} /></Field>
        <Field label="Categorie" error={errors.categoryId?.message}>
          <Select {...register('categoryId')}>
            {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
          </Select>
        </Field>
        <Field label="Label" error={errors.labelKey?.message}>
          <Select {...register('labelKey')}>
            <option value="men">{settings.labels.men.name || '#MEN'}</option>
            <option value="women">{settings.labels.women.name || '#WOMEN'}</option>
          </Select>
        </Field>
        <div className="md:col-span-2 xl:col-span-4">
          <div className="space-y-2">
            <Label>Additional requirements</Label>
            <p className="text-xs text-slate-500">Selecteer per product de codes die in de datasheet moeten verschijnen.</p>
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {requirements
                .slice()
                .sort((left, right) => left.sortOrder - right.sortOrder)
                .map((requirement) => {
                  const checked = watchedRequirementIds?.includes(requirement.id) ?? false;

                  return (
                    <label key={requirement.id} className="flex items-start gap-3 rounded-md border border-[hsl(var(--border))] bg-white px-3 py-2">
                      <Checkbox
                        checked={checked}
                        onChange={(event) => {
                          const next = event.target.checked
                            ? [...(watchedRequirementIds ?? []), requirement.id]
                            : (watchedRequirementIds ?? []).filter((id) => id !== requirement.id);
                          setValue('additionalRequirementIds', next, { shouldDirty: true, shouldTouch: true, shouldValidate: true });
                        }}
                      />
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-slate-800">{requirement.code}</div>
                        <div className="text-xs text-slate-500">{requirement.description}</div>
                      </div>
                    </label>
                  );
                })}
            </div>
          </div>
        </div>
        <Field label="Status" error={errors.status?.message}>
          <Select {...register('status')}>
            <option value="draft">Draft</option>
            <option value="published">Published</option>
            <option value="archived">Archived</option>
          </Select>
        </Field>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Upper" error={errors.upper?.message}><Textarea {...register('upper')} /></Field>
        <Field label="Lining" error={errors.lining?.message}><Textarea {...register('lining')} /></Field>
        <Field label="Outsole" error={errors.outsole?.message}><Textarea {...register('outsole')} /></Field>
        <Field label="Toecap" error={errors.toecap?.message}><Textarea {...register('toecap')} /></Field>
        <Field label="Insole" error={errors.insole?.message}><Textarea {...register('insole')} /></Field>
        <Field label="Inlay sole" error={errors.inlaySole?.message}><Textarea {...register('inlaySole')} /></Field>
      </div>

      <div>
        <div className="mb-3 flex items-center justify-between gap-3">
          <h3 className="text-sm font-semibold">Productfoto's</h3>
          <span className="text-xs text-slate-500">{watchedStatus === 'published' ? 'Alle foto’s verplicht' : 'Verplicht voor definitieve PDF'}</span>
        </div>
        {imageError ? <div className="mb-3 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{imageError}</div> : null}
        <div className="grid gap-4 md:grid-cols-4">
          {imageTypes.map(({ type, label }) => (
            <label key={type} className="block rounded-lg border border-dashed border-slate-300 bg-slate-50 p-3">
              <span className="mb-2 block text-sm font-medium text-slate-700">{label}</span>
              <div
                className="mb-3 flex aspect-[4/3] items-center justify-center overflow-hidden rounded-md"
                style={{ backgroundColor: settings.datasheetColors.imageBackground }}
              >
                {images[type]?.url ? <img src={images[type]?.url} alt={images[type]?.alt ?? label} className="h-full w-full object-contain" /> : <span className="text-xs text-slate-500">Geen foto</span>}
              </div>
              <Input type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => void handleImage(type, event.target.files?.[0])} />
            </label>
          ))}
        </div>
      </div>

      <div className="flex justify-end gap-2 border-t border-[hsl(var(--border))] pt-4">
        <Button type="button" variant="secondary" onClick={onCancel}>Annuleren</Button>
        <Button type="submit">Product opslaan</Button>
      </div>
    </form>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      {children}
      {error ? <p className="text-xs text-rose-600">{error}</p> : null}
    </div>
  );
}
