import { isAskService, wantsStudioContact, type AskReply, type ChatMessage } from '@/lib/ask-wrp';
import { startPricer, type EnquiryDraft } from './pricer';

export function startChat(panel: HTMLDialogElement) {
  const { service, label, otherLabel, topic, team } = panel.dataset;
  const dialog = document.querySelector<HTMLDialogElement>('[data-enquiry-review]');
  if (!isAskService(service) || !dialog || !label || !otherLabel) return;
  const ar = panel.lang === 'ar';
  const launch = document.querySelector<HTMLButtonElement>('[data-ask-launch]')!;
  const main = document.getElementById('main');
  const first = main?.querySelector(':scope > article > header, :scope > section, :scope > header') ?? main;
  const opening = main?.querySelector('[data-ask-reveal-after]') ?? first;
  if (opening) {
    const updateLauncher = () => { launch.hidden = opening.getBoundingClientRect().bottom > 0; };
    const observer = new IntersectionObserver(updateLauncher);
    observer.observe(opening);
    // A jump to an anchor can skip the intro entirely while the hero exits.
    if (first && first !== opening) observer.observe(first);
    document.addEventListener('scrollend', updateLauncher);
    window.addEventListener('pageshow', updateLauncher);
    updateLauncher();
  }
  const teamButton = panel.querySelector<HTMLButtonElement>('.ask-team')!;
  const views = panel.querySelectorAll<HTMLElement>('[data-view]');
  const back = panel.querySelector<HTMLButtonElement>('[data-ask-back]')!;
  const title = panel.querySelector<HTMLElement>('#ask-title')!;
  let activeView = 'chat';
  function showView(view: string) {
    const from = activeView;
    activeView = view;
    for (const section of views) {
      section.hidden = section.dataset.view !== view;
      if (!section.hidden) title.textContent = section.dataset.title!;
    }
    back.hidden = view === 'chat';
    if (!panel.open) panel.showModal();
    if (view === 'find') panel.querySelector<HTMLInputElement>('#site-query')!.focus();
    else if (view === 'chat' && from !== view) panel.querySelector<HTMLButtonElement>('[data-open="' + from + '"]')!.focus();
    else title.focus();
  }
  launch.addEventListener('click', () => {
    if (panel.open) return;
    showView(activeView);
    document.dispatchEvent(new Event('wrp:chat-open'));
  });
  back.addEventListener('click', () => showView('chat'));
  for (const button of panel.querySelectorAll<HTMLButtonElement>('[data-open]')) {
    button.addEventListener('click', () => showView(button.dataset.open!));
  }
  document.addEventListener('keydown', event => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k' &&
      !document.querySelector('dialog[open]:not(#ask-panel)')) {
      event.preventDefault();
      showView('find');
    }
  });
  panel.querySelector('[data-ask-close]')!.addEventListener('click', () => panel.close());
  const form = panel.querySelector<HTMLFormElement>('.ask-composer')!;
  const input = form.querySelector('input')!;
  const send = form.querySelector('button')!;
  const feed = panel.querySelector<HTMLElement>('.ask-feed')!;
  const scroll = panel.querySelector<HTMLElement>('.ask-scroll')!;
  const status = panel.querySelector<HTMLElement>('.ask-status')!;
  const review = panel.querySelector<HTMLButtonElement>('.ask-review')!;
  const history: ChatMessage[] = [];
  let draft = { service: team || label, vehicle: '', notes: '' };

  function openReview(details: EnquiryDraft = draft) {
    if (panel.open) panel.close();
    dialog!.dispatchEvent(new CustomEvent('wrp:review-enquiry', { detail: details }));
  }
  startPricer(panel, openReview);
  review.addEventListener('click', () => openReview());

  function append(text: string, role: ChatMessage['role']) {
    const line = document.createElement('p');
    line.className = 'ask-' + role;
    line.dir = 'auto';
    const speaker = document.createElement('span');
    speaker.className = 'ask-sr';
    speaker.textContent = (role === 'user' ? (ar ? 'أنت' : 'You') : (ar ? 'اسأل WRP' : 'Ask WRP')) + ': ';
    line.appendChild(speaker);
    line.appendChild(document.createTextNode(text));
    feed.appendChild(line);
    scroll.scrollTop = scroll.scrollHeight;
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    const content = input.value.trim();
    if (!content || send.disabled) return;
    const question: ChatMessage = { role: 'user', content };
    append(content, 'user');
    input.value = '';
    if (wantsStudioContact(content)) {
      const answer = ar ? 'اختر واتساب أو الهاتف للتواصل مع فريق الورشة.' : 'Choose WhatsApp or phone to reach the studio team.';
      append(answer, 'assistant');
      history.push(question, { role: 'assistant', content: answer });
      status.textContent = '';
      input.dispatchEvent(new CustomEvent('wrp:open-contact', { bubbles: true }));
      return;
    }
    const availability = /(?:available|availability|free slot|open slot).*(?:today|tomorrow|monday|tuesday|wednesday|thursday|friday|saturday|sunday)|(?:today|tomorrow).*(?:available|slot)|(?:موعد|مواعيد).*(?:متاح|اليوم|غد)|(?:متاح|فاضي).*(?:اليوم|غد)/i.test(content);
    const inspection = /(?:my|this|these).*(?:scratch|dent|paint damage)|(?:خدش|خدوش|تلف).*(?:سيارتي|السيارة)|سيارتي.*(?:خدش|خدوش|تلف)/i.test(content);
    if (availability || inspection) {
      const answer = availability
        ? (ar ? 'للتأكد من توفر موعد، اختر «تواصل مع فريق الورشة» وأخبر الفريق بالوقت الذي يناسبك.' : 'Choose “Ask the studio team” to check availability. Tell them which day and time work for you.')
        : (ar ? 'لتقييم الضرر، اختر «تواصل مع فريق الورشة». يمكنك إرسال صورة عبر واتساب.' : 'Choose “Ask the studio team” for an assessment. You can send a photo of the affected area on WhatsApp.');
      append(answer, 'assistant');
      history.push(question, { role: 'assistant', content: answer });
      const contactAction = teamButton.cloneNode(true) as HTMLButtonElement;
      feed.appendChild(contactAction);
      contactAction.focus();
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
        scroll.scrollTop = scroll.scrollHeight;
      }
      if (result.prices.length) {
        const list = document.createElement('ul');
        for (const price of result.prices) {
          const row = document.createElement('li');
          row.textContent = price;
          list.appendChild(row);
        }
        feed.appendChild(list);
        scroll.scrollTop = scroll.scrollHeight;
      }
      history.push(question, { role: 'assistant', content: [result.answer, ...result.prices].join('\n').slice(0,1600) });
      draft = { service: result.service === service ? label : otherLabel, vehicle: result.vehicle, notes: result.notes };
      status.textContent = '';
      review.hidden = !result.review;
      if (result.review && panel.open && activeView === 'chat' && !document.querySelector('[data-contact-dialog][open]')) openReview();
    } catch {
      input.value ||= content;
      status.textContent = ar ? 'تعذّر الاتصال. حاول مجدداً أو افتح نموذج الطلب.' : 'Connection interrupted. Try again or open the enquiry form.';
    } finally {
      send.disabled = false;
    }
  });
}
