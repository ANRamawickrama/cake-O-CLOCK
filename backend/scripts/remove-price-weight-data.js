const mongoose = require('mongoose');
require('dotenv').config();

const uri = process.env.MONGO_URI || process.env.mongo;

if (!uri) {
  console.error('MongoDB connection string missing. Set MONGO_URI before running this migration.');
  process.exit(1);
}

if (process.env.CONFIRM_REMOVE_PRICE_WEIGHT_DATA !== 'YES') {
  console.error(
    'This permanently removes cake prices/weights and order price/weight totals. ' +
      'Set CONFIRM_REMOVE_PRICE_WEIGHT_DATA=YES to continue.'
  );
  process.exit(1);
}

(async () => {
  await mongoose.connect(uri);

  const database = mongoose.connection.db;
  const [cakes, orders] = await Promise.all([
    database.collection('cakes').updateMany(
      { $or: [{ price: { $exists: true } }, { weightKg: { $exists: true } }] },
      { $unset: { price: '', weightKg: '' } }
    ),
    database.collection('orders').updateMany(
      {
        $or: [
          { cakePrice: { $exists: true } },
          { totalPrice: { $exists: true } },
          { weight: { $exists: true } },
          { weightKg: { $exists: true } },
        ],
      },
      {
        $unset: {
          cakePrice: '',
          totalPrice: '',
          weight: '',
          weightKg: '',
        },
      }
    ),
  ]);

  console.log(
    `Removed pricing/weight fields from ${cakes.modifiedCount} cake(s) and ` +
      `${orders.modifiedCount} order(s).`
  );

  await mongoose.disconnect();
})().catch(async (error) => {
  console.error('Price/weight removal failed:', error);
  await mongoose.disconnect();
  process.exit(1);
});
