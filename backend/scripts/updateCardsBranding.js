import 'dotenv/config';
import mongoose from 'mongoose';
import InstituteCard from '../models/InstituteCard.js';
import Settings from '../models/Settings.js';

async function run() {
  await mongoose.connect(process.env.MONGO_URI);
  const settings = await Settings.findOne().sort({ createdAt: -1 });
  const instName = settings?.instituteName || 'Educo';
  console.log('Target Institute Name:', instName);

  const cards = await InstituteCard.find();
  for (const card of cards) {
    let changed = false;
    if (card.cardHolder && /wisdom/i.test(card.cardHolder)) {
      card.cardHolder = card.cardHolder.replace(/WISDOM/gi, instName.toUpperCase());
      changed = true;
    }
    if (card.cardLabel && /wisdom/i.test(card.cardLabel)) {
      card.cardLabel = card.cardLabel.replace(/Wisdom/gi, instName);
      changed = true;
    }
    if (changed) {
      await card.save();
      console.log('Updated card:', card._id, card.cardLabel, card.cardHolder);
    }
  }

  const finalCards = await InstituteCard.find();
  console.log('Final Cards in DB:');
  finalCards.forEach(c => console.log('-', c.cardLabel, '|', c.cardHolder));
  await mongoose.disconnect();
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
