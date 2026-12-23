import { findGown, sizes } from '../public/js/shared/catalogue.js';
import { localDate } from '../public/js/shared/slots.js';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
/** Letters, spaces and name punctuation only, so a name cannot carry a web link into our emails. */
const NAME = /^\p{L}(?:[\p{L}\p{M}'’ -]|\.(?= |$))*$/u;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export const SLOT_TAKEN = 'That fitting time is no longer open. Choose another time.';

const text = (value) => (typeof value === 'string' ? value.trim() : '');
const isDate = (value) => DATE.test(value) && !Number.isNaN(Date.parse(value));

/**
 * Checks what a customer sent and returns { booking, errors }.
 * Only known fields are copied, so nothing unexpected is ever stored.
 */
export function checkBooking(input, { openSlots, now }) {
  const source = input && typeof input === 'object' ? input : {};
  const errors = {};
  const booking = {
    slot: text(source.slot),
    reason: text(source.reason),
    name: text(source.name).replace(/ +/g, ' '),
    email: text(source.email).toLowerCase(),
    phone: text(source.phone).replace(/[\s()-]/g, ''),
  };

  if (!openSlots.includes(booking.slot)) errors.slot = SLOT_TAKEN;
  if (!['buy', 'rent'].includes(booking.reason)) errors.reason = 'Choose whether you want to buy or rent.';
  if (booking.name.length > 80 || !NAME.test(booking.name)) errors.name = 'Enter your name, using letters only.';
  if (booking.email.length > 254 || !EMAIL.test(booking.email)) errors.email = 'Enter a full email address, such as you@example.com.';
  if (!/^\+?\d{9,15}$/.test(booking.phone)) errors.phone = 'Enter your full WhatsApp number, using digits only.';

  if (source.gown != null) {
    const gown = findGown(source.gown);
    const size = Number(source.size);
    if (!gown) errors.gown = 'That gown is no longer in the store. Choose another gown.';
    if (!sizes.includes(size)) errors.size = 'Choose a size from the list.';
    if (!['eft', 'card'].includes(source.payment)) errors.payment = 'Choose how you would like to pay.';
    Object.assign(booking, { gown: gown?.id, size, payment: source.payment });

    if (booking.reason === 'buy') {
      if (!['collect', 'delivery'].includes(source.receive)) errors.receive = 'Choose collection or delivery.';
      booking.receive = source.receive;
    }
    if (booking.reason === 'rent') {
      const eventDate = text(source.eventDate);
      if (!isDate(eventDate) || eventDate < localDate(now)) errors.eventDate = 'Choose the date of your event.';
      else if (!errors.slot && eventDate < booking.slot.slice(0, 10)) errors.eventDate = 'Your fitting is after your event. Choose an earlier fitting time.';
      booking.eventDate = eventDate;
    }
  }

  return { booking, errors };
}
