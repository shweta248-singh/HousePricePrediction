import fs from 'node:fs/promises';
import path from 'node:path';
import { config, modelPath } from './config.js';
import { loadRows, preprocessRows } from './ml/data.js';
import { applyScaler, createScaler, metrics, predictWithWeights, trainLinearRegression } from './ml/linearRegression.js';
import { buildFeatureConfig, featureNames, rowToFeatures } from './ml/features.js';

function shuffle(rows) {
  const copy = [...rows];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildCharts(rows) {
  const sampled = rows
    .filter((row) => row.houseSize && row.price)
    .slice(0, 700)
    .map((row) => ({
      area: Math.round(row.houseSize),
      price: Math.round(row.price),
      bed: row.bed,
      city: row.city,
      state: row.state
    }));

  const byBedrooms = new Map();
  for (const row of rows) {
    const key = String(Math.min(8, Math.max(0, Math.round(row.bed))));
    const current = byBedrooms.get(key) || { bed: key, count: 0, total: 0 };
    current.count += 1;
    current.total += row.price;
    byBedrooms.set(key, current);
  }

  return {
    areaVsPrice: sampled,
    averageByBedrooms: [...byBedrooms.values()]
      .map((item) => ({ bed: item.bed, averagePrice: Math.round(item.total / item.count) }))
      .sort((a, b) => Number(a.bed) - Number(b.bed))
  };
}

async function main() {
  console.log(`Loading dataset: ${config.datasetPath}`);
  const rawRows = await loadRows(config.datasetPath);
  const { rows, summary } = preprocessRows(rawRows);
  const shuffled = shuffle(rows);
  const splitIndex = Math.floor(shuffled.length * 0.8);
  const trainRows = shuffled.slice(0, splitIndex);
  const testRows = shuffled.slice(splitIndex);
  const featureConfig = buildFeatureConfig(trainRows);
  const names = featureNames(featureConfig);

  const xTrainRaw = trainRows.map((row) => rowToFeatures(row, featureConfig));
  const xTestRaw = testRows.map((row) => rowToFeatures(row, featureConfig));
  const yTrain = trainRows.map((row) => Math.log(row.price));
  const yTestActual = testRows.map((row) => row.price);
  const scaler = createScaler(xTrainRaw);
  const xTrain = applyScaler(xTrainRaw, scaler);
  const xTest = applyScaler(xTestRaw, scaler);
  const weights = trainLinearRegression(xTrain, yTrain);
  const logPredictions = predictWithWeights(xTest, weights);
  const predictions = logPredictions.map((value) => Math.round(Math.exp(value)));
  const modelMetrics = metrics(yTestActual, predictions);
  const featureImportance = names
    .map((name, index) => ({ name, weight: weights[index + 1], impact: Math.abs(weights[index + 1]) }))
    .sort((a, b) => b.impact - a.impact)
    .slice(0, 12);

  const model = {
    trainedAt: new Date().toISOString(),
    algorithm: 'Linear Regression',
    target: 'price',
    labelTransform: 'natural log',
    datasetPath: config.datasetPath,
    featureConfig,
    featureNames: names,
    scaler,
    weights,
    metrics: modelMetrics,
    preprocessing: summary,
    charts: buildCharts(rows),
    featureImportance
  };

  await fs.mkdir(path.dirname(modelPath), { recursive: true });
  await fs.writeFile(modelPath, JSON.stringify(model, null, 2));

  console.log(`Model saved to ${modelPath}`);
  console.log(`Rows used after preprocessing: ${summary.finalCount}`);
  console.log(`MAE: $${Math.round(modelMetrics.mae).toLocaleString('en-US')}`);
  console.log(`RMSE: $${Math.round(modelMetrics.rmse).toLocaleString('en-US')}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
