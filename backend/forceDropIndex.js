const { MongoClient } = require('mongodb');
require('dotenv').config();

const uri = process.env.MONGODB_URI || process.env.MONGO_URI || process.env.MONGODB || 'mongodb://localhost:27017/smarttechinfo';

async function dropIndex() {
  const client = new MongoClient(uri);
  
  try {
    await client.connect();
    console.log('Connected to MongoDB');
    
    const db = client.db();
    const collection = db.collection('services');
    
    // List all indexes
    const indexes = await collection.indexes();
    console.log('Current indexes:', JSON.stringify(indexes, null, 2));
    
    // Drop name_1 index
    try {
      await collection.dropIndex('name_1');
      console.log('✅ Successfully dropped name_1 index');
    } catch (e) {
      console.log('❌ Could not drop name_1:', e.message);
    }
    
    // Verify
    const indexesAfter = await collection.indexes();
    console.log('Indexes after drop:', JSON.stringify(indexesAfter, null, 2));
    
  } finally {
    await client.close();
  }
}

dropIndex().catch(console.error);
