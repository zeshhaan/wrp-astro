import { washPriceClass } from '../quote/models';

export type EnquiryDraft = { service: string; vehicle: string; notes: string };

export function startPricer(panel: HTMLDialogElement, review: (draft: EnquiryDraft) => void) {
  const root = panel.querySelector<HTMLElement>('[data-pricer]')!;
  const ar = panel.lang === 'ar';
  const form = root.querySelector('form')!;
  const vehicle = form.querySelector('input')!;
  const selects = Array.from(form.querySelectorAll('select'));
  const packages = selects.find(select => select.name === 'package')!;
  const body = selects.find(select => select.name === 'body')!;
  const bodyChoice = form.querySelector<HTMLElement>('[data-body-choice]')!;
  const card = root.querySelector<HTMLElement>('.ask-estimate')!;
  const heading = card.querySelector<HTMLElement>('h3')!;
  let draft: EnquiryDraft | undefined;

  function clearBodyChoice() {
    vehicle.setCustomValidity('');
    body.value = '';
    body.required = false;
    bodyChoice.hidden = true;
  }
  vehicle.addEventListener('input', clearBodyChoice);
  packages.addEventListener('change', clearBodyChoice);

  form.addEventListener('submit', event => {
    event.preventDefault();
    const name = vehicle.value.trim();
    if (!name) {
      vehicle.setCustomValidity(ar ? 'أدخل ماركة السيارة وطرازها.' : 'Enter your make and model.');
      vehicle.reportValidity();
      return;
    }
    const option = packages.selectedOptions[0].dataset;
    const service = option.service;
    if (!service) return;
    const interior = option.from !== undefined;
    const size = washPriceClass(name) ?? body.value;
    if (!interior && size !== 'sedan' && size !== 'suv') {
      bodyChoice.hidden = false;
      body.required = true;
      body.focus();
      return;
    }
    const value = interior ? option.from : (size === 'suv' ? option.suv : option.sedan);
    if (value === undefined) return;
    const amount = new Intl.NumberFormat(ar ? 'ar-AE-u-nu-arab' : 'en-AE').format(Number(value));
    const price = ar ? amount + ' د.إ' : 'AED ' + amount;
    const displayPrice = interior ? (ar ? 'ابتداءً من ' : 'From ') + price : price;
    const packageName = [option.package, option.tagline].filter(Boolean).join(' · ');
    draft = { service, vehicle: name, notes: [packageName, displayPrice].filter(Boolean).join(' · ') };

    card.dataset.service = interior ? 'interior' : 'wash';
    card.querySelector<HTMLElement>('[data-estimate-service]')!.textContent = interior ? '' : service;
    heading.textContent = packageName || service;
    card.querySelector<HTMLElement>('[data-estimate-vehicle]')!.textContent = name;
    card.querySelector<HTMLElement>('[data-estimate-price]')!.textContent = displayPrice;
    form.hidden = true;
    card.hidden = false;
    heading.focus();
  });

  card.querySelector('[data-price-edit]')!.addEventListener('click', () => {
    draft = undefined;
    card.hidden = true;
    form.hidden = false;
    vehicle.focus();
    vehicle.select();
  });
  card.querySelector('[data-price-review]')!.addEventListener('click', () => {
    if (draft) review(draft);
  });
}
