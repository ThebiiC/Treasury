import { store } from '../shared/store.js';

/** Rand with a space between thousands: 12500 becomes "R12 500". */
export function rand(amount) {
  return `R${String(amount).replace(/\B(?=(\d{3})+$)/g, '\u00a0')}`;
}

export function priceLabel(gown, mode) {
  if (mode === 'rent') return gown.rent == null ? '' : `Rent ${rand(gown.rent)}`;
  return gown.price == null ? '' : rand(gown.price);
}

export function depositLabel() {
  return store.rentalDeposit == null ? '' : `Deposit ${rand(store.rentalDeposit)}, returned with the gown.`;
}
