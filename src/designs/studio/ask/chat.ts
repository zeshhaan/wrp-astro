import { isAskService, type AskReply, type ChatMessage } from '@/lib/ask-wrp';

export function startChat(panel: HTMLDialogElement) {
  const { service, label, otherLabel, topic, team } = panel.dataset;
  const dialog = document.querySelector<HTMLDialogElement>('[data-enquiry-review]');
  if (!isAskService(service) || !dialog || !label || !otherLabel) return;
  const ar = panel.lang === 'ar';
  const launch = document.querySelector<HTMLButtonElement>('[data-ask-launch]')!;
  const teamButton = panel.querySelector<HTMLButtonElement>('.ask-team')!;
  launch.addEventListener('click', () => panel.showModal());
  panel.querySelector('[data-ask-close]')!.addEventListener('click', () => panel.close());
  const form = panel.querySelector('form')!;
  const input = form.querySelector('input')!;
  const send = form.querySelector('button')!;
  const feed = panel.querySelector<HTMLElement>('.ask-feed')!;
  const status = panel.querySelector<HTMLElement>('.ask-status')!;
  const review = panel.querySelector<HTMLButtonElement>('.ask-review')!;
  const history: ChatMessage[] = [];
  let draft = { service: team || label, vehicle: '', notes: '' };

  let latestQuestion = '';
  function openReview() {
    if (panel.open) panel.close();
    dialog!.dispatchEvent(new CustomEvent('wrp:review-enquiry', { detail: draft }));
  }
  review.addEventListener('click', openReview);
  function askTeam() {
    const notes = input.value.trim() || latestQuestion;
    draft = { service: team || label!, vehicle: draft.vehicle, notes };
    openReview();
  }
  teamButton.addEventListener('click', askTeam);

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
    if (/^(?:(?:can|could) I (?:talk|speak) to|(?:please )?(?:connect me|call me|have someone call)|I (?:want|need) to (?:talk|speak) to)|(?:أريد|أود|اريد) (?:التحدث|التواصل) (?:إلى|مع)/i.test(content)) {
      const prior = latestQuestion && latestQuestion !== content ? latestQuestion + '\n' : '';
      draft = { service: team || label!, vehicle: draft.vehicle, notes: (prior + content).slice(0, 1000) };
      openReview();
      return;
    }
    latestQuestion = content;
    const question: ChatMessage = { role: 'user', content };
    append(content, 'user');
    input.value = '';
    const availability = /(?:available|availability|free slot|open slot).*(?:today|tomorrow|monday|tuesday|wednesday|thursday|friday|saturday|sunday)|(?:today|tomorrow).*(?:available|slot)|(?:موعد|مواعيد).*(?:متاح|اليوم|غد)|(?:متاح|فاضي).*(?:اليوم|غد)/i.test(content);
    const inspection = /(?:my|this|these).*(?:scratch|dent|paint damage)|(?:خدش|خدوش|تلف).*(?:سيارتي|السيارة)|سيارتي.*(?:خدش|خدوش|تلف)/i.test(content);
    if (availability || inspection) {
      const answer = availability
        ? (ar ? 'يؤكّد فريق الاستوديو المواعيد المتاحة. أضف الوقت المفضّل وطريقة التواصل عند مراجعة طلبك.' : 'The studio team can check the diary. Add your preferred time and contact details when you review your request.')
        : (ar ? 'يستطيع فريق الاستوديو تقييم الضرر. أضف طراز السيارة ومكان الضرر عند مراجعة طلبك.' : 'The studio team can assess the damage. Add your vehicle and the affected panel when you review your request.');
      append(answer, 'assistant');
      history.push(question, { role: 'assistant', content: answer });
      teamButton.focus();
      return;
    }
    send.disabled = true;
    status.textContent = ar ? 'جارٍ البحث…' : 'Searching WRP…';
    try {
      const response = await fetch('/api/ask-wrp/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ locale: ar ? 'ar' : 'en', service, topic, messages: [...history.slice(-8), question] }),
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
      if (result.source) {
        const link = document.createElement('a');
        link.href = result.source.href;
        link.className = 'ask-source';
        link.textContent = ar ? 'من دليل WRP — اقرأ الصفحة كاملة' : 'From WRP’s guide — read the source';
        feed.appendChild(link);
        feed.scrollTop = feed.scrollHeight;
      }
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
      review.hidden = !result.review;
      if (result.review && panel.open) openReview();
    } catch {
      input.value ||= content;
      status.textContent = ar ? 'تعذّر الاتصال. حاول مجدداً أو افتح نموذج الطلب.' : 'Connection interrupted. Try again or open the enquiry form.';
    } finally {
      send.disabled = false;
    }
  });
}
