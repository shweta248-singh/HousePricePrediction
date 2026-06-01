import mongoose from 'mongoose';
import { config } from './config.js';

export async function connectDb() {
  if (!config.mongoUri) return false;
  await mongoose.connect(config.mongoUri);
  return true;
}
