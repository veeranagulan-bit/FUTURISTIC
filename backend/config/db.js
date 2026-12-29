import mongoose from 'mongoose';

let memoryServer = null;

export async function connectDB() {
  let uri = process.env.MONGODB_URI;

  if (!uri) {
    // Development fallback using real in-process MongoDB (supports 2dsphere, aggregations, transactions)
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    uri = memoryServer.getUri();
    console.log('⚡ Using in-memory MongoDB instance for development (set MONGODB_URI for MongoDB Atlas)');
  }

  mongoose.set('strictQuery', true);
  await mongoose.connect(uri);
  console.log(`✅ MongoDB connected: ${mongoose.connection.host}`);
  return { isMemory: Boolean(memoryServer) };
}

export async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
  }
}
