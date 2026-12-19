import mongoose from 'mongoose';

// Fail fast when the database is unreachable: form submissions must return a
// real error immediately instead of hanging in Mongoose's command buffer
// (which previously made a paused cluster look like a slow success).
mongoose.set('bufferCommands', false);

export const connectDB = async () => {
  const uri = process.env.MONGO_URI || process.env.MONGODB_URI;
  if (!uri) {
    console.warn('⚠️ MONGO_URI or MONGODB_URI not found in environment variables. Set MONGO_URI in Render environment settings.');
    return;
  }

  try {
    const conn = await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
  } catch (err: any) {
    console.error('❌ MongoDB Connection Error:', err.message);
  }
};
