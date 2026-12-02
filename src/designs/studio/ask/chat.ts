import { isAskService, type AskReply, type ChatMessage } from '@/lib/ask-wrp';

export function startChat(panel: HTMLDetailsElement) {
  const { service, label, otherLabel } = panel.dataset;
  const dialog = document.querySelector<HTMLDialogElement>('[data-enquiry-review]');
  if (!isAskService(service) || !dialog || !label || !otherLabel) return;
  const ar = panel.lang === 'ar';
  const form = panel.querySelector('form')!;
  const input = form.querySelector('input')!;
  const send = form.querySelector('button')!;
  const feed = panel.querySelector<HTMLElement>('.ask-feed')!;
  const status = panel.querySelector<HTMLElement>('.ask-status')!;
  const review = panel.querySelector<HTMLButtonElement>('.ask-review')!;
  const history: ChatMessage[] = [];
  let draft = { service: label, vehicle: '', notes: '' };

  function openReview() {
    dialog!.dispatchEvent(new CustomEvent('wrp:review-enquiry', { detail: draft }));
  }
  review.addEventListener('click', openReview);

  function append(text: string, role: ChatMessage['role']) {
    const line = document.createElement('p');
    line.className = 'ask-' + role;
    line.dir = 'auto';
    line.setAttribute('aria-label', role === 'user' ? (ar ? 'أنت' : 'You') : (ar ? 'اسأل WRP' : 'Ask WRP'));
    line.textContent = text;
    feed.appendChild(line);
    feed.scrollTop = feed.scrollHeight;
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    const content = input.value.trim();
    if (!content || send.disabled) return;
    const question: ChatMessage = { role: 'user', content };
    append(content, 'user');
    input.value = '';
    send.disabled = true;
    status.textContent = ar ? 'جارٍ البحث…' : 'Searching WRP…';
    try {
      const response = await fetch('/api/ask-wrp/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ locale: ar ? 'ar' : 'en', service, messages: [...history.slice(-8), question] }),
        signal: AbortSignal.timeout(60000),
      });
      if (!response.ok) {
        status.textContent = response.status === 429
          ? (ar ? 'يُرجى الانتظار دقيقة قبل السؤال مجدداً.' : 'Please wait a minute before asking again.')
          : (ar ? 'تعذّر الرد الآن. حاول مجدداً أو افتح نموذج الطلب.' : 'Ask WRP is unavailable. Try again or open the enquiry form.');
        input.value ||= content;
        return;
      }
      const result: AskReply = await response.json();
      append(result.answer, 'assistant');
      if (result.prices.length) {
        const list = document.createElement('ul');
        for (const price of result.prices) {
          const row = document.createElement('li');
          row.textContent = price;
          list.appendChild(row);
        }
        feed.appendChild(list);
        feed.scrollTop = feed.scrollHeight;
      }
      history.push(question, { role: 'assistant', content: [result.answer, ...result.prices].join('\n').slice(0,1600) });
      draft = { service: result.service === service ? label : otherLabel, vehicle: result.vehicle, notes: result.notes };
      status.textContent = '';
      if (result.review && panel.open) openReview();
    } catch {
      input.value ||= content;
      status.textContent = ar ? 'تعذّر الاتصال. حاول مجدداً أو افتح نموذج الطلب.' : 'Connection interrupted. Try again or open the enquiry form.';
    } finally {
      send.disabled = false;
      review.hidden = false;
    }
  });
}
