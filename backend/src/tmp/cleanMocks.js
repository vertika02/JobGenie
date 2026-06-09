require('dotenv').config();
const mongoose = require('mongoose');
const path = require('path');

mongoose.connect(process.env.MONGODB_URI).then(async () => {
  const Job = require(path.join(__dirname, '../models/job.model'));
  // Delete mock jobs by source name containing "Mock"
  const result = await Job.deleteMany({ isAggregated: true, source: { $regex: 'Mock', $options: 'i' } });
  console.log('Deleted mock jobs:', result.deletedCount);

  // Show what remains
  const remaining = await Job.find({ isAggregated: true }).select('title company source').lean();
  console.log('Remaining aggregated jobs:', remaining.length);
  remaining.forEach(j => console.log(' -', j.title, '@', j.company, '|', j.source));

  await mongoose.disconnect();
}).catch(e => console.error(e.message));
