import express from 'express';
import { Prediction } from './models/Prediction.js';
import { getModel, predictPrice } from './modelStore.js';

export const router = express.Router();

router.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

router.get('/model', async (_req, res, next) => {
  try {
    const model = await getModel();
    res.json({
      algorithm: model.algorithm,
      trainedAt: model.trainedAt,
      metrics: model.metrics,
      preprocessing: model.preprocessing,
      featureImportance: model.featureImportance,
      options: {
        states: model.featureConfig.states,
        cities: model.featureConfig.cities,
        statuses: model.featureConfig.statuses
      },
      charts: model.charts
    });
  } catch (error) {
    next(error);
  }
});

router.post('/predict', async (req, res, next) => {
  try {
    const required = ['houseSize', 'bed', 'bath', 'city', 'state'];
    const missing = required.filter((key) => req.body[key] === undefined || req.body[key] === '');
    if (missing.length) {
      return res.status(400).json({ message: `Missing fields: ${missing.join(', ')}` });
    }

    const result = await predictPrice(req.body);
    if (Prediction.db.readyState === 1) {
      await Prediction.create({ input: result.input, price: result.price });
    }
    return res.json(result);
  } catch (error) {
    return next(error);
  }
});

router.get('/predictions', async (_req, res, next) => {
  try {
    if (Prediction.db.readyState !== 1) return res.json([]);
    const records = await Prediction.find().sort({ createdAt: -1 }).limit(10).lean();
    return res.json(records);
  } catch (error) {
    return next(error);
  }
});
