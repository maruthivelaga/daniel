/**
 * Drop database script
 */
require('dotenv').config();
const mongoose = require('mongoose');

async function dropDatabase() {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/coding-platform');
    console.log('Connected to MongoDB');
    
    await mongoose.connection.dropDatabase();
    console.log('✓ Database dropped successfully');
    
    await mongoose.connection.close();
    console.log('Connection closed');
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

dropDatabase();
