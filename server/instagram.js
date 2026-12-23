/**
 * SAMPLE NUMBERS. The store is not connected to Instagram, and the owner view says so.
 * To connect it, replace this function with one that reads both accounts through Instagram's
 * official API, return the same shape, and set sample to false.
 */
export function instagramReport() {
  return {
    sample: true,
    accounts: {
      treasury: [
        { gown: 'feathered-crystal', views: 48200, likes: 3910 },
        { gown: 'red-velvet', views: 41700, likes: 3540 },
        { gown: 'emerald-vine', views: 29300, likes: 2120 },
        { gown: 'black-gold-brocade', views: 22800, likes: 1490 },
        { gown: 'gold-one-shoulder', views: 17500, likes: 1130 },
      ],
      rentals: [
        { gown: 'mint-crystal-halter', views: 26400, likes: 1980 },
        { gown: 'sky-blue-pleated', views: 21900, likes: 1720 },
        { gown: 'ombre-tulle', views: 18600, likes: 1310 },
        { gown: 'lime-satin', views: 12100, likes: 840 },
        { gown: 'green-draped', views: 9700, likes: 610 },
      ],
    },
  };
}
