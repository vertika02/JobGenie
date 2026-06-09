const puppeteer = require('puppeteer');

async function run() {
  try {
    const browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage']
    });
    console.log("Puppeteer launched successfully!");
    await browser.close();
  } catch (e) {
    console.error("Error launching puppeteer:", e);
  }
}

run();
