import mongoose from 'mongoose';

const connectDB = async () => {
  try {
    // Allow skipping DB connection in development for faster startup
    if (process.env.SKIP_DB === 'true') {
      console.warn('SKIP_DB is set to true — skipping database connection.');
      return;
    }
    const mongoURI = process.env.MONGO_URI;
    
    if (!mongoURI) {
      throw new Error('MONGO_URI is not defined in environment variables');
    }

    const conn = await mongoose.connect(mongoURI);
    
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`Error: ${error.message}`);
    // Do not exit the process here so development server (nodemon) doesn't stop.
    // Allow the server to start so you can fix env/DB issues without nodemon crashing.
    return;
  }
};

export default connectDB;
