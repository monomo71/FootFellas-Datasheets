import { Link } from 'react-router-dom';
import { FileText, Mail, Package, Tags } from 'lucide-react';
import { PageShell } from '../components/PageShell';
import { StatCard } from '../components/StatCard';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardHeader } from '../components/ui/Card';
import { EmptyTableRow, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/Table';
import { getCategoryName } from '../lib/datasheetPdf';
import { useFootFellasStore } from '../hooks/useFootFellasStore';

export function DashboardPage() {
  const state = useFootFellasStore();
  const published = state.products.filter((product) => product.status === 'published').length;
  const drafts = state.products.filter((product) => product.status === 'draft').length;
  const recentProducts = [...state.products].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 5);
  const recentMails = state.mailMessages.slice(0, 5);

  return (
    <PageShell title="Dashboard" description="Overzicht van FootFellas technical data sheets en mailactiviteit.">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Producten" value={String(state.products.length)} detail="Alle beheerde datasheets." />
        <StatCard label="Published" value={String(published)} detail="Zichtbaar in de PDF gallery." />
        <StatCard label="Drafts" value={String(drafts)} detail="Nog te controleren." />
        <StatCard label="Categorieën" value={String(state.categories.length)} detail="Beschikbaar als galleryfilter." />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.25fr_0.75fr]">
        <Card>
          <CardHeader
            title="Laatst gewijzigde producten"
            description="Snelle controle op status, categorie en update."
            action={<Link to="/products"><Button variant="secondary"><Package className="h-4 w-4" /> Products</Button></Link>}
          />
          <CardContent>
            <div className="overflow-x-auto rounded-md border border-[hsl(var(--border))]">
              <Table>
                <TableHeader><TableRow><TableHead>Product</TableHead><TableHead>Categorie</TableHead><TableHead>Status</TableHead><TableHead>Updated</TableHead></TableRow></TableHeader>
                <TableBody>
                  {recentProducts.map((product) => (
                    <TableRow key={product.id}>
                      <TableCell><div className="font-semibold">{product.articleName}</div><div className="text-xs text-slate-500">{product.articleNumber}</div></TableCell>
                      <TableCell>{getCategoryName(state.categories, product)}</TableCell>
                      <TableCell><Badge tone={product.status === 'published' ? 'success' : product.status === 'draft' ? 'warning' : 'neutral'}>{product.status}</Badge></TableCell>
                      <TableCell>{new Date(product.updatedAt).toLocaleDateString('nl-NL')}</TableCell>
                    </TableRow>
                  ))}
                  {recentProducts.length === 0 ? <EmptyTableRow colSpan={4}>Geen producten.</EmptyTableRow> : null}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader title="Snelle acties" description="Veelgebruikte workflows." />
            <CardContent>
              <div className="grid gap-2">
                <Link to="/products"><Button className="w-full justify-start"><FileText className="h-4 w-4" /> Datasheet beheren</Button></Link>
                <Link to="/gallery"><Button className="w-full justify-start" variant="secondary"><Tags className="h-4 w-4" /> Gallery openen</Button></Link>
                <Link to="/mail"><Button className="w-full justify-start" variant="secondary"><Mail className="h-4 w-4" /> Mail opstellen</Button></Link>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader title="Laatst verstuurde mails" description="Mock mailhistorie." />
            <CardContent>
              <div className="space-y-3">
                {recentMails.map((message) => (
                  <div key={message.id} className="rounded-md border border-[hsl(var(--border))] p-3 text-sm">
                    <div className="font-semibold">{message.subject}</div>
                    <div className="text-slate-500">{message.to}</div>
                    <Badge tone={message.status === 'sent' ? 'success' : message.status === 'failed' ? 'danger' : 'warning'}>{message.status}</Badge>
                  </div>
                ))}
                {recentMails.length === 0 ? <div className="rounded-md border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">Nog geen mails verstuurd.</div> : null}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </PageShell>
  );
}
