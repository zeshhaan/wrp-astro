// Usage: GOG_ACCOUNT=... node scripts/ga4-monthly-report.mjs YYYY-MM > report.md
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const month = process.argv[2];
if (!/^20\d{2}-(0[1-9]|1[0-2])$/.test(month ?? '')) {
  throw new Error('Supply a month in YYYY-MM format');
}
const [year, monthNumber] = month.split('-').map(Number);
const end = new Date(Date.UTC(year, monthNumber, 0)).toISOString().slice(0, 10);
const run = promisify(execFile);

async function report(dimensions, metrics) {
  const rows = [];
  const limit = 1000;
  for (let offset = 0; ; offset += limit) {
    const { stdout } = await run('gog', [
      '--readonly', '--no-input', '--json', 'analytics', 'report', '552944143',
      '--from', month + '-01', '--to', end, '--dimensions', dimensions, '--metrics', metrics,
      '--max', String(limit), '--offset', String(offset),
    ], { maxBuffer: 8 * 1024 * 1024 });
    const result = JSON.parse(stdout);
    const page = result.rows ?? [];
    for (const row of page) {
      rows.push([...row.dimensionValues.map(v => v.value), ...row.metricValues.map(v => Number(v.value))]);
    }
    if (page.length < limit) return rows;
  }
}

const [totals, channels, events, forms, pages] = await Promise.all([
  report('yearMonth', 'sessions,totalUsers,screenPageViews,sessionKeyEventRate:generate_lead'),
  report('sessionDefaultChannelGroup', 'sessions,keyEvents:generate_lead'),
  report('eventName', 'eventCount,totalUsers'),
  report('eventName,customEvent:form_id', 'eventCount'),
  report('landingPage', 'sessions,keyEvents:generate_lead'),
]);

function table(title, headings, rows) {
  console.log('\n## ' + title + '\n');
  const line = cells => '| ' + cells.map(cell => String(cell).replaceAll('|', '\\|').replace(/[\r\n]/g, ' ')).join(' | ') + ' |';
  console.log([line(headings), line(headings.map(() => '---')), ...rows.map(line)].join('\n'));
}

const [, sessions, users, views, leadRate] = totals[0] ?? ['', 0, 0, 0, 0];
console.log('# WRP monthly website report · ' + month + '\n');
console.log('GA4 property 552944143 · UAE time · ' + month + '-01 through ' + end + '\n');
console.log(sessions + ' sessions, ' + users + ' users, ' + views + ' page views. ' +
  (100 * leadRate).toFixed(2) + '% of sessions recorded a lead.');
table('Acquisition', ['Session channel', 'Sessions', 'Lead key events'], channels);
const byName = new Map(events.map(([name, count, people]) => [name, [count, people]]));
const names = ['generate_lead', 'phone_click', 'whatsapp_click', 'email_click', 'maps_click', 'instagram_click', 'ask_wrp_open'];
table('Enquiries and contact activity', ['Event', 'Count', 'Users'], names.map(name => [name, ...(byName.get(name) ?? ['—', '—'])]));
console.log('\nA dash means GA4 returned no row for the month. The newer contact and chat events begin with the site rollout. Contact clicks and chat opens measure intent. The studio records confirmed bookings separately.');
table('Saved enquiry forms and Tally submissions', ['WRP form', 'Lead events'],
  forms.filter(([name]) => name === 'generate_lead').map(([, form, count]) => [form, count]));
// Display public landing paths only. Unknown or noncanonical paths are pooled.
const paths = new Map();
for (const [path, visits, leads] of pages) {
  const label = /^\/(?:ar(?:\/|$))?(?:(?:services|blog|portfolio)\/[a-z0-9-]{1,90}\/?|contact-us\/?|quote\/?)?$/.test(path) ? path : 'Other landing pages';
  const [previousVisits, previousLeads] = paths.get(label) ?? [0, 0];
  paths.set(label, [visits + previousVisits, leads + previousLeads]);
}
table('Landing pages credited with leads', ['Session landing page', 'Sessions', 'Lead key events'],
  [...paths].filter(([, [, leads]]) => leads > 0).sort((a, b) => b[1][1] - a[1][1]).map(([label, counts]) => [label, ...counts]));
