/**
 * Store details and booking settings. Edit this file when Treasury's details change.
 * Used by both the browser and the server.
 */
export const store = {
  name: 'Treasury by Mihlali Ndamase',
  address: 'The Marc, 129 Rivonia Road, Sandton',
  hours: ['Mon to Fri 9:00 to 18:00', 'Sat 9:00 to 15:00'],

  /** International format without "+", such as 27XXXXXXXXX. WhatsApp buttons stay hidden while empty. */
  whatsapp: '',

  /** Refundable rental deposit in rand, or null while it is unconfirmed. */
  rentalDeposit: null,

  fitting: {
    minutes: 60,
    weeksAhead: 3,
    /** Weekly fitting times. Each one takes a single booking per date. */
    times: {
      Mon: ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00'],
      Tue: ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00'],
      Wed: ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00'],
      Thu: ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00'],
      Fri: ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00'],
      Sat: ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00'],
    },
    /** Dates without fittings, as YYYY-MM-DD. */
    closedDates: ['2026-12-25', '2026-12-26', '2027-01-01'],
  },
};
