import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Loader2, Save, Send } from 'lucide-react';
import { toast } from 'sonner';
import { PageShell } from '../components/PageShell';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardHeader } from '../components/ui/Card';
import { Input, Label } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { Textarea } from '../components/ui/Textarea';
import { EmptyTableRow, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/Table';
import { saveMailMessage } from '../services/footfellasStore';
import { useFootFellasStore } from '../hooks/useFootFellasStore';
import { createDatasheetPdfBlob, datasheetFileName } from '../lib/datasheetPdf';
import { sendDatasheetMail } from '../services/mailService';
import { Product } from '../types/footfellas';

export function MailPage() {
  const [params] = useSearchParams();
  const state = useFootFellasStore();
  const { settings } = state;
  const defaultTemplate = state.mailTemplates.find((template) => template.isDefault) ?? state.mailTemplates[0];
  const publishedProducts = state.products.filter((product) => product.status === 'published');
  const [templateId, setTemplateId] = useState(defaultTemplate?.id ?? '');
  const [to, setTo] = useState('');
  const [cc, setCc] = useState('');
  const [subject, setSubject] = useState(defaultTemplate?.subject ?? '');
  const [message, setMessage] = useState('');
  const [mailPdfDpi, setMailPdfDpi] = useState<72 | 150 | 300>(150);
  const [sending, setSending] = useState(false);
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>(() => {
    const product = params.get('product');
    return product ? [product] : [];
  });

  const template = state.mailTemplates.find((item) => item.id === templateId) ?? defaultTemplate;
  const selectedProducts = useMemo(() => state.products.filter((product) => selectedProductIds.includes(product.id)), [selectedProductIds, state.products]);

  function validate() {
    if (!to.trim()) return 'To is verplicht.';
    if (!subject.trim()) return 'Subject is verplicht.';
    if (selectedProductIds.length === 0) return 'Selecteer minimaal 1 datasheet.';
    if (!settings.smtp.host || !settings.smtp.port || !settings.smtp.fromEmail) return 'SMTP instellingen zijn niet compleet.';
    return '';
  }

  async function createAttachments(products: Product[]) {
    const blobs = await Promise.all(
      products.map(async (product) => {
        const category = state.categories.find((item) => item.id === product.categoryId);
        const blob = await createDatasheetPdfBlob({
          product,
          category,
          settings,
          requirements: state.requirements,
          imageScale: dpiToScale(mailPdfDpi),
        });
        return {
          filename: datasheetFileName(product),
          blob,
        };
      }),
    );

    return Promise.all(
      blobs.map(async ({ filename, blob }) => {
        const contentBase64 = await blobToBase64(blob);
        return {
          filename,
          contentBase64,
          contentType: 'application/pdf',
        };
      }),
    );
  }

  async function persist(status: 'draft' | 'sent') {
    const error = status === 'sent' ? validate() : '';
    if (error) {
      toast.error(error);
      return;
    }

    if (status === 'sent') {
      setSending(true);
      try {
        const productsToSend = selectedProducts;
        const attachments = await createAttachments(productsToSend);
        const logoAttachment = await buildInlineLogoAttachment(template?.logoUrl ?? defaultTemplate?.logoUrl ?? settings.logoUrl, 'mail-template-logo');
        const html = await renderMailBody(template ?? defaultTemplate, message, productsToSend, settings.website);
        const response = await sendDatasheetMail({
          smtp: settings.smtp,
          to,
          cc,
          fromName: settings.smtp.fromName,
          fromEmail: settings.smtp.fromEmail,
          replyTo: settings.smtp.replyTo,
          subject,
          text: `${template?.introText ?? ''}${message ? `\n\n${message}` : ''}\n\nGeselecteerde datasheets:\n${productsToSend
            .map((product) => `- ${product.articleName} ${product.articleNumber} (${product.productUrl || settings.website})`)
            .join('\n')}`,
          html,
          attachments: logoAttachment ? [...attachments, logoAttachment] : attachments,
        });

        saveMailMessage({
          to,
          cc,
          subject,
          message,
          templateId,
          selectedProductIds,
          status: 'sent',
          sentAt: new Date().toISOString(),
        });
        toast.success(response.message ?? 'Mail verzonden.');
        return;
      } catch (sendError) {
        toast.error(sendError instanceof Error ? sendError.message : 'Mail verzenden mislukt.');
        return;
      } finally {
        setSending(false);
      }
    }

    saveMailMessage({
      to,
      cc,
      subject,
      message,
      templateId,
      selectedProductIds,
      status,
    });
    toast.success('Concept opgeslagen.');
  }

  return (
    <PageShell title="Mail" description="Verstuur meerdere datasheets via SMTP met PDF-bijlagen.">
      <div className="grid gap-4 xl:grid-cols-[1fr_0.8fr]">
        <Card>
          <CardHeader title="Nieuwe e-mail" description="Selecteer datasheets en bekijk de HTML preview." />
          <CardContent>
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="To"><Input value={to} onChange={(event) => setTo(event.target.value)} placeholder="buyer@example.com" /></Field>
              <Field label="CC"><Input value={cc} onChange={(event) => setCc(event.target.value)} placeholder="sales@footfellas.nl" /></Field>
              <Field label="Template">
                <Select
                  value={templateId}
                  onChange={(event) => {
                    const next = state.mailTemplates.find((item) => item.id === event.target.value);
                    setTemplateId(event.target.value);
                    if (next) {
                      setSubject(next.subject);
                      setMessage('');
                    }
                  }}
                >
                  {state.mailTemplates.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                </Select>
              </Field>
              <Field label="Subject"><Input value={subject} onChange={(event) => setSubject(event.target.value)} /></Field>
              <Field label="PDF kwaliteit">
                <Select value={String(mailPdfDpi)} onChange={(event) => setMailPdfDpi(Number(event.target.value) as 72 | 150 | 300)}>
                  <option value="300">300 DPI - scherpst</option>
                  <option value="150">150 DPI - standaard</option>
                  <option value="72">72 DPI - kleinste mail</option>
                </Select>
              </Field>
              <div className="md:col-span-2"><Field label="Extra bericht"><Textarea value={message} onChange={(event) => setMessage(event.target.value)} /></Field></div>
            </div>

            <div className="mt-5">
              <Label>Selected datasheets</Label>
              <div className="mt-2 grid gap-2 md:grid-cols-2">
                {publishedProducts.map((product) => (
                  <label key={product.id} className="flex items-center gap-3 rounded-md border border-[hsl(var(--border))] bg-white p-3 text-sm">
                    <input
                      type="checkbox"
                      checked={selectedProductIds.includes(product.id)}
                      onChange={(event) => setSelectedProductIds((current) => event.target.checked ? [...current, product.id] : current.filter((id) => id !== product.id))}
                    />
                    <span><strong>{product.articleName}</strong><br /><span className="text-slate-500">{product.articleNumber}</span></span>
                  </label>
                ))}
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <Button variant="secondary" onClick={() => void persist('draft')} disabled={sending}><Save className="h-4 w-4" /> Concept opslaan</Button>
              <Button onClick={() => void persist('sent')} disabled={sending}>
                {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                Mail verzenden
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader title="HTML preview" description="Responsive zakelijke mailtemplate." />
          <CardContent>
            <div className="overflow-hidden rounded-lg border border-[hsl(var(--border))] bg-white">
              <div className="p-5 text-center" style={{ background: template?.headerColor }}>
                <img src={template?.logoUrl} alt="FootFellas" className="mx-auto h-16 object-contain" />
              </div>
              <div className="space-y-4 p-5 text-sm">
                <p>{template?.introText}</p>
                {message ? <p className="whitespace-pre-line">{message}</p> : null}
                <div>
                  <strong>Geselecteerde datasheets</strong>
                  <div className="mt-2 space-y-2">
                    {selectedProducts.map((product) => (
                      <div key={product.id} className="flex items-center justify-between rounded-md bg-slate-50 p-2">
                        <span>{product.articleName} - {product.articleNumber}</span>
                        <a
                          href={product.productUrl || settings.website}
                          target="_blank"
                          rel="noreferrer"
                          className="rounded px-2 py-1 text-xs text-white"
                          style={{ background: template?.buttonColor }}
                        >
                          Productpagina
                        </a>
                      </div>
                    ))}
                  </div>
                </div>
                <p>{template?.closingText}</p>
              </div>
              <div className="p-4 text-xs text-slate-600" style={{ background: template?.footerColor }}>{template?.footerText}</div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader title="Mailhistorie" description="Concepten en verzonden mails." />
        <CardContent>
          <div className="overflow-x-auto rounded-md border border-[hsl(var(--border))]">
            <Table>
              <TableHeader><TableRow><TableHead>Datum</TableHead><TableHead>Ontvanger</TableHead><TableHead>Subject</TableHead><TableHead>Datasheets</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
              <TableBody>
                {state.mailMessages.map((mail) => (
                  <TableRow key={mail.id}>
                    <TableCell>{new Date(mail.createdAt).toLocaleString('nl-NL')}</TableCell>
                    <TableCell>{mail.to || '-'}</TableCell>
                    <TableCell>{mail.subject || '-'}</TableCell>
                    <TableCell>{mail.selectedProductIds.length}</TableCell>
                    <TableCell><Badge tone={mail.status === 'sent' ? 'success' : mail.status === 'failed' ? 'danger' : 'warning'}>{mail.status}</Badge></TableCell>
                  </TableRow>
                ))}
                {state.mailMessages.length === 0 ? <EmptyTableRow colSpan={5}>Nog geen mailhistorie.</EmptyTableRow> : null}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </PageShell>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="space-y-1.5"><Label>{label}</Label>{children}</div>;
}

async function renderMailBody(
  template: { introText: string; closingText: string; footerText: string; headerColor: string; footerColor: string; logoUrl: string },
  message: string,
  products: Product[],
  fallbackUrl: string,
) {
  const logoCid = 'mail-template-logo';
  const logoAttachment = await buildInlineLogoAttachment(template.logoUrl, logoCid);
  const productLines = products
    .map(
      (product) =>
        `<li><strong>${escapeHtml(product.articleName)}</strong> - ${escapeHtml(product.articleNumber)} <span style="color:#6b7280;">(${escapeHtml(product.colour)})</span> - <a href="${escapeHtml(
          product.productUrl || fallbackUrl,
        )}" target="_blank" rel="noreferrer" style="color:#111827;text-decoration:underline;">Productpagina</a></li>`,
    )
    .join('');

  return `
    <div style="margin:0;padding:0;background:#f4f2f0">
      <div style="max-width:720px;margin:0 auto;background:#ffffff;font-family:Inter,Arial,sans-serif;font-size:14px;line-height:1.6;color:#111827">
        <div style="padding:24px 24px 18px;background:${template.headerColor};text-align:center">
          ${logoAttachment ? `<img src="cid:${logoCid}" alt="FootFellas" style="max-height:72px;max-width:240px;object-fit:contain" />` : '<strong>FootFellas</strong>'}
        </div>
        <div style="padding:24px">
          <p>${escapeHtml(template.introText)}</p>
          ${message ? `<p style="white-space:pre-line">${escapeHtml(message)}</p>` : ''}
          <p><strong>Geselecteerde datasheets</strong></p>
          <ul style="padding-left:18px;margin:12px 0">${productLines}</ul>
          <p style="margin-top:20px">${escapeHtml(template.closingText)}</p>
        </div>
        <div style="padding:16px 24px;background:${template.footerColor};font-size:12px;color:#4b5563">${escapeHtml(template.footerText)}</div>
      </div>
    </div>
  `;
}

async function blobToBase64(blob: Blob) {
  const buffer = await blob.arrayBuffer();
  let binary = '';
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  for (let index = 0; index < bytes.length; index += chunkSize) {
    const chunk = bytes.subarray(index, index + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

function escapeHtml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function dpiToScale(dpi: 72 | 150 | 300) {
  return dpi / 300;
}

async function buildInlineLogoAttachment(url: string, cid: string) {
  if (!url) {
    return null;
  }

  try {
    const response = await fetch(url);
    const blob = await response.blob();
    const contentBase64 = await blobToBase64(blob);
    return {
      filename: 'logo.png',
      contentBase64,
      contentType: blob.type || 'image/png',
      cid,
    };
  } catch {
    return null;
  }
}
