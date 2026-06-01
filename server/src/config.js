import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const rootDir = path.resolve(__dirname, '..');
export const modelPath = path.join(rootDir, 'models', 'model.json');

export const config = {
  port: Number(process.env.PORT || 5000),
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  datasetPath:
    process.env.DATASET_PATH ||
    'C:\\Users\\hp\\Downloads\\archive\\realtor-data.zip.csv',
  mongoUri: process.env.MONGODB_URI || ''
};
