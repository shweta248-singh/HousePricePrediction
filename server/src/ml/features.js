import { topCategories } from './data.js';

export function buildFeatureConfig(rows) {
  return {
    numeric: ['houseSize', 'bed', 'bath', 'acreLot'],
    states: topCategories(rows, 'state', 18),
    cities: topCategories(rows, 'city', 30),
    statuses: topCategories(rows, 'status', 4)
  };
}

export function rowToFeatures(row, config) {
  const numeric = [
    Number(row.houseSize || 0),
    Number(row.bed || 0),
    Number(row.bath || 0),
    Math.log1p(Math.max(0, Number(row.acreLot || 0)))
  ];

  const stateFeatures = config.states.map((state) => (row.state === state ? 1 : 0));
  const cityFeatures = config.cities.map((city) => (row.city === city ? 1 : 0));
  const statusFeatures = config.statuses.map((status) => (row.status === status ? 1 : 0));

  return [...numeric, ...stateFeatures, ...cityFeatures, ...statusFeatures];
}

export function featureNames(config) {
  return [
    'house size (sq ft)',
    'bedrooms',
    'bathrooms',
    'lot size (log acres)',
    ...config.states.map((state) => `state: ${state}`),
    ...config.cities.map((city) => `city: ${city}`),
    ...config.statuses.map((status) => `status: ${status}`)
  ];
}
