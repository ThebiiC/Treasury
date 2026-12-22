import { store } from '../shared/store.js';

/** Rand with a space between thousands: 12500 becomes "R12 500". */
export function rand(amount) {
  return `R${String(amount).replace(/\B(?=(\d{3})+$)/g, '\u00a0')}`;
}

export function priceLabel(gown, mode) {
  if (mode === 'rent') return gown.rent == null ? 'Rental fee to be confirmed' : `Rent ${rand(gown.rent)}`;
  return gown.price == null ? 'Price to be confirmed' : rand(gown.price);
}

export function depositLabel() {
  const amount = store.rentalDeposit == null ? 'Deposit amount to be confirmed' : `Deposit ${rand(store.rentalDeposit)}`;
  return `${amount}, returned with the gown.`;
}
