import fs from 'node:fs';
import csv from 'csv-parser';

export function toNumber(value) {
  if (value === undefined || value === null || value === '') return null;
  const parsed = Number(String(value).replace(/,/g, '').trim());
  return Number.isFinite(parsed) ? parsed : null;
}

export function normalizeText(value) {
  return String(value || '').trim();
}

export function median(values) {
  const nums = values.filter((value) => Number.isFinite(value)).sort((a, b) => a - b);
  if (!nums.length) return 0;
  const middle = Math.floor(nums.length / 2);
  return nums.length % 2 ? nums[middle] : (nums[middle - 1] + nums[middle]) / 2;
}

export function quantile(values, q) {
  const nums = values.filter((value) => Number.isFinite(value)).sort((a, b) => a - b);
  if (!nums.length) return 0;
  const position = (nums.length - 1) * q;
  const base = Math.floor(position);
  const rest = position - base;
  return nums[base + 1] === undefined ? nums[base] : nums[base] + rest * (nums[base + 1] - nums[base]);
}

export function mode(values, fallback = 'Unknown') {
  const counts = new Map();
  for (const value of values) {
    const key = normalizeText(value);
    if (!key) continue;
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || fallback;
}

export async function loadRows(filePath, limit = 45000) {
  if (!fs.existsSync(filePath)) {
    throw new Error(`Dataset not found at ${filePath}`);
  }

  return new Promise((resolve, reject) => {
    const rows = [];
    let seen = 0;
    fs.createReadStream(filePath)
      .pipe(csv())
      .on('data', (row) => {
        seen += 1;
        if (rows.length < limit) {
          rows.push(row);
          return;
        }
        const index = Math.floor(Math.random() * seen);
        if (index < limit) rows[index] = row;
      })
      .on('error', reject)
      .on('end', () => resolve(rows));
  });
}

export function preprocessRows(rawRows) {
  const initialCount = rawRows.length;
  const parsed = rawRows
    .map((row) => ({
      price: toNumber(row.price),
      bed: toNumber(row.bed),
      bath: toNumber(row.bath),
      acreLot: toNumber(row.acre_lot),
      houseSize: toNumber(row.house_size),
      status: normalizeText(row.status),
      city: normalizeText(row.city),
      state: normalizeText(row.state),
      zipCode: normalizeText(row.zip_code)
    }))
    .filter((row) => Number.isFinite(row.price) && row.price > 0);

  const missingBefore = {
    price: rawRows.filter((row) => !Number.isFinite(toNumber(row.price))).length,
    bed: rawRows.filter((row) => !Number.isFinite(toNumber(row.bed))).length,
    bath: rawRows.filter((row) => !Number.isFinite(toNumber(row.bath))).length,
    acre_lot: rawRows.filter((row) => !Number.isFinite(toNumber(row.acre_lot))).length,
    house_size: rawRows.filter((row) => !Number.isFinite(toNumber(row.house_size))).length,
    city: rawRows.filter((row) => !normalizeText(row.city)).length,
    state: rawRows.filter((row) => !normalizeText(row.state)).length
  };

  const medians = {
    bed: median(parsed.map((row) => row.bed)),
    bath: median(parsed.map((row) => row.bath)),
    acreLot: median(parsed.map((row) => row.acreLot)),
    houseSize: median(parsed.map((row) => row.houseSize))
  };
  const common = {
    status: mode(parsed.map((row) => row.status), 'for_sale'),
    city: mode(parsed.map((row) => row.city), 'Unknown'),
    state: mode(parsed.map((row) => row.state), 'Unknown')
  };

  const imputed = parsed.map((row) => ({
    ...row,
    bed: Number.isFinite(row.bed) ? row.bed : medians.bed,
    bath: Number.isFinite(row.bath) ? row.bath : medians.bath,
    acreLot: Number.isFinite(row.acreLot) ? row.acreLot : medians.acreLot,
    houseSize: Number.isFinite(row.houseSize) ? row.houseSize : medians.houseSize,
    status: row.status || common.status,
    city: row.city || common.city,
    state: row.state || common.state,
    zipCode: row.zipCode || 'Unknown'
  }));

  const priceLow = quantile(imputed.map((row) => row.price), 0.01);
  const priceHigh = quantile(imputed.map((row) => row.price), 0.99);
  const sizeLow = quantile(imputed.map((row) => row.houseSize), 0.01);
  const sizeHigh = quantile(imputed.map((row) => row.houseSize), 0.99);

  const cleaned = imputed.filter(
    (row) =>
      row.price >= priceLow &&
      row.price <= priceHigh &&
      row.houseSize >= sizeLow &&
      row.houseSize <= sizeHigh &&
      row.bed >= 0 &&
      row.bed <= 12 &&
      row.bath >= 0 &&
      row.bath <= 12
  );

  return {
    rows: cleaned,
    summary: {
      initialCount,
      afterMissingTargetDrop: parsed.length,
      finalCount: cleaned.length,
      outliersRemoved: imputed.length - cleaned.length,
      missingBefore,
      imputation: { medians, common },
      outlierBounds: { priceLow, priceHigh, sizeLow, sizeHigh }
    }
  };
}

export function topCategories(rows, key, count) {
  const frequency = new Map();
  for (const row of rows) {
    const value = normalizeText(row[key]);
    if (value) frequency.set(value, (frequency.get(value) || 0) + 1);
  }
  return [...frequency.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, count)
    .map(([value]) => value);
}
