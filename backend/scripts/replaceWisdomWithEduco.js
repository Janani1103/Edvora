import 'dotenv/config';
import mongoose from 'mongoose';

async function replaceWisdom() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected to MongoDB');

  const collections = await mongoose.connection.db.listCollections().toArray();
  for (const col of collections) {
    const colName = col.name;
    const allDocs = await mongoose.connection.db.collection(colName).find({}).toArray();
    let updatedCount = 0;
    for (const doc of allDocs) {
      const docStr = JSON.stringify(doc);
      if (/wisdom/i.test(docStr)) {
        const newStr = docStr.replace(/wisdom/gi, (match) => {
          if (match === 'WISDOM') return 'EDUCO';
          if (match === 'Wisdom') return 'Educo';
          return 'educo';
        });
        const newDoc = JSON.parse(newStr);
        const docId = doc._id;
        delete newDoc._id;
        await mongoose.connection.db.collection(colName).updateOne({ _id: docId }, { $set: newDoc });
        updatedCount++;
      }
    }
    if (updatedCount > 0) {
      console.log(`Collection "${colName}": updated ${updatedCount} document(s)`);
    }
  }

  await mongoose.disconnect();
  console.log('Finished updating MongoDB documents successfully!');
}

replaceWisdom().catch((err) => {
  console.error('Error during replacement:', err);
  process.exit(1);
});
