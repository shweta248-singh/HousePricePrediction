# House Price Prediction (Basic)

Professional MERN-stack regression project that trains a Linear Regression model from `realtor-data.zip.csv`, handles missing values and outliers, visualizes relationships, and exposes a production-ready prediction UI.

## Features

- Data preprocessing: missing values, numeric cleaning, outlier removal, categorical encoding.
- Visualization: area vs price chart, bedrooms/bathrooms trends, location samples.
- Model development: Linear Regression trained on area, bedrooms, bathrooms, lot size, status, and location.
- Metrics: MAE and RMSE with plain-English explanation.
- MERN UI: React dashboard + Express API + optional MongoDB prediction history.

## Setup

```bash
npm run install:all
npm run train
npm run dev
```

Open the React app at `http://localhost:5173`.

## Dataset

By default training reads:

```text
C:\Users\hp\Downloads\archive\realtor-data.zip.csv
```

To use another CSV:

```bash
$env:DATASET_PATH="C:\path\to\realtor-data.zip.csv"
npm run train
```

## Production

```bash
npm run build
npm start
```

Set these environment variables in deployment:

- `PORT`: server port.
- `CLIENT_ORIGIN`: allowed frontend origin.
- `MONGODB_URI`: optional MongoDB connection string for prediction history.
- `DATASET_PATH`: optional CSV path for retraining.

## Deployment Readiness

This project is ready for academic/demo deployment. It includes a trained Linear Regression model, React prediction dashboard, Express API, preprocessing summary, model metrics, visualizations, and dynamic feature contribution signals for each prediction.

For full production-level use, the project can be extended with authentication, stronger request validation, centralized logging/monitoring, a managed cloud database, automated retraining, and further model accuracy improvements.
