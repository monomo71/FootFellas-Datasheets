import { useEffect, useMemo, useState } from 'react';
import { ArrowUpDown, Loader2, MailCheck, Pencil, Plus, RotateCcw, Trash2, ToggleLeft, ToggleRight } from 'lucide-react';
import { toast } from 'sonner';
import { PageShell } from '../components/PageShell';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardHeader } from '../components/ui/Card';
import { Input, Label } from '../components/ui/Input';
import { Dialog } from '../components/ui/Dialog';
import { Textarea } from '../components/ui/Textarea';
import { useFootFellasStore } from '../hooks/useFootFellasStore';
import type { AdditionalRequirement, ProductLabelKey } from '../types/footfellas';
import { deleteRequirement, resetFootFellasState, upsertRequirement, updateSettings } from '../services/footfellasStore';
import { testSmtpConnection } from '../services/smtpService';

export function SettingsPage() {
  const { requirements, settings } = useFootFellasStore();
  const [logoPreview, setLogoPreview] = useState(settings.logoUrl);
  const [requirementDraft, setRequirementDraft] = useState<AdditionalRequirement | null>(null);
  const [testingSmtp, setTestingSmtp] = useState(false);

  useEffect(() => {
    setLogoPreview(settings.logoUrl);
  }, [settings.logoUrl]);

  const sortedRequirements = useMemo(
    () => requirements.slice().sort((left, right) => left.sortOrder - right.sortOrder),
    [requirements],
  );

  function patchSettings(path: string, value: string | boolean) {
    if (path.startsWith('datasheetColors.')) {
      const key = path.replace('datasheetColors.', '') as keyof typeof settings.datasheetColors;
      updateSettings({ ...settings, datasheetColors: { ...settings.datasheetColors, [key]: value } });
      return;
    }

    if (path.startsWith('labels.')) {
      const [, labelKey, field] = path.split('.') as ['labels', ProductLabelKey, 'name' | 'url'];
      updateSettings({
        ...settings,
        labels: {
          ...settings.labels,
          [labelKey]: {
            ...settings.labels[labelKey],
            [field]: String(value),
          },
        },
      });
      return;
    }

    if (path.startsWith('smtp.')) {
      const key = path.replace('smtp.', '') as keyof typeof settings.smtp;
      const nextValue =
        key === 'port'
          ? Number(value) || 0
          : key === 'secure' || key === 'ignoreCertificateErrors'
            ? value === true || value === 'true'
            : value;
      updateSettings({ ...settings, smtp: { ...settings.smtp, [key]: nextValue } });
      return;
    }

    if (path === 'logoUrl') {
      if (typeof value === 'string') {
        setLogoPreview(value);
      }
    }

    updateSettings({ ...settings, [path]: value });
  }

  async function handleLogoUpload(file?: File) {
    if (!file) {
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        patchSettings('logoUrl', reader.result);
        toast.success('Logo geüpload.');
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleLabelUpload(labelKey: ProductLabelKey, file?: File) {
    if (!file) {
      return;
    }

    const url = await fileToPngDataUrl(file);
    patchSettings(`labels.${labelKey}.url`, url);
    toast.success('Label geüpload.');
  }

  async function handleTestSmtp() {
    setTestingSmtp(true);
    try {
      const result = await testSmtpConnection(settings.smtp);
      toast.success(result.message ?? 'SMTP test geslaagd.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'SMTP test mislukt.');
    } finally {
      setTestingSmtp(false);
    }
  }

  function openRequirementDraft(requirement?: AdditionalRequirement) {
    setRequirementDraft(
      requirement ?? {
        id: crypto.randomUUID(),
        code: '',
        description: '',
        active: true,
        sortOrder: sortedRequirements.length + 1,
      },
    );
  }

  function saveRequirement() {
    if (!requirementDraft) {
      return;
    }

    if (!requirementDraft.code.trim() || !requirementDraft.description.trim()) {
      toast.error('Code en omschrijving zijn verplicht.');
      return;
    }

    upsertRequirement({
      ...requirementDraft,
      code: requirementDraft.code.trim().toUpperCase(),
      description: requirementDraft.description.trim(),
      sortOrder: Number.isFinite(requirementDraft.sortOrder) ? requirementDraft.sortOrder : 1,
    });
    setRequirementDraft(null);
    toast.success('Additional requirement opgeslagen.');
  }

  function toggleRequirementActive(requirement: AdditionalRequirement) {
    upsertRequirement({ ...requirement, active: !requirement.active });
    toast.success(requirement.active ? 'Requirement gedeactiveerd.' : 'Requirement geactiveerd.');
  }

  return (
    <PageShell title="Settings" description="Vaste datasheetgegevens en huisstijlkleuren.">
      <div className="grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
        <div className="space-y-4">
          <Card>
            <CardHeader title="Bedrijfsgegevens" description="Deze gegevens verschijnen in PDF footer en mailtemplate." />
            <CardContent>
              <div className="grid gap-4 md:grid-cols-2">
                <Field label="Bedrijfsnaam"><Input value={settings.companyName} onChange={(event) => patchSettings('companyName', event.target.value)} /></Field>
                <Field label="Adres"><Input value={settings.address} onChange={(event) => patchSettings('address', event.target.value)} /></Field>
                <Field label="Postcode"><Input value={settings.postalCode} onChange={(event) => patchSettings('postalCode', event.target.value)} /></Field>
                <Field label="Plaats"><Input value={settings.city} onChange={(event) => patchSettings('city', event.target.value)} /></Field>
                <Field label="Land"><Input value={settings.country} onChange={(event) => patchSettings('country', event.target.value)} /></Field>
                <Field label="Telefoon"><Input value={settings.phone} onChange={(event) => patchSettings('phone', event.target.value)} /></Field>
                <Field label="E-mail"><Input value={settings.email} onChange={(event) => patchSettings('email', event.target.value)} /></Field>
                <Field label="Website"><Input value={settings.website} onChange={(event) => patchSettings('website', event.target.value)} /></Field>
                <Field label="Versieformat"><Input value={settings.versionFormat} onChange={(event) => patchSettings('versionFormat', event.target.value)} /></Field>
                <div className="md:col-span-2">
                  <Field label="Logo">
                    <div className="space-y-3 rounded-md border border-[hsl(var(--border))] bg-white p-3">
                      <div className="flex items-center gap-4">
                        <div className="flex h-20 w-36 items-center justify-center rounded-md bg-[#f4f2f0]">
                          {logoPreview ? <img src={logoPreview} alt="FootFellas logo" className="max-h-16 max-w-full object-contain" /> : <span className="text-xs text-slate-500">Geen logo</span>}
                        </div>
                        <div className="flex-1 space-y-2">
                          <Input
                            value={settings.logoUrl}
                            onChange={(event) => patchSettings('logoUrl', event.target.value)}
                            placeholder="Plak een logo URL of upload een bestand"
                          />
                          <Input type="file" accept="image/*,.svg" onChange={(event) => void handleLogoUpload(event.target.files?.[0])} />
                        </div>
                      </div>
                      <p className="text-xs text-slate-500">Upload een PNG, JPG of SVG. De preview en PDF gebruiken dit bestand direct.</p>
                    </div>
                  </Field>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader title="Labels" description="Upload twee label-afbeeldingen voor man en vrouw." />
            <CardContent>
              <div className="grid gap-4 md:grid-cols-2">
                {(['men', 'women'] as ProductLabelKey[]).map((labelKey) => {
                  const label = settings.labels[labelKey];
                  return (
                    <div key={labelKey} className="space-y-3 rounded-md border border-[hsl(var(--border))] bg-white p-3">
                      <Field label="Naam">
                        <Input
                          value={label.name}
                          onChange={(event) => patchSettings(`labels.${labelKey}.name`, event.target.value)}
                          placeholder={labelKey === 'men' ? '#MEN' : '#WOMEN'}
                        />
                      </Field>
                      <div className="flex items-center gap-3">
                        <div className="flex h-16 w-24 items-center justify-center rounded-md bg-slate-50">
                          {label.url ? <img src={label.url} alt={label.name || labelKey} className="max-h-full max-w-full object-contain" /> : <span className="text-[11px] text-slate-500">Geen label</span>}
                        </div>
                        <Input type="file" accept="image/*,.svg" onChange={(event) => void handleLabelUpload(labelKey, event.target.files?.[0])} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader title="Additional requirements" description="Beheer de codes die in productaanmaak en PDF-selectie beschikbaar zijn." action={<Button onClick={() => openRequirementDraft()}><Plus className="h-4 w-4" /> Nieuw requirement</Button>} />
            <CardContent>
              <div className="overflow-hidden rounded-md border border-[hsl(var(--border))]">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-3 py-2">Code</th>
                      <th className="px-3 py-2">Omschrijving</th>
                      <th className="px-3 py-2">Actief</th>
                      <th className="px-3 py-2">Sort</th>
                      <th className="px-3 py-2 text-right">Acties</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sortedRequirements.map((requirement) => (
                      <tr key={requirement.id} className="border-t border-[hsl(var(--border))]">
                        <td className="px-3 py-2 font-medium">{requirement.code}</td>
                        <td className="px-3 py-2 text-slate-600">{requirement.description}</td>
                        <td className="px-3 py-2">
                          <button
                            type="button"
                            className="inline-flex items-center gap-2 text-slate-700"
                            onClick={() => toggleRequirementActive(requirement)}
                            aria-label={`${requirement.code} ${requirement.active ? 'deactiveren' : 'activeren'}`}
                          >
                            {requirement.active ? <ToggleRight className="h-4 w-4 text-emerald-600" /> : <ToggleLeft className="h-4 w-4 text-slate-400" />}
                            {requirement.active ? 'Ja' : 'Nee'}
                          </button>
                        </td>
                        <td className="px-3 py-2">{requirement.sortOrder}</td>
                        <td className="px-3 py-2">
                          <div className="flex justify-end gap-2">
                            <Button variant="secondary" className="h-8 px-2 text-xs" onClick={() => openRequirementDraft(requirement)}>
                              <Pencil className="h-3.5 w-3.5" />
                              Aanpassen
                            </Button>
                            <Button
                              variant="ghost"
                              className="h-8 px-2 text-xs text-rose-700 hover:bg-rose-50"
                              onClick={() => {
                                deleteRequirement(requirement.id);
                                toast.success('Requirement verwijderd.');
                              }}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Verwijderen
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {sortedRequirements.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-3 py-6 text-center text-slate-500">
                          Nog geen requirements aangemaakt.
                        </td>
                      </tr>
                    ) : null}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader
              title="SMTP"
              description="Mailserverinstellingen voor toekomstige mailverzending."
              action={
                <Button variant="secondary" onClick={() => void handleTestSmtp()} disabled={testingSmtp || !settings.smtp.host || !settings.smtp.port || !settings.smtp.fromEmail || !settings.smtp.testRecipient}>
                  {testingSmtp ? <Loader2 className="h-4 w-4 animate-spin" /> : <MailCheck className="h-4 w-4" />}
                  SMTP controleren
                </Button>
              }
            />
            <CardContent>
              <div className="grid gap-4 md:grid-cols-2">
                <Field label="SMTP host"><Input value={settings.smtp.host} onChange={(event) => patchSettings('smtp.host', event.target.value)} placeholder="smtp.example.com" /></Field>
                <Field label="Poort"><Input type="number" value={settings.smtp.port} onChange={(event) => patchSettings('smtp.port', event.target.value)} /></Field>
                <Field label="Gebruikersnaam"><Input value={settings.smtp.username} onChange={(event) => patchSettings('smtp.username', event.target.value)} /></Field>
                <Field label="Wachtwoord"><Input type="password" value={settings.smtp.password} onChange={(event) => patchSettings('smtp.password', event.target.value)} /></Field>
                <Field label="From naam"><Input value={settings.smtp.fromName} onChange={(event) => patchSettings('smtp.fromName', event.target.value)} /></Field>
                <Field label="From e-mail"><Input value={settings.smtp.fromEmail} onChange={(event) => patchSettings('smtp.fromEmail', event.target.value)} placeholder="info@footfellas.nl" /></Field>
                <Field label="Reply-to"><Input value={settings.smtp.replyTo} onChange={(event) => patchSettings('smtp.replyTo', event.target.value)} /></Field>
                <Field label="Test ontvanger"><Input value={settings.smtp.testRecipient} onChange={(event) => patchSettings('smtp.testRecipient', event.target.value)} placeholder="test@example.com" /></Field>
                <div className="md:col-span-2">
                  <label className="flex items-center gap-3 text-sm font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={settings.smtp.secure}
                      onChange={(event) => patchSettings('smtp.secure', event.target.checked)}
                      className="h-4 w-4 rounded border-[hsl(var(--border))]"
                    />
                    Secure TLS/SSL
                  </label>
                </div>
                <div className="md:col-span-2">
                  <label className="flex items-center gap-3 text-sm font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={settings.smtp.ignoreCertificateErrors}
                      onChange={(event) => patchSettings('smtp.ignoreCertificateErrors', event.target.checked)}
                      className="h-4 w-4 rounded border-[hsl(var(--border))]"
                    />
                    TLS certificaatfouten negeren
                  </label>
                </div>
              </div>
              <div className="mt-4 rounded-md border border-dashed border-slate-300 bg-slate-50 p-3 text-xs text-slate-500">
                De test verstuurt een echte mail naar het testadres als je server dit toestaat.
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader title="Datasheetkleuren" description="Gebaseerd op de referentie-PDF." />
            <CardContent>
              <div className="grid gap-3">
                {Object.entries(settings.datasheetColors).map(([key, value]) => (
                  <label key={key} className="grid grid-cols-[120px_48px_1fr] items-center gap-3 text-sm">
                    <span className="capitalize">{key}</span>
                    <input type="color" value={value} onChange={(event) => patchSettings(`datasheetColors.${key}`, event.target.value)} className="h-10 w-12 rounded border border-[hsl(var(--border))]" />
                    <Input value={value} onChange={(event) => patchSettings(`datasheetColors.${key}`, event.target.value)} />
                  </label>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader
              title="Data reset"
              description="Zet mockdata terug naar de FootFellas startset."
              action={<Button variant="secondary" onClick={() => { resetFootFellasState(); toast.success('Mockdata hersteld.'); }}><RotateCcw className="h-4 w-4" /> Reset</Button>}
            />
          </Card>
        </div>
      </div>

      <Dialog
        open={requirementDraft != null}
        title={requirementDraft?.id ? 'Additional requirement' : 'Additional requirement'}
        description="Maak, wijzig of deactiveer een code die in productaanmaak en PDF’s gebruikt wordt."
        onOpenChange={(open) => !open && setRequirementDraft(null)}
      >
        {requirementDraft ? (
          <div className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Code">
                <Input value={requirementDraft.code} onChange={(event) => setRequirementDraft({ ...requirementDraft, code: event.target.value })} placeholder="SR" />
              </Field>
              <Field label="Sortering">
                <Input
                  type="number"
                  value={requirementDraft.sortOrder}
                  onChange={(event) => setRequirementDraft({ ...requirementDraft, sortOrder: Number.parseInt(event.target.value, 10) || 1 })}
                />
              </Field>
            </div>
            <Field label="Omschrijving">
              <Textarea
                value={requirementDraft.description}
                onChange={(event) => setRequirementDraft({ ...requirementDraft, description: event.target.value })}
                rows={4}
              />
            </Field>
            <label className="flex items-center gap-3 text-sm">
              <input
                type="checkbox"
                checked={requirementDraft.active}
                onChange={(event) => setRequirementDraft({ ...requirementDraft, active: event.target.checked })}
                className="h-4 w-4 rounded border-[hsl(var(--border))]"
              />
              Actief
            </label>
            <div className="flex justify-end gap-2 border-t border-[hsl(var(--border))] pt-4">
              <Button variant="secondary" onClick={() => setRequirementDraft(null)}>Annuleren</Button>
              <Button onClick={saveRequirement}><ArrowUpDown className="h-4 w-4" /> Opslaan</Button>
            </div>
          </div>
        ) : null}
      </Dialog>
    </PageShell>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="space-y-1.5"><Label>{label}</Label>{children}</div>;
}

async function fileToPngDataUrl(file: File) {
  const objectUrl = URL.createObjectURL(file);

  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const nextImage = new Image();
      nextImage.onload = () => resolve(nextImage);
      nextImage.onerror = reject;
      nextImage.src = objectUrl;
    });

    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, image.width || 1);
    canvas.height = Math.max(1, image.height || 1);
    const context = canvas.getContext('2d');
    if (!context) {
      return await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
        reader.readAsDataURL(file);
      });
    }

    context.drawImage(image, 0, 0);
    return canvas.toDataURL('image/png');
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
