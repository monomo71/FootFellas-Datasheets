import { useState } from 'react';
import { toast } from 'sonner';
import { Edit2, Plus, Trash2 } from 'lucide-react';
import { PageShell } from '../components/PageShell';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardHeader } from '../components/ui/Card';
import { Dialog } from '../components/ui/Dialog';
import { Input, Label } from '../components/ui/Input';
import { Textarea } from '../components/ui/Textarea';
import { EmptyTableRow, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/Table';
import { confirmAction } from '../components/ui/AlertDialog';
import { useFootFellasStore } from '../hooks/useFootFellasStore';
import { createCategory, deleteCategory, upsertCategory } from '../services/footfellasStore';
import type { Category } from '../types/footfellas';

function slugify(value: string) {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

export function CategoriesPage() {
  const { categories, products } = useFootFellasStore();
  const [editing, setEditing] = useState<Category | 'new' | null>(null);
  const [draft, setDraft] = useState({ name: '', slug: '', description: '', sortOrder: 1 });

  function openEditor(category: Category | 'new') {
    setEditing(category);
    setDraft(
      category === 'new'
        ? { name: '', slug: '', description: '', sortOrder: categories.length + 1 }
        : { name: category.name, slug: category.slug, description: category.description ?? '', sortOrder: category.sortOrder },
    );
  }

  function save() {
    if (!draft.name.trim()) {
      toast.error('Categorienaam is verplicht.');
      return;
    }

    if (editing && editing !== 'new') {
      upsertCategory({ ...editing, ...draft, slug: draft.slug || slugify(draft.name) });
      toast.success('Categorie opgeslagen.');
    } else {
      createCategory({ ...draft, slug: draft.slug || slugify(draft.name) });
      toast.success('Categorie aangemaakt.');
    }
    setEditing(null);
  }

  return (
    <PageShell title="Categories" description="Beheer categorieën voor adminfilters en de publieke PDF gallery.">
      <Card>
        <CardHeader title="Categoriebeheer" description="Naam, slug, beschrijving en sorteervolgorde." action={<Button onClick={() => openEditor('new')}><Plus className="h-4 w-4" /> Nieuwe categorie</Button>} />
        <CardContent>
          <div className="overflow-x-auto rounded-md border border-[hsl(var(--border))]">
            <Table>
              <TableHeader>
                <TableRow><TableHead>Sort</TableHead><TableHead>Naam</TableHead><TableHead>Slug</TableHead><TableHead>Beschrijving</TableHead><TableHead>Producten</TableHead><TableHead /></TableRow>
              </TableHeader>
              <TableBody>
                {[...categories].sort((a, b) => a.sortOrder - b.sortOrder).map((category) => (
                  <TableRow key={category.id}>
                    <TableCell>{category.sortOrder}</TableCell>
                    <TableCell className="font-semibold">{category.name}</TableCell>
                    <TableCell>{category.slug}</TableCell>
                    <TableCell>{category.description || '-'}</TableCell>
                    <TableCell>{products.filter((product) => product.categoryId === category.id).length}</TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-2">
                        <Button variant="secondary" onClick={() => openEditor(category)}><Edit2 className="h-4 w-4" /> Bewerken</Button>
                        <Button
                          variant="ghost"
                          onClick={() => {
                            if (confirmAction(`Categorie ${category.name} verwijderen? Producten verliezen dan hun categoriekoppeling.`)) {
                              deleteCategory(category.id);
                              toast.success('Categorie verwijderd.');
                            }
                          }}
                        >
                          <Trash2 className="h-4 w-4" /> Verwijderen
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
                {categories.length === 0 ? <EmptyTableRow colSpan={6}>Geen categorieën.</EmptyTableRow> : null}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <Dialog open={editing != null} title={editing === 'new' ? 'Nieuwe categorie' : 'Categorie bewerken'} onOpenChange={(open) => !open && setEditing(null)}>
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Naam"><Input value={draft.name} onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value, slug: current.slug || slugify(event.target.value) }))} /></Field>
          <Field label="Slug"><Input value={draft.slug} onChange={(event) => setDraft((current) => ({ ...current, slug: event.target.value }))} /></Field>
          <Field label="Sortering"><Input type="number" value={draft.sortOrder} onChange={(event) => setDraft((current) => ({ ...current, sortOrder: Number(event.target.value) }))} /></Field>
          <Field label="Beschrijving"><Textarea value={draft.description} onChange={(event) => setDraft((current) => ({ ...current, description: event.target.value }))} /></Field>
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setEditing(null)}>Annuleren</Button>
          <Button onClick={save}>Opslaan</Button>
        </div>
      </Dialog>
    </PageShell>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="space-y-1.5"><Label>{label}</Label>{children}</div>;
}
