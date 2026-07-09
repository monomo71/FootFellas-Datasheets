import { useEffect, useMemo, useRef, useState } from 'react';
import { Download, Eye, Search } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Card, CardContent } from '../ui/Card';
import { Dialog } from '../ui/Dialog';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { createDatasheetPdf, createDatasheetPdfBlob, getCategoryName, validateProductImages } from '../../lib/datasheetPdf';
import { useFootFellasStore } from '../../hooks/useFootFellasStore';

export function GalleryBrowser() {
  const state = useFootFellasStore();
  const [query, setQuery] = useState('');
  const [categoryId, setCategoryId] = useState('all');
  const [previewProductId, setPreviewProductId] = useState<string | null>(null);
  const [previewPdfUrl, setPreviewPdfUrl] = useState<string | null>(null);
  const [previewPdfLoading, setPreviewPdfLoading] = useState(false);
  const previewUrlRef = useRef<string | null>(null);

  const products = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return state.products.filter((product) => {
      const text = [product.articleName, product.articleNumber, product.colour, getCategoryName(state.categories, product)].join(' ').toLowerCase();
      return product.status === 'published' && (categoryId === 'all' || product.categoryId === categoryId) && (!normalized || text.includes(normalized));
    });
  }, [categoryId, query, state.categories, state.products]);

  const preview = useMemo(
    () => state.products.find((product) => product.id === previewProductId) ?? null,
    [previewProductId, state.products],
  );

  async function downloadById(productId: string) {
    const product = state.products.find((item) => item.id === productId);

    if (!product) {
      toast.error('Product niet gevonden. Vernieuw de pagina en probeer opnieuw.');
      return;
    }

    const missing = validateProductImages(product);
    if (missing.length > 0) {
      toast.error(`Download niet beschikbaar. Ontbrekende foto's: ${missing.join(', ')}.`);
      return;
    }
    await createDatasheetPdf({ product, category: state.categories.find((category) => category.id === product.categoryId), settings: state.settings, requirements: state.requirements });
  }

  useEffect(() => {
    let cancelled = false;

    async function loadPreview() {
      if (!preview) {
        if (previewUrlRef.current) {
          URL.revokeObjectURL(previewUrlRef.current);
          previewUrlRef.current = null;
        }
        setPreviewPdfUrl(null);
        setPreviewPdfLoading(false);
        return;
      }

      setPreviewPdfLoading(true);
      setPreviewPdfUrl(null);
      try {
        const blob = await createDatasheetPdfBlob({
          product: preview,
          category: state.categories.find((category) => category.id === preview.categoryId),
          settings: state.settings,
          requirements: state.requirements,
        });
        if (cancelled) {
          return;
        }
        if (previewUrlRef.current) {
          URL.revokeObjectURL(previewUrlRef.current);
        }
        const nextUrl = URL.createObjectURL(blob);
        previewUrlRef.current = nextUrl;
        setPreviewPdfUrl(nextUrl);
      } catch {
        if (!cancelled) {
          toast.error('PDF preview kon niet worden geladen.');
        }
      } finally {
        if (!cancelled) {
          setPreviewPdfLoading(false);
        }
      }
    }

    void loadPreview();

    return () => {
      cancelled = true;
    };
  }, [preview, state.categories, state.requirements, state.settings]);

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
        previewUrlRef.current = null;
      }
    };
  }, []);

  return (
    <>
      <div className="mb-4 grid gap-3 md:grid-cols-[1fr_260px]">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <Input className="pl-9" placeholder="Zoek op product, artikelnummer of categorie" value={query} onChange={(event) => setQuery(event.target.value)} />
        </div>
        <Select value={categoryId} onChange={(event) => setCategoryId(event.target.value)}>
          <option value="all">Alle categorieën</option>
          {state.categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
        </Select>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {products.map((product) => {
          const image = product.images.find((item) => item.type === 'main');
          return (
            <Card key={`${product.id}-${product.articleNumber}-${product.updatedAt}`}>
              <div className="flex aspect-[4/3] items-center justify-center bg-[#f4f2f0]">
                {image ? <img src={image.url} alt={image.alt} className="h-full w-full object-contain" /> : <span className="text-sm text-slate-500">Geen thumbnail</span>}
              </div>
              <CardContent>
                <div className="mb-3 flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-semibold">{product.articleName}</h2>
                    <p className="text-sm text-slate-500">{product.articleNumber}</p>
                  </div>
                  <Badge tone="success">{product.protectionCategory}</Badge>
                </div>
                <p className="mb-4 text-sm text-slate-600">{getCategoryName(state.categories, product)}</p>
                <div className="flex gap-2">
                  <Button type="button" variant="secondary" onClick={() => setPreviewProductId(product.id)}><Eye className="h-4 w-4" /> Openen</Button>
                  <Button type="button" onClick={() => void downloadById(product.id)}><Download className="h-4 w-4" /> Download PDF</Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {products.length === 0 ? <div className="rounded-lg border border-dashed border-slate-300 bg-white p-10 text-center text-slate-500">Geen gepubliceerde datasheets gevonden.</div> : null}

      <Dialog open={preview != null} title={preview ? preview.articleName : 'Datasheet'} onOpenChange={(open) => !open && setPreviewProductId(null)}>
        {preview ? (
          <div className="space-y-4">
            <div className="flex justify-end">
              <Button type="button" onClick={() => void downloadById(preview.id)}>
                <Download className="h-4 w-4" />
                PDF downloaden
              </Button>
            </div>
            <div className="overflow-hidden rounded-md border border-[hsl(var(--border))] bg-slate-100">
              {previewPdfLoading ? (
                <div className="flex h-[80vh] items-center justify-center text-sm text-slate-500">PDF laden...</div>
              ) : previewPdfUrl ? (
                <iframe title={`PDF preview ${preview.articleName}`} src={previewPdfUrl} className="h-[80vh] w-full bg-white" />
              ) : null}
            </div>
          </div>
        ) : null}
      </Dialog>
    </>
  );
}
