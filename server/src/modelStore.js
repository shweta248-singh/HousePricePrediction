import fs from 'node:fs/promises';
import { modelPath } from './config.js';
import { applyScaler, predictWithWeights } from './ml/linearRegression.js';
import { rowToFeatures } from './ml/features.js';

let cachedModel = null;

export async function getModel() {
  if (cachedModel) return cachedModel;
  const file = await fs.readFile(modelPath, 'utf8');
  cachedModel = JSON.parse(file);
  return cachedModel;
}

export async function predictPrice(input) {
  const model = await getModel();
  const row = {
    houseSize: Number(input.houseSize),
    bed: Number(input.bed),
    bath: Number(input.bath),
    acreLot: Number(input.acreLot || 0),
    status: input.status || model.preprocessing.imputation.common.status,
    city: input.city || model.preprocessing.imputation.common.city,
    state: input.state || model.preprocessing.imputation.common.state
  };

  const rawFeatures = [rowToFeatures(row, model.featureConfig)];
  const scaledFeatures = applyScaler(rawFeatures, model.scaler);
  const [logPrediction] = predictWithWeights(scaledFeatures, model.weights);
  const price = Math.max(0, Math.round(Math.exp(logPrediction)));
  const numericFeatureCount = model.featureConfig.numeric?.length || 4;
  const featureContributions = model.featureNames
    .map((name, index) => ({
      name,
      contribution: model.weights[index + 1] * scaledFeatures[0][index],
      impact: Math.abs(model.weights[index + 1] * scaledFeatures[0][index]),
      active: index < numericFeatureCount || rawFeatures[0][index] !== 0
    }))
    .filter((item) => item.active)
    .sort((a, b) => b.impact - a.impact)
    .slice(0, 12);

  return {
    price,
    formattedPrice: price.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }),
    input: row,
    featureContributions
  };
}
