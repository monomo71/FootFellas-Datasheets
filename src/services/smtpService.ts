import { postJson } from './apiClient';
import type { SmtpSettings } from '../types/footfellas';

export async function testSmtpConnection(settings: SmtpSettings) {
  return postJson<{
    ok: boolean;
    message?: string;
    error?: string;
    host?: string;
    messageId?: string;
  }>('/api/settings/smtp/test', settings);
}
