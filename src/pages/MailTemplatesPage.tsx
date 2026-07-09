import { useState } from 'react';
import { Copy, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { PageShell } from '../components/PageShell';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardHeader } from '../components/ui/Card';
import { Input, Label } from '../components/ui/Input';
import { Textarea } from '../components/ui/Textarea';
import { confirmAction } from '../components/ui/AlertDialog';
import { useFootFellasStore } from '../hooks/useFootFellasStore';
import { createMailTemplate, deleteMailTemplate, upsertMailTemplate } from '../services/footfellasStore';
import type { MailTemplate } from '../types/footfellas';

export function MailTemplatesPage() {
  const { mailTemplates } = useFootFellasStore();
  const [selectedId, setSelectedId] = useState(mailTemplates[0]?.id ?? '');
  const selected = mailTemplates.find((template) => template.id === selectedId) ?? mailTemplates[0];

  function patch(template: MailTemplate, field: keyof MailTemplate, value: string | boolean) {
    upsertMailTemplate({ ...template, [field]: value });
  }

  function create() {
    const template = createMailTemplate({
      name: 'Nieuwe mailtemplate',
      subject: 'Technical Data Sheets FootFellas',
      introText: 'Hierbij ontvang je de gevraagde datasheets.',
      closingText: 'Met vriendelijke groet,',
      footerText: 'Dutch Footwear Masters bv',
      logoUrl: '/footfellas/logo.svg',
      headerColor: '#e7ded3',
      buttonColor: '#0a0b09',
      footerColor: '#f4f2f0',
      buttonText: '',
      isDefault: false,
    });
    setSelectedId(template.id);
  }

  function duplicate(template: MailTemplate) {
    const copy = createMailTemplate({ ...template, name: `${template.name} kopie`, isDefault: false });
    setSelectedId(copy.id);
    toast.success('Template gedupliceerd.');
  }

  return (
    <PageShell title="Mail Templates" description="Beheer professionele FootFellas HTML mailtemplates.">
      <div className="grid gap-4 xl:grid-cols-[320px_1fr]">
        <Card>
          <CardHeader title="Templates" action={<Button onClick={create}><Plus className="h-4 w-4" /> Nieuw</Button>} />
          <CardContent>
            <div className="space-y-2">
              {mailTemplates.map((template) => (
                <button
                  key={template.id}
                  type="button"
                  onClick={() => setSelectedId(template.id)}
                  className={`w-full rounded-md border p-3 text-left text-sm ${selected?.id === template.id ? 'border-[hsl(var(--primary))] bg-blue-50' : 'border-[hsl(var(--border))] bg-white hover:bg-slate-50'}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <strong>{template.name}</strong>
                    {template.isDefault ? <Badge tone="success">default</Badge> : null}
                  </div>
                  <div className="mt-1 text-slate-500">{template.subject}</div>
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        {selected ? (
          <div className="grid gap-4 xl:grid-cols-[1fr_0.8fr]">
            <Card>
              <CardHeader
                title="Template bewerken"
                description="Velden worden direct opgeslagen."
                action={
                  <div className="flex gap-2">
                    <Button variant="secondary" onClick={() => duplicate(selected)}><Copy className="h-4 w-4" /> Dupliceren</Button>
                    <Button
                      variant="ghost"
                      onClick={() => {
                        if (confirmAction(`Template ${selected.name} verwijderen?`)) {
                          deleteMailTemplate(selected.id);
                          setSelectedId('');
                        }
                      }}
                    >
                      <Trash2 className="h-4 w-4" /> Verwijderen
                    </Button>
                  </div>
                }
              />
              <CardContent>
                <div className="grid gap-4 md:grid-cols-2">
                  <Field label="Template naam"><Input value={selected.name} onChange={(event) => patch(selected, 'name', event.target.value)} /></Field>
                  <Field label="Standaard onderwerp"><Input value={selected.subject} onChange={(event) => patch(selected, 'subject', event.target.value)} /></Field>
                  <Field label="Logo"><Input value={selected.logoUrl} onChange={(event) => patch(selected, 'logoUrl', event.target.value)} /></Field>
                  <Color label="Header kleur" value={selected.headerColor} onChange={(value) => patch(selected, 'headerColor', value)} />
                  <Color label="Button kleur" value={selected.buttonColor} onChange={(value) => patch(selected, 'buttonColor', value)} />
                  <Color label="Footer kleur" value={selected.footerColor} onChange={(value) => patch(selected, 'footerColor', value)} />
                  <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
                    <input type="checkbox" checked={selected.isDefault} onChange={(event) => patch(selected, 'isDefault', event.target.checked)} />
                    Als standaard instellen
                  </label>
                  <div className="md:col-span-2"><Field label="Intro tekst"><Textarea value={selected.introText} onChange={(event) => patch(selected, 'introText', event.target.value)} /></Field></div>
                  <div className="md:col-span-2"><Field label="Afsluiting"><Textarea value={selected.closingText} onChange={(event) => patch(selected, 'closingText', event.target.value)} /></Field></div>
                  <div className="md:col-span-2"><Field label="Footer tekst"><Textarea value={selected.footerText} onChange={(event) => patch(selected, 'footerText', event.target.value)} /></Field></div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader title="HTML preview" />
              <CardContent>
                <div className="overflow-hidden rounded-lg border border-[hsl(var(--border))] bg-white text-sm">
                  <div className="p-5 text-center" style={{ background: selected.headerColor }}><img src={selected.logoUrl} alt="FootFellas" className="mx-auto h-16 object-contain" /></div>
                  <div className="space-y-4 p-5">
                    <p>{selected.introText}</p>
                    <p>Voorbeeldbericht met geselecteerde datasheets.</p>
                    <a
                      href="https://www.footfellas.nl/products/"
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex rounded px-3 py-2 text-white"
                      style={{ background: selected.buttonColor }}
                    >
                      Productpagina
                    </a>
                    <p>{selected.closingText}</p>
                  </div>
                  <div className="p-4 text-xs" style={{ background: selected.footerColor }}>{selected.footerText}</div>
                </div>
              </CardContent>
            </Card>
          </div>
        ) : null}
      </div>
    </PageShell>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="space-y-1.5"><Label>{label}</Label>{children}</div>;
}

function Color({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <Field label={label}>
      <div className="grid grid-cols-[48px_1fr] gap-2">
        <input type="color" value={value} onChange={(event) => onChange(event.target.value)} className="h-10 w-12 rounded border border-[hsl(var(--border))]" />
        <Input value={value} onChange={(event) => onChange(event.target.value)} />
      </div>
    </Field>
  );
}
