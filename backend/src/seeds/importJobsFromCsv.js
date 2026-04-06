require('dotenv').config();
const fs = require('fs');
const path = require('path');
const csv = require('csv-parser');

const connectDB = require('../config/db');
const User = require('../models/user.model');
const Job = require('../models/job.model');

const DEFAULT_IMPORT_USER = {
  name: 'CSV Importer',
  email: 'csv-importer@jobgenie.local',
  password: 'csv-importer-no-login',
  role: 'recruiter'
};

function parseExperience(experienceText) {
  if (!experienceText) {
    return { min: 0, max: 0 };
  }

  const match = String(experienceText).match(/(\d+)(?:\s*-\s*(\d+))?\s*Yrs?/i);
  if (!match) {
    return { min: 0, max: 0 };
  }

  const min = Number.parseInt(match[1], 10) || 0;
  const max = Number.parseInt(match[2], 10) || min;

  return { min, max };
}

function parseSalary(salaryText) {
  if (!salaryText || /not disclosed/i.test(salaryText)) {
    return { min: 400000, max: 2000000, currency: 'INR' };
  }

  const lacMatch = String(salaryText).match(/(\d+)(?:\s*-\s*(\d+))?\s*Lacs?/i);
  if (!lacMatch) {
    return { min: 400000, max: 2000000, currency: 'INR' };
  }

  const minLac = Number.parseInt(lacMatch[1], 10) || 4;
  const maxLac = Number.parseInt(lacMatch[2], 10) || minLac;

  return {
    min: minLac * 100000,
    max: maxLac * 100000,
    currency: 'INR'
  };
}

function normalizeJobType(jobType) {
  const value = String(jobType || '').trim().toLowerCase();
  if (value === 'part time') return 'Part Time';
  if (value === 'contract') return 'Contract';
  if (value === 'internship') return 'Internship';
  return 'Full Time';
}

async function getOrCreateImportUser() {
  const existing = await User.findOne({ email: DEFAULT_IMPORT_USER.email });
  if (existing) {
    return existing;
  }

  return User.create(DEFAULT_IMPORT_USER);
}

async function readCsvRows(csvPath) {
  const rows = [];

  await new Promise((resolve, reject) => {
    fs.createReadStream(csvPath)
      .pipe(csv())
      .on('data', (row) => rows.push(row))
      .on('end', resolve)
      .on('error', reject);
  });

  return rows;
}

function toBulkOperation(row, postedBy) {
  const experience = parseExperience(row.experience);
  const salary = parseSalary(row.salary);

  const doc = {
    title: row.title,
    company: row.company,
    location: row.location,
    description: row.description || `Position for ${row.title} at ${row.company}`,
    requirements: [],
    type: normalizeJobType(row.job_type),
    experience,
    salary,
    skills: [],
    status: 'active',
    source: row.source || 'Naukri',
    sourceUrl: row.url || '',
    postedBy
  };

  const hasSourceUrl = Boolean(doc.sourceUrl && doc.sourceUrl.trim());
  const filter = hasSourceUrl
    ? { sourceUrl: doc.sourceUrl }
    : {
        title: doc.title,
        company: doc.company,
        location: doc.location,
        source: doc.source
      };

  return {
    updateOne: {
      filter,
      update: { $set: doc },
      upsert: true
    }
  };
}

async function importJobsFromCsv() {
  try {
    await connectDB();

    const csvPath = path.join(__dirname, '../jobsData/jobs_scraped.csv');
    const rows = await readCsvRows(csvPath);

    if (!rows.length) {
      console.log('No rows found in CSV. Nothing to import.');
      process.exit(0);
    }

    const importUser = await getOrCreateImportUser();
    const operations = rows.map((row) => toBulkOperation(row, importUser._id));

    const result = await Job.bulkWrite(operations, { ordered: false });

    console.log('CSV import completed.');
    console.log(`Rows read: ${rows.length}`);
    console.log(`Inserted: ${result.upsertedCount || 0}`);
    console.log(`Updated: ${result.modifiedCount || 0}`);
    console.log(`Matched existing: ${result.matchedCount || 0}`);

    process.exit(0);
  } catch (error) {
    console.error('CSV import failed:', error.message);
    process.exit(1);
  }
}

importJobsFromCsv();
