/**
 * Lokasi (SPEC §6.9, A15): address, Waze / Google Maps links, click-to-load
 * map (Google gets no request until the visitor asks), hours table, and the
 * open/closed badge in Malaysia time.
 */
import { copy } from '../copy';
import { business } from '../data/business';
import { formatTime, localTime, statusAt } from '../order/hours';
import { formatPhoneMY, whatsappUrl } from '../order/whatsapp';
import { h } from './menuPanel';

export function mapLinks(): { waze: string; google: string; embed: string } {
  const g = business.geo;
  const q = g ? `${g.lat},${g.lng}` : business.mapQuery;
  return {
    waze: g ? `https://waze.com/ul?ll=${g.lat},${g.lng}&navigate=yes` : `https://waze.com/ul?q=${encodeURIComponent(q)}`,
    google: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`,
    embed: `https://maps.google.com/maps?q=${encodeURIComponent(q)}&z=16&output=embed`,
  };
}

export function mountLocation(host: HTMLElement): void {
  const links = mapLinks();
  const badge = h('p', { className: 'open-badge', hidden: true });
  const address = h('address', { className: 'address' }, h('span', { className: 'visually-hidden' }, `${copy.location.addressLabel}: `), business.address, h('br'), h('span', { className: 'landmark' }, copy.location.landmark(business.landmark, business.mapQuery.split(',')[0]!)));
  const buttons = h(
    'div',
    { className: 'map-buttons' },
    h('a', { className: 'btn btn-secondary', href: links.waze, target: '_blank', rel: 'noopener' }, copy.location.waze),
    h('a', { className: 'btn btn-secondary', href: links.google, target: '_blank', rel: 'noopener' }, copy.location.googleMaps),
  );

  const contact = h(
    'div',
    { className: 'contact' },
    h('p', { className: 'contact-phone' }, `${copy.location.phoneLabel}: `, h('a', { href: `tel:+${business.whatsappNumber}` }, formatPhoneMY(business.whatsappNumber))),
    h('a', { className: 'btn btn-chat', href: whatsappUrl(business.whatsappNumber), target: '_blank', rel: 'noopener' }, copy.location.chat),
  );

  const load = h('button', { type: 'button', className: 'btn btn-primary' }, copy.location.loadMap);
  const map = h('div', { className: 'map' }, h('div', { className: 'map-art', 'aria-hidden': 'true' }), load);
  load.addEventListener('click', () => {
    const frame = h('iframe', { title: copy.location.mapTitle, src: links.embed, loading: 'lazy', referrerPolicy: 'no-referrer-when-downgrade' });
    map.replaceChildren(frame);
    frame.focus();
  });

  const hours = business.hours;
  const table = h('table', { className: 'hours' });
  if (hours) {
    copy.location.days.forEach((day, i) => {
      const shifts = hours[i] ?? [];
      const row = table.insertRow();
      row.dataset.day = String(i);
      row.append(
        h('th', { scope: 'row' }, day),
        h('td', {}, shifts.length ? shifts.map((s) => copy.location.shift(formatTime(s.open), formatTime(s.close))).join(', ') : copy.location.closedDay),
      );
    });
  } else {
    table.append(h('caption', {}, '{{HOURS}}'));
  }

  host.replaceChildren(
    h('div', { className: 'loc-info' }, badge, address, buttons, h('h3', {}, copy.location.contactHeading), contact, h('h3', {}, copy.location.hoursHeading), table),
    map,
  );

  if (!hours) return;
  const update = () => {
    const now = localTime(new Date(), business.timeZone);
    const st = statusAt(now, hours);
    badge.hidden = false;
    badge.classList.toggle('is-open', st.open);
    badge.textContent = st.open
      ? copy.location.open
      : st.nextDay === null
        ? copy.location.closedDay
        : copy.location.closed(st.nextDay === now.day ? copy.location.today : copy.location.days[st.nextDay]!, formatTime(st.nextMinutes));
    for (const row of table.rows) row.classList.toggle('is-today', row.dataset.day === String(now.day));
  };
  update();
  setInterval(update, 60_000);
}
