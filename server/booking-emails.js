import { findGown } from '../public/js/shared/catalogue.js';
import { formatDate, formatSlot } from '../public/js/shared/slots.js';
import { store } from '../public/js/shared/store.js';
import { sendMail } from './mail.js';

function details(booking) {
  const gown = findGown(booking.gown);
  return [
    `Time: ${formatSlot(booking.slot)}`,
    `Place: ${store.address}`,
    `Fitting: ${booking.reason === 'rent' ? 'Rental fitting' : 'Try on to buy'}`,
    gown && `Gown: ${gown.name}, size ${booking.size}`,
    booking.eventDate && `Event date: ${formatDate(booking.eventDate)}`,
    `Reference: ${booking.reference}`,
  ].filter(Boolean).join('\n');
}

/** The confirmation for the customer, and the notice for the company. */
export function bookingEmails(booking, companyAddress) {
  return [
    {
      to: booking.email,
      subject: `Your Treasury fitting, ${formatSlot(booking.slot)}`,
      text: `Hello ${booking.name},\n\nYour fitting is booked. We look forward to seeing you.\n\n${details(booking)}\n\nTo change or cancel your fitting, reply to this email.\n\n${store.name}\n`,
    },
    {
      to: companyAddress,
      subject: `New fitting, ${formatSlot(booking.slot)}`,
      text: `${details(booking)}\n\nCustomer: ${booking.name}\nCustomer email: ${booking.email}\nCustomer WhatsApp: ${booking.phone}\n`,
    },
  ];
}

/**
 * Returns a function that emails both sides and says whether the customer's email was accepted.
 * A failed email is logged and never affects the booking.
 */
export function createNotifier({ address, send }) {
  return async (booking) => {
    const results = await Promise.all(bookingEmails(booking, address).map((email) => send(email).then(() => true, (error) => {
      console.error(`An email about booking ${booking.reference} was not sent. ${error.message}`);
      return false;
    })));
    return results[0];
  };
}

/** Booking emails stay off (null) until the company's address and password are set. */
export function notifierFrom({ EMAIL_ADDRESS: address, EMAIL_PASSWORD: password, EMAIL_HOST: host, EMAIL_PORT: port }) {
  if (!address || !password) return null;
  const account = { host: host || 'smtp.gmail.com', port: Number(port || 465), address, password, name: store.name };
  return createNotifier({ address, send: (email) => sendMail(account, email) });
}
