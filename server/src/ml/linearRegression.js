const EPSILON = 1e-8;

function dot(a, b) {
  let sum = 0;
  for (let i = 0; i < a.length; i += 1) sum += a[i] * b[i];
  return sum;
}

export function trainLinearRegression(features, labels, options = {}) {
  const learningRate = options.learningRate ?? 0.035;
  const iterations = options.iterations ?? 320;
  const lambda = options.lambda ?? 0.001;
  const rows = features.length;
  const columns = features[0].length;
  const weights = Array(columns + 1).fill(0);

  for (let step = 0; step < iterations; step += 1) {
    const gradients = Array(columns + 1).fill(0);

    for (let i = 0; i < rows; i += 1) {
      let prediction = weights[0];
      for (let j = 0; j < columns; j += 1) {
        prediction += weights[j + 1] * features[i][j];
      }
      const error = prediction - labels[i];
      gradients[0] += error;
      for (let j = 0; j < columns; j += 1) {
        gradients[j + 1] += error * features[i][j];
      }
    }

    weights[0] -= (learningRate * gradients[0]) / rows;
    for (let j = 1; j < weights.length; j += 1) {
      weights[j] -= learningRate * ((gradients[j] / rows) + lambda * weights[j]);
    }
  }

  return weights;
}

export function createScaler(featureRows) {
  const columns = featureRows[0].length;
  const means = Array(columns).fill(0);
  const stds = Array(columns).fill(1);

  for (const row of featureRows) {
    row.forEach((value, index) => {
      means[index] += value;
    });
  }
  for (let i = 0; i < columns; i += 1) means[i] /= featureRows.length;

  for (const row of featureRows) {
    row.forEach((value, index) => {
      stds[index] += (value - means[index]) ** 2;
    });
  }
  for (let i = 0; i < columns; i += 1) {
    stds[i] = Math.sqrt(stds[i] / featureRows.length) || 1;
  }

  return { means, stds };
}

export function applyScaler(featureRows, scaler) {
  return featureRows.map((row) =>
    row.map((value, index) => (value - scaler.means[index]) / (scaler.stds[index] + EPSILON))
  );
}

export function predictWithWeights(featureRows, weights) {
  return featureRows.map((row) => weights[0] + dot(weights.slice(1), row));
}

export function metrics(actual, predicted) {
  let absoluteError = 0;
  let squaredError = 0;
  for (let i = 0; i < actual.length; i += 1) {
    const error = predicted[i] - actual[i];
    absoluteError += Math.abs(error);
    squaredError += error ** 2;
  }
  return {
    mae: absoluteError / actual.length,
    rmse: Math.sqrt(squaredError / actual.length)
  };
}
