import { useMemo, useState } from 'react';
import { Loader2, Plus, Save, Trash2, UserCog, X } from 'lucide-react';
import { toast } from 'sonner';
import { PageShell } from '../components/PageShell';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardHeader } from '../components/ui/Card';
import { Input, Label } from '../components/ui/Input';
import { EmptyTableRow, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/Table';
import type { User as ManagedUser } from '../domain/catalog';
import { useAsyncData } from '../lib/useAsyncData';
import { createUser, deleteUser, fetchUsers, updateUser } from '../services/apiCatalogService';

type UserForm = {
  name: string;
  email: string;
  password: string;
  active: boolean;
};

const emptyForm: UserForm = {
  name: '',
  email: '',
  password: '',
  active: true,
};

export function UsersPage() {
  const [refreshKey, setRefreshKey] = useState(0);
  const [editingUser, setEditingUser] = useState<ManagedUser | null>(null);
  const [form, setForm] = useState<UserForm>(emptyForm);
  const [saving, setSaving] = useState(false);
  const { data: users, error } = useAsyncData(fetchUsers, [], [refreshKey]);

  const sortedUsers = useMemo(() => users.slice().sort((left, right) => left.name.localeCompare(right.name, 'nl-NL')), [users]);

  function startCreate() {
    setEditingUser(null);
    setForm(emptyForm);
  }

  function startEdit(user: ManagedUser) {
    setEditingUser(user);
    setForm({
      name: user.name,
      email: user.email,
      password: '',
      active: user.active,
    });
  }

  async function handleSubmit() {
    if (!form.name.trim()) {
      toast.error('Gebruikersnaam is verplicht.');
      return;
    }

    if (!editingUser && !form.password.trim()) {
      toast.error('Wachtwoord is verplicht voor nieuwe gebruikers.');
      return;
    }

    setSaving(true);
    try {
      if (editingUser) {
        await updateUser(editingUser.id, {
          name: form.name.trim(),
          email: form.email.trim(),
          ...(form.password.trim() ? { password: form.password } : {}),
          active: form.active,
        });
        toast.success('Gebruiker bijgewerkt.');
      } else {
        await createUser({
          name: form.name.trim(),
          email: form.email.trim(),
          password: form.password,
          role: 'ADMIN',
          active: form.active,
        });
        toast.success('Gebruiker aangemaakt.');
      }

      setRefreshKey((value) => value + 1);
      startCreate();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Opslaan mislukt.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(user: ManagedUser) {
    if (!confirm(`Gebruiker ${user.name} verwijderen?`)) {
      return;
    }

    try {
      await deleteUser(user.id);
      toast.success('Gebruiker verwijderd.');
      setRefreshKey((value) => value + 1);
      if (editingUser?.id === user.id) {
        startCreate();
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Verwijderen mislukt.');
    }
  }

  return (
    <PageShell title="Gebruikers" description="Gebruikers aanmaken en beheren. Nieuwe gebruikers krijgen standaard beheerrechten.">
      <Card>
        <CardHeader
          title="Gebruikers"
          description="Gebruikersnaam, optioneel e-mailadres voor reset en wachtwoordbeheer."
          action={<Button onClick={startCreate}><Plus className="h-4 w-4" /> Nieuwe gebruiker</Button>}
        />
        <CardContent>
          <div className="mb-5 rounded-md border border-[hsl(var(--border))] bg-slate-50 p-4">
            <div className="mb-3 flex items-center justify-between gap-3">
              <div className="text-sm font-medium">{editingUser ? 'Gebruiker bewerken' : 'Nieuwe gebruiker'}</div>
              {editingUser ? (
                <Button variant="ghost" onClick={startCreate} aria-label="Bewerken annuleren">
                  <X className="h-4 w-4" />
                </Button>
              ) : null}
            </div>
            <div className="grid gap-3 lg:grid-cols-[1.1fr_1fr_1fr_120px_auto] lg:items-end">
              <div className="space-y-2">
                <Label htmlFor="user-name">Gebruikersnaam</Label>
                <Input id="user-name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="user-email">E-mail</Label>
                <Input
                  id="user-email"
                  type="email"
                  value={form.email}
                  onChange={(event) => setForm({ ...form, email: event.target.value })}
                  placeholder="optioneel voor reset"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="user-password">Wachtwoord</Label>
                <Input
                  id="user-password"
                  type="password"
                  value={form.password}
                  onChange={(event) => setForm({ ...form, password: event.target.value })}
                  placeholder={editingUser ? 'Leeg laten = niet wijzigen' : 'Verplicht'}
                />
              </div>
              <label className="flex h-10 items-center gap-2 text-sm text-slate-700">
                <input type="checkbox" checked={form.active} onChange={(event) => setForm({ ...form, active: event.target.checked })} />
                Actief
              </label>
              <Button onClick={() => void handleSubmit()} disabled={saving}>
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                Opslaan
              </Button>
            </div>
          </div>

          {error ? (
            <div className="mb-4 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
              API niet bereikbaar, huidige gebruikerslijst kan niet worden opgehaald.
            </div>
          ) : null}

          <div className="overflow-hidden rounded-md border border-[hsl(var(--border))]">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Gebruikersnaam</TableHead>
                  <TableHead>E-mail</TableHead>
                  <TableHead>Rechten</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Acties</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sortedUsers.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell className="font-medium">{user.name}</TableCell>
                    <TableCell>{user.email || '-'}</TableCell>
                    <TableCell><Badge>{user.role}</Badge></TableCell>
                    <TableCell><Badge tone={user.active ? 'success' : 'danger'}>{user.active ? 'Actief' : 'Geblokkeerd'}</Badge></TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex gap-2">
                        <Button variant="ghost" aria-label="Gebruiker bewerken" onClick={() => startEdit(user)}>
                          <UserCog className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" aria-label="Gebruiker verwijderen" onClick={() => void handleDelete(user)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
                {sortedUsers.length === 0 ? <EmptyTableRow colSpan={5}>Nog geen gebruikers aangemaakt.</EmptyTableRow> : null}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </PageShell>
  );
}
