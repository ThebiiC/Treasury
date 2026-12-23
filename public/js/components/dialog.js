const messages = {
  'rental-terms': ['Rental terms', 'We confirm the rental period, deposit and care terms with you before you pay.'],
  'size-guide': ['Size guide', 'We will confirm your size with you at your fitting.'],
  privacy: [
    'Privacy notice',
    'When you book, we keep your name, email address, WhatsApp number and fitting details so that we can confirm and arrange your visit. We also keep daily totals of visits, pages opened, gowns viewed and filters used. These totals are anonymous and are never linked to you.',
  ],
};

/** Any button with data-dialog="name" opens the matching message. */
export function startDialogs() {
  const dialog = document.getElementById('dialog');
  document.addEventListener('click', (event) => {
    const opener = event.target.closest('[data-dialog]');
    if (!opener) return;
    const [title, text] = messages[opener.dataset.dialog];
    dialog.querySelector('h2').textContent = title;
    dialog.querySelector('p').textContent = text;
    dialog.showModal();
  });
}
