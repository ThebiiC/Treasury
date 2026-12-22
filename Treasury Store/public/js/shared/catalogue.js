/**
 * The gowns, and the options customers can filter by.
 * price and rent are in rand, or null to show "to be confirmed".
 * ratio is the photo's width / height, so its space is kept while it loads.
 */
export const occasions = ['Wedding guest', 'Matric dance', 'Gala', 'Cocktail'];

export const colours = {
  Emerald: '#0F5B45',
  Lime: '#B7C93A',
  Fuchsia: '#C2267A',
  Red: '#A3121F',
  Black: '#141414',
  Blush: '#E9C3B8',
};

export const sizes = [6, 8, 10, 12, 14];

export const gowns = [
  {
    id: 'black-feather',
    name: 'Black and gold feather gown',
    image: '/assets/gown.jpg',
    ratio: '320/795',
    occasions: ['Gala', 'Cocktail'],
    colour: 'Black',
    price: null,
    rent: null,
    note: '',
  },
  {
    id: 'crystal-collar',
    name: 'Crystal collar gown',
    image: '/assets/hangers.jpg',
    ratio: '566/872',
    occasions: ['Cocktail', 'Wedding guest'],
    colour: 'Blush',
    price: null,
    rent: null,
    note: '',
  },
  {
    id: 'emerald-beaded',
    name: 'Emerald beaded gown',
    image: '/assets/rack1.jpg',
    ratio: '330/700',
    occasions: ['Gala', 'Matric dance'],
    colour: 'Emerald',
    price: null,
    rent: null,
    note: '',
  },
  {
    id: 'champagne-embellished',
    name: 'Champagne embellished gown',
    image: '/assets/rack2.jpg',
    ratio: '340/640',
    occasions: ['Wedding guest', 'Matric dance'],
    colour: 'Blush',
    price: null,
    rent: null,
    note: '',
  },
];

export const accessories = [
  { name: 'Clutch', image: '/assets/clutch.jpg', alt: 'Black bow clutch' },
  { name: 'Earrings', image: '/assets/earrings.jpg', alt: 'Gold drop earrings' },
];

export function findGown(id) {
  return gowns.find((gown) => gown.id === id) ?? null;
}
