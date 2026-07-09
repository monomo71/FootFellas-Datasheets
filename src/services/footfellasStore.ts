import { initialFootFellasState } from '../data/footfellasMock';
import { clearAllProductImages, deleteProductImages, getProductImages, saveProductImages } from './footfellasImageStore';
import type {
  AdditionalRequirement,
  Category,
  CompanySettings,
  FootFellasState,
  MailMessage,
  MailTemplate,
  Product,
  ProductImage,
} from '../types/footfellas';

const STORAGE_KEY = 'footfellas-tds-state-v1';

function createId(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function cloneInitialState(): FootFellasState {
  return JSON.parse(JSON.stringify(initialFootFellasState)) as FootFellasState;
}

function stripImages(state: FootFellasState): FootFellasState {
  return {
    ...state,
    products: state.products.map((product) => ({ ...product, images: [] })),
  };
}

async function hydrateImages(state: FootFellasState): Promise<FootFellasState> {
  const initial = cloneInitialState();
  const products = await Promise.all(
    state.products.map(async (product) => {
      const images = await getProductImages(product.id);
      const seedProduct = initial.products.find((item) => item.id === product.id);
      return { ...product, images: images.length > 0 ? images : product.images.length > 0 ? product.images : seedProduct?.images ?? [] };
    }),
  );

  return { ...state, products };
}

export function readFootFellasState(): FootFellasState {
  const stored = window.localStorage.getItem(STORAGE_KEY);

  if (!stored) {
    return cloneInitialState();
  }

  try {
    const parsed = JSON.parse(stored) as Partial<FootFellasState>;
    const initial = cloneInitialState();
    const products = (parsed.products ?? initial.products).map((product) => ({
      ...product,
      labelKey: product.labelKey ?? 'men',
    })) as FootFellasState['products'];
    return {
      ...initial,
      ...parsed,
      products,
      settings: {
        ...initial.settings,
        ...(parsed.settings ?? {}),
        labels: {
          ...initial.settings.labels,
          ...(parsed.settings?.labels ?? {}),
        },
        smtp: {
          ...initial.settings.smtp,
          ...(parsed.settings?.smtp ?? {}),
        },
      },
    };
  } catch {
    return cloneInitialState();
  }
}

export function writeFootFellasState(state: FootFellasState) {
  const stripped = stripImages(state);
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stripped));
  const imageList = state.products.flatMap((product) => product.images);
  void saveProductImages(imageList)
    .catch((error) => {
      console.error('Productafbeeldingen konden niet worden opgeslagen.', error);
    })
    .finally(() => {
      window.dispatchEvent(new Event('footfellas-store'));
    });
}

export function resetFootFellasState() {
  void clearAllProductImages();
  writeFootFellasState(cloneInitialState());
}

export function upsertProduct(product: Product) {
  const state = readFootFellasState();
  const exists = state.products.some((item) => item.id === product.id);
  const nextProduct = { ...product, updatedAt: new Date().toISOString() };

  writeFootFellasState({
    ...state,
    products: exists ? state.products.map((item) => (item.id === product.id ? nextProduct : item)) : [nextProduct, ...state.products],
  });

  return nextProduct;
}

export function createProduct(input: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>) {
  const now = new Date().toISOString();
  return upsertProduct({
    ...input,
    id: createId('prod'),
    createdAt: now,
    updatedAt: now,
  });
}

export function duplicateProduct(productId: string) {
  const state = readFootFellasState();
  const source = state.products.find((item) => item.id === productId);

  if (!source) {
    return null;
  }

  const now = new Date().toISOString();
  const id = createId('prod');
  const copy: Product = {
    ...source,
    id,
    articleName: `${source.articleName} COPY`,
    articleNumber: `${source.articleNumber}-COPY`,
    status: 'draft',
    createdAt: now,
    updatedAt: now,
    images: source.images.map((image) => ({
      ...image,
      id: createId('img'),
      productId: id,
      alt: image.alt.replace(source.articleName, `${source.articleName} COPY`),
    })),
  };

  writeFootFellasState({ ...state, products: [copy, ...state.products] });
  return copy;
}

export function deleteProduct(productId: string) {
  const state = readFootFellasState();
  void deleteProductImages(productId);
  writeFootFellasState({ ...state, products: state.products.filter((item) => item.id !== productId) });
}

export function upsertCategory(category: Category) {
  const state = readFootFellasState();
  const exists = state.categories.some((item) => item.id === category.id);
  const next = { ...category, updatedAt: new Date().toISOString() };
  writeFootFellasState({
    ...state,
    categories: exists ? state.categories.map((item) => (item.id === category.id ? next : item)) : [...state.categories, next],
  });
  return next;
}

export function deleteCategory(categoryId: string) {
  const state = readFootFellasState();
  writeFootFellasState({
    ...state,
    categories: state.categories.filter((item) => item.id !== categoryId),
    products: state.products.map((product) => (product.categoryId === categoryId ? { ...product, categoryId: '' } : product)),
  });
}

export function createCategory(input: Omit<Category, 'id' | 'createdAt' | 'updatedAt'>) {
  const now = new Date().toISOString();
  return upsertCategory({ ...input, id: createId('cat'), createdAt: now, updatedAt: now });
}

export function updateSettings(settings: CompanySettings) {
  const state = readFootFellasState();
  writeFootFellasState({ ...state, settings });
}

export function upsertRequirement(requirement: AdditionalRequirement) {
  const state = readFootFellasState();
  const exists = state.requirements.some((item) => item.id === requirement.id);
  writeFootFellasState({
    ...state,
    requirements: exists
      ? state.requirements.map((item) => (item.id === requirement.id ? requirement : item))
      : [...state.requirements, requirement],
  });
}

export function deleteRequirement(requirementId: string) {
  const state = readFootFellasState();
  writeFootFellasState({
    ...state,
    requirements: state.requirements.filter((item) => item.id !== requirementId),
    products: state.products.map((product) => ({
      ...product,
      additionalRequirementIds: product.additionalRequirementIds.filter((id) => id !== requirementId),
    })),
  });
}

export function upsertMailTemplate(template: MailTemplate) {
  const state = readFootFellasState();
  const nextTemplate = { ...template, updatedAt: new Date().toISOString() };
  const templates = template.isDefault
    ? state.mailTemplates.map((item) => ({ ...item, isDefault: item.id === template.id ? true : false }))
    : state.mailTemplates;
  const exists = templates.some((item) => item.id === template.id);

  writeFootFellasState({
    ...state,
    mailTemplates: exists ? templates.map((item) => (item.id === template.id ? nextTemplate : item)) : [...templates, nextTemplate],
  });
}

export function createMailTemplate(input: Omit<MailTemplate, 'id' | 'createdAt' | 'updatedAt'>) {
  const now = new Date().toISOString();
  const template = { ...input, id: createId('tpl'), createdAt: now, updatedAt: now };
  upsertMailTemplate(template);
  return template;
}

export function deleteMailTemplate(templateId: string) {
  const state = readFootFellasState();
  writeFootFellasState({ ...state, mailTemplates: state.mailTemplates.filter((item) => item.id !== templateId) });
}

export function saveMailMessage(input: Omit<MailMessage, 'id' | 'createdAt'>) {
  const state = readFootFellasState();
  const message: MailMessage = { ...input, id: createId('mail'), createdAt: new Date().toISOString() };
  writeFootFellasState({ ...state, mailMessages: [message, ...state.mailMessages] });
  return message;
}

export function productImagesFromRecord(productId: string, images: Record<string, ProductImage | null>): ProductImage[] {
  return Object.values(images)
    .filter((image): image is ProductImage => image != null && Boolean(image.url))
    .map((image) => ({ ...image, productId }));
}

export async function loadFootFellasState() {
  const stored = readFootFellasState();

  const normalized = await hydrateImages(stored);

  const legacyHadImages = stored.products.some((product) => product.images.length > 0);
  if (legacyHadImages) {
    writeFootFellasState(normalized);
  }

  return normalized;
}
