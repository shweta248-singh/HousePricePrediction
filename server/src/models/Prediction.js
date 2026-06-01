import mongoose from 'mongoose';

const predictionSchema = new mongoose.Schema(
  {
    input: {
      houseSize: Number,
      bed: Number,
      bath: Number,
      acreLot: Number,
      status: String,
      city: String,
      state: String
    },
    price: Number
  },
  { timestamps: true }
);

export const Prediction = mongoose.model('Prediction', predictionSchema);
