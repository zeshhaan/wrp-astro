import { EmailMessage } from 'cloudflare:email';
import { createMimeMessage } from 'mimetext/browser';
import { CONTACT_STUDIO_EMAIL } from './contact-notification-recovery';
import { reviewCopy } from './enquiry-review';

export const OPERATOR = 'work.zeeshan@gmail.com';
const SENDER = 'noreply@wrpdetailing.ae';

type Notification = {
  sender: string;
  subject: string;
  html: string;
  note: string | null;
  name: string | null;
};

/** Build a fresh MIME message for each envelope. The studio cannot see the private copy. */
export async function sendLeadEmail(env: Cloudflare.Env, recipient: string, lead: Notification): Promise<void> {
  const mail = recipient.toLowerCase() === OPERATOR && env.ENVIRONMENT !== 'preview'
    ? await reviewCopy(env.AI, lead, lead.note, lead.name)
    : lead;
  const msg = createMimeMessage();
  msg.setSender({ name: lead.sender, addr: SENDER });
  msg.setRecipient(CONTACT_STUDIO_EMAIL);
  msg.setSubject(mail.subject);
  msg.addMessage({ contentType: 'text/html', data: mail.html });
  await env.EMAIL.send(new EmailMessage(SENDER, recipient, msg.asRaw()));
}
