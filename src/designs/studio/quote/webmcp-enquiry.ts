import { actions } from 'astro:actions';
import { isPhone } from '@/lib/quote-form-lead';
import { latinDigits } from './labels';

type ToolInput = Record<string, unknown>;
interface SiteTools {
  registerTool(tool: {
    name: string;
    title: string;
    description: string;
    inputSchema: object;
    annotations: { readOnlyHint: false; consequentialHint: true };
    execute: (input: ToolInput, options?: { signal?: AbortSignal }) => Promise<string>;
  }): void | Promise<void>;
}

export function registerEnquiry(dialog: HTMLDialogElement) {
  // Older WebMCP clients used navigator. Register only once when both exist.
  const context = (document as Document & { modelContext?: SiteTools }).modelContext
    ?? (navigator as Navigator & { modelContext?: SiteTools }).modelContext;

  const form = dialog.querySelector('form')!;
  const fieldset = form.querySelector('fieldset')!;
  const selects = Array.from(form.querySelectorAll('select'));
  const service = selects.find((select) => select.name === 'service')!;
  const reply = selects.find((select) => select.name === 'reply')!;
  const phone = form.querySelector<HTMLInputElement>('[name=phone]')!;
  const confirm = form.querySelector<HTMLButtonElement>('[data-confirm]')!;
  const cancel = form.querySelector<HTMLButtonElement>('[data-cancel]')!;
  const close = dialog.querySelector<HTMLButtonElement>('[data-close]')!;
  const intro = dialog.querySelector<HTMLElement>('[data-review-intro]')!;
  const status = dialog.querySelector<HTMLElement>('[data-result]')!;
  const siteOptions = Array.from(service.options).filter(option => !option.hasAttribute('data-chat-service'));
  const services = siteOptions.map(option => option.value);
  const t = (en: string, ar: string) => dialog.lang === 'ar' ? ar : en;
  const textFields = ['phone', 'name', 'vehicle', 'notes'] as const;
  const field = (name: typeof textFields[number]) =>
    form.elements.namedItem(name) as HTMLInputElement | HTMLTextAreaElement;
  const replies = Array.from(reply.options, (option) => option.value);

  close.addEventListener('click', () => dialog.close());
  form.addEventListener('submit', (event) => event.preventDefault());
  phone.addEventListener('input', () => phone.setCustomValidity(''));

  async function execute(input: ToolInput, { signal }: { signal?: AbortSignal } = {}, source: 'webmcp' | 'ask_wrp' = 'webmcp'): Promise<string> {
    if (signal?.aborted) return 'Cancelled before sending.';
    if (dialog.open) return 'An enquiry review is already open. Finish it before starting another.';
    const allowed = ['service', 'reply', ...textFields];
    if (!input || Object.keys(input).some((key) => !allowed.includes(key))) return 'Use only the listed enquiry fields.';
    const requested = input.service ?? (services.length === 1 ? services[0] : undefined);
    const validServices = source === 'ask_wrp' ? Array.from(service.options, option => option.value) : services;
    if (typeof requested !== 'string' || !validServices.includes(requested)) return 'Choose a service listed on this page.';
    if (input.reply !== undefined && (typeof input.reply !== 'string' || !replies.includes(input.reply))) return 'Choose a listed contact preference.';
    for (const key of textFields) {
      const value = input[key];
      if (value !== undefined && (typeof value !== 'string' || value.length > field(key).maxLength)) {
        return `Invalid ${key}. Check the field and try again.`;
      }
    }

    form.reset();
    form.hidden = false;
    intro.hidden = false;
    fieldset.disabled = false;
    confirm.disabled = false;
    cancel.disabled = false;
    close.hidden = true;
    status.textContent = '';
    phone.setCustomValidity('');
    for (const option of service.options) {
      if (option.hasAttribute('data-chat-service')) option.disabled = option.hidden = source !== 'ask_wrp';
    }
    service.value = requested;
    reply.value = String(input.reply ?? '');
    for (const key of textFields) field(key).value = String(input[key] ?? '');

    const listeners = new AbortController();
    const options = { signal: listeners.signal };
    const requestId = crypto.randomUUID();
    let attempted: FormData | undefined;
    let sending = false;
    dialog.showModal();

    return new Promise<string>((resolve) => {
      const finish = (message: string) => {
        listeners.abort();
        resolve(message);
      };
      const dismiss = () => {
        if (sending) return;
        dialog.close();
        finish(attempted ? 'Delivery could not be confirmed.' : 'Cancelled before sending.');
      };
      signal?.addEventListener('abort', dismiss, options);
      window.addEventListener('pagehide', dismiss, options);
      cancel.addEventListener('click', dismiss, options);
      dialog.addEventListener('cancel', (event) => {
        event.preventDefault();
        dismiss();
      }, options);

      confirm.addEventListener('click', async (event) => {
        if (!event.isTrusted || sending) return;
        if (!attempted) {
          phone.setCustomValidity(isPhone(latinDigits(phone.value.trim())) ? '' : t('Enter a valid mobile number.', 'أدخل رقم جوال صالحاً.'));
          if (!form.reportValidity()) return;
          attempted = new FormData(form);
          attempted.set('phone', latinDigits(phone.value.trim()));
          if (!reply.value) attempted.delete('reply');
          attempted.set('page', location.pathname);
          attempted.set('locale', dialog.lang);
          attempted.set('requestId', requestId);
          const attribution = window.WRPAttribution?.serialize?.();
          if (attribution) attempted.set('attribution', attribution);
        }
        // This click commits the reviewed snapshot. A retry reuses its payload and id.
        sending = true;
        fieldset.disabled = confirm.disabled = cancel.disabled = true;
        status.textContent = t('Sending…', 'جارٍ الإرسال…');
        try {
          const { data, error } = await actions.quote(attempted);
          if (error || !data) throw new Error('Unconfirmed delivery');
          const message = data.saved
            ? t('WRP received your enquiry. The studio will confirm the price and availability.', 'استلم WRP طلبك. سيتواصل معك الاستوديو لتأكيد السعر والموعد المتاح.')
            : data.ignored
              ? t('Enquiry not accepted.', 'لم يُقبل الطلب.')
              : t('Preview only. No customer enquiry was sent to WRP.', 'هذه معاينة فقط. لم يُرسل طلب عميل إلى WRP.');
          if (data.saved) document.dispatchEvent(new CustomEvent('wrp:lead', { detail: { form: source } }));
          form.hidden = intro.hidden = true;
          close.hidden = false;
          status.textContent = message;
          close.focus();
          finish(message);
        } catch {
          sending = false;
          confirm.disabled = cancel.disabled = false;
          status.textContent = t('We could not confirm delivery. Retry with the same details, or close this request.', 'تعذّر التأكد من وصول الطلب. أعد المحاولة بنفس البيانات أو أغلق الطلب.');
          if (signal?.aborted) dismiss();
        }
      }, options);
    });
  }

  dialog.addEventListener('wrp:review-enquiry', (event) => {
    const { service: label, vehicle, notes } = (event as CustomEvent).detail;
    void execute({ service: label, vehicle, notes }, {}, 'ask_wrp');
  });

  if (dialog.hasAttribute('data-local-only') || !context?.registerTool) return;
  const registration = context.registerTool({
    name: 'request_service_quote',
    title: t('Request a WRP service quote', 'طلب عرض سعر من WRP'),
    description: 'Opens an editable enquiry for a WRP detailing service. Sends it to WRP only when the customer confirms on the page. The studio follows up with price and availability.',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      required: services.length === 1 ? [] : ['service'],
      properties: {
        service: { type: 'string', enum: services },
        phone: { type: 'string', maxLength: phone.maxLength, description: 'Callback number. The customer can also enter this privately during review.' },
        name: { type: 'string', maxLength: field('name').maxLength },
        vehicle: { type: 'string', maxLength: field('vehicle').maxLength, description: 'Car make, model and year, when known.' },
        reply: { type: 'string', enum: replies.filter(Boolean) },
        notes: { type: 'string', maxLength: field('notes').maxLength, description: 'Requested package, preferred date or time, and other service details.' },
      },
    },
    annotations: { readOnlyHint: false, consequentialHint: true },
    execute,
  });
  Promise.resolve(registration).catch(() => console.warn('WRP enquiry site tool unavailable.'));
}
