import mongoose, { Schema } from 'mongoose';
import { Inquiry } from '../types.js';

const inquirySchema: Schema = new Schema({
  name: { type: String },
  email: { type: String, required: true },
  subject: { type: String },
  message: { type: String, required: true },
  // Optional RFQ drawing attachment (Base64, ≤ 5 MB — validated in the controller)
  drawingName: { type: String },
  drawingData: { type: String },
  drawingMimeType: { type: String },
  createdAt: { type: Date, default: Date.now },
});

export default mongoose.model<Inquiry>('Inquiry', inquirySchema);
