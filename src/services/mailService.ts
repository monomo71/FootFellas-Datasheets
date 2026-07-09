import { postJson } from './apiClient';
import type { SmtpSettings } from '../types/footfellas';

export type MailAttachment = {
  filename: string;
  contentBase64: string;
  contentType: string;
  cid?: string;
};

export type SendDatasheetMailInput = {
  smtp: SmtpSettings;
  to: string;
  cc?: string;
  fromName: string;
  fromEmail: string;
  replyTo?: string;
  subject: string;
  text: string;
  html: string;
  attachments: MailAttachment[];
};

export async function sendDatasheetMail(input: SendDatasheetMailInput) {
  return postJson<{
    ok: boolean;
    message?: string;
    messageId?: string;
    accepted?: string[];
    rejected?: string[];
    error?: string;
  }>('/api/mail/send', input);
}
