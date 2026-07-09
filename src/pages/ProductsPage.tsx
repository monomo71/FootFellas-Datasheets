import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { type ColumnDef, flexRender, getCoreRowModel, getSortedRowModel, useReactTable, type SortingState } from '@tanstack/react-table';
import { Copy, Download, Eye, FileText, Mail, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { ProductForm } from '../components/products/ProductForm';
import { DatasheetPreview } from '../components/pdf/DatasheetPreview';
import { PageShell } from '../components/PageShell';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardHeader } from '../components/ui/Card';
import { Dialog } from '../components/ui/Dialog';
import { DropdownMenu, DropdownMenuItem } from '../components/ui/DropdownMenu';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { EmptyTableRow, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/Table';
import { confirmAction } from '../components/ui/AlertDialog';
import { createDatasheetPdf, getCategoryName, validateProductImages } from '../lib/datasheetPdf';
import { useFootFellasStore } from '../hooks/useFootFellasStore';
import { createProduct, deleteProduct, duplicateProduct, productImagesFromRecord, upsertProduct } from '../services/footfellasStore';
import type { Product, ProductStatus } from '../types/footfellas';

const statusTone: Record<ProductStatus, 'neutral' | 'success' | 'warning'> = {
  draft: 'warning',
  published: 'success',
  archived: 'neutral',
};

export function ProductsPage() {
  const navigate = useNavigate();
  const state = useFootFellasStore();
  const [query, setQuery] = useState('');
  const [categoryId, setCategoryId] = useState('all');
  const [status, setStatus] = useState<ProductStatus | 'all'>('all');
  const [sorting, setSorting] = useState<SortingState>([{ id: 'updatedAt', desc: true }]);
  const [editing, setEditing] = useState<Product | 'new' | null>(null);
  const [preview, setPreview] = useState<Product | null>(null);

  const filteredProducts = useMemo(() => {
    const normalized = query.trim().toLowerCase();

    return state.products.filter((product) => {
      const matchesQuery =
        !normalized ||
        [
          product.articleName,
          product.articleNumber,
          product.colour,
          product.protectionCategory,
          getCategoryName(state.categories, product),
        ]
          .join(' ')
          .toLowerCase()
          .includes(normalized);
      const matchesCategory = categoryId === 'all' || product.categoryId === categoryId;
      const matchesStatus = status === 'all' || product.status === status;
      return matchesQuery && matchesCategory && matchesStatus;
    });
  }, [categoryId, query, state.categories, state.products, status]);

  async function downloadPdf(product: Product) {
    const missing = validateProductImages(product);

    if (missing.length > 0) {
      toast.error(`PDF kan niet definitief worden gegenereerd. Ontbrekende foto's: ${missing.join(', ')}.`);
      return;
    }

    await createDatasheetPdf({
      product,
      category: state.categories.find((category) => category.id === product.categoryId),
      settings: state.settings,
      requirements: state.requirements,
    });
    toast.success('PDF gegenereerd.');
  }

  function handleDeleteProduct(product: Product) {
    if (confirmAction(`Datasheet ${product.articleName} verwijderen?`)) {
      deleteProduct(product.id);
      toast.success('Datasheet verwijderd.');
    }
  }

  function handleDuplicateProduct(product: Product) {
    const copy = duplicateProduct(product.id);

    if (!copy) {
      toast.error('Product dupliceren mislukt.');
      return;
    }

    toast.success(`${product.articleName} gedupliceerd.`);
    setEditing(copy);
  }

  const columns = useMemo<ColumnDef<Product>[]>(
    () => [
      {
        accessorKey: 'articleName',
        header: 'Article name',
        cell: ({ row }) => (
          <div>
            <div className="font-semibold">{row.original.articleName}</div>
            <div className="text-xs text-slate-500">{row.original.protectionCategory} - {row.original.protectionCodes}</div>
          </div>
        ),
      },
      { accessorKey: 'articleNumber', header: 'Article number' },
      {
        id: 'category',
        header: 'Category',
        accessorFn: (product) => getCategoryName(state.categories, product),
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => <Badge tone={statusTone[row.original.status]}>{row.original.status}</Badge>,
      },
      {
        accessorKey: 'updatedAt',
        header: 'Updated date',
        cell: ({ row }) => new Date(row.original.updatedAt).toLocaleDateString('nl-NL'),
      },
      {
        id: 'actions',
        header: 'Acties',
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex flex-wrap items-center justify-end gap-2">
            <Button
              variant="secondary"
              className="h-8 px-2 text-xs"
              onClick={() => setEditing(row.original)}
              aria-label={`Datasheet ${row.original.articleName} aanpassen`}
            >
              <Pencil className="h-3.5 w-3.5" />
              Aanpassen
            </Button>
            <Button
              variant="secondary"
              className="h-8 px-2 text-xs"
              onClick={() => handleDuplicateProduct(row.original)}
              aria-label={`Datasheet ${row.original.articleName} dupliceren`}
            >
              <Copy className="h-3.5 w-3.5" />
              Dupliceren
            </Button>
            <Button
              variant="ghost"
              className="h-8 px-2 text-xs text-rose-700 hover:bg-rose-50"
              onClick={() => handleDeleteProduct(row.original)}
              aria-label={`Datasheet ${row.original.articleName} verwijderen`}
            >
              <Trash2 className="h-3.5 w-3.5" />
              Verwijderen
            </Button>
            <DropdownMenu>
              <DropdownMenuItem onClick={() => setPreview(row.original)}><Eye className="h-4 w-4" /> Bekijken</DropdownMenuItem>
              <DropdownMenuItem onClick={() => setPreview(row.original)}><FileText className="h-4 w-4" /> PDF preview</DropdownMenuItem>
              <DropdownMenuItem onClick={() => void downloadPdf(row.original)}><Download className="h-4 w-4" /> PDF downloaden</DropdownMenuItem>
              <DropdownMenuItem onClick={() => navigate(`/mail?product=${row.original.id}`)}><Mail className="h-4 w-4" /> Mailen</DropdownMenuItem>
            </DropdownMenu>
          </div>
        ),
      },
    ],
    [navigate, state.categories, state.requirements, state.settings],
  );

  const table = useReactTable({
    data: filteredProducts,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  return (
    <PageShell title="Products" description="Beheer FootFellas technical data sheets, productfoto's en PDF output.">
      <Card>
        <CardHeader
          title="Productoverzicht"
          description="Zoek, sorteer, filter en voer productacties uit."
          action={<Button onClick={() => setEditing('new')}><Plus className="h-4 w-4" /> Nieuw product</Button>}
        />
        <CardContent>
          <div className="mb-4 grid gap-3 lg:grid-cols-[1fr_220px_180px]">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <Input className="pl-9" placeholder="Snel zoeken op naam, artikelnummer, categorie of code" value={query} onChange={(event) => setQuery(event.target.value)} />
            </div>
            <Select value={categoryId} onChange={(event) => setCategoryId(event.target.value)}>
              <option value="all">Alle categorieën</option>
              {state.categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
            </Select>
            <Select value={status} onChange={(event) => setStatus(event.target.value as ProductStatus | 'all')}>
              <option value="all">Alle statussen</option>
              <option value="draft">Draft</option>
              <option value="published">Published</option>
              <option value="archived">Archived</option>
            </Select>
          </div>

          <div className="overflow-x-auto rounded-md border border-[hsl(var(--border))]">
            <Table>
              <TableHeader>
                {table.getHeaderGroups().map((headerGroup) => (
                  <TableRow key={headerGroup.id} className="hover:bg-slate-50">
                    {headerGroup.headers.map((header) => (
                      <TableHead key={header.id}>
                        {header.column.getCanSort() ? (
                          <button type="button" className="font-semibold" onClick={header.column.getToggleSortingHandler()}>
                            {flexRender(header.column.columnDef.header, header.getContext())}
                            {header.column.getIsSorted() === 'asc' ? ' ↑' : header.column.getIsSorted() === 'desc' ? ' ↓' : ''}
                          </button>
                        ) : (
                          flexRender(header.column.columnDef.header, header.getContext())
                        )}
                      </TableHead>
                    ))}
                  </TableRow>
                ))}
              </TableHeader>
              <TableBody>
                {table.getRowModel().rows.map((row) => (
                  <TableRow key={row.id}>
                    {row.getVisibleCells().map((cell) => (
                      <TableCell key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</TableCell>
                    ))}
                  </TableRow>
                ))}
                {table.getRowModel().rows.length === 0 ? <EmptyTableRow colSpan={columns.length}>Geen producten gevonden.</EmptyTableRow> : null}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <Dialog
        open={editing != null}
        title={editing === 'new' ? 'Nieuw product' : `Product bewerken: ${editing?.articleName}`}
        description="Vul de technische datasheetvelden en upload vier productfoto's."
        onOpenChange={(open) => !open && setEditing(null)}
      >
        <ProductForm
          key={editing && editing !== 'new' ? editing.id : 'new-product'}
          product={editing && editing !== 'new' ? editing : undefined}
          categories={state.categories}
          settings={state.settings}
          requirements={state.requirements}
          onCancel={() => setEditing(null)}
          onSubmit={(values) => {
            if (editing && editing !== 'new') {
              const product = upsertProduct({ ...editing, ...values, images: productImagesFromRecord(editing.id, values.images) });
              toast.success(`${product.articleName} opgeslagen.`);
            } else {
              const product = createProduct({ ...values, images: [] });
              upsertProduct({ ...product, images: productImagesFromRecord(product.id, values.images) });
              toast.success(`${product.articleName} aangemaakt.`);
            }
            setEditing(null);
          }}
        />
      </Dialog>

      <Dialog
        open={preview != null}
        title={preview ? `PDF preview: ${preview.articleName}` : 'PDF preview'}
        description="Browserpreview van de A4 datasheet-layout."
        onOpenChange={(open) => !open && setPreview(null)}
      >
        {preview ? (
          <div className="space-y-4">
            <div className="flex justify-end">
              <Button onClick={() => void downloadPdf(preview)}><Download className="h-4 w-4" /> PDF downloaden</Button>
            </div>
            <DatasheetPreview
              product={preview}
              category={state.categories.find((category) => category.id === preview.categoryId)}
              settings={state.settings}
              requirements={state.requirements}
            />
          </div>
        ) : null}
      </Dialog>
    </PageShell>
  );
}
