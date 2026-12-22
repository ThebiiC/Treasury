/** Every address in the store. The server uses this to answer unknown addresses with a 404. */
export const paths = {
  home: '/',
  gowns: '/gowns',
  gown: (id) => `/gowns/${id}`,
  bag: '/bag',
  fitting: '/book-a-fitting',
  booked: '/fitting-booked',
  owner: '/owner',
};

/** Returns { page, id } for a pathname, or null when nothing lives there. */
export function matchRoute(pathname) {
  const path = pathname.length > 1 ? pathname.replace(/\/$/, '') : pathname;
  const page = ['home', 'gowns', 'bag', 'fitting', 'booked', 'owner'].find((name) => paths[name] === path);
  if (page) return { page };
  const gown = path.match(/^\/gowns\/([a-z0-9-]+)$/);
  return gown ? { page: 'gown', id: gown[1] } : null;
}
