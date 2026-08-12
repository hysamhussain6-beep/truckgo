const { chromium } = require('playwright');

const BASE = 'http://localhost:5173';
const SHOTS = '/home/claude/truckgo/screenshots';

(async () => {
  const fs = require('fs');
  fs.mkdirSync(SHOTS, { recursive: true });
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome' });

  // ---- Customer context ----
  const custCtx = await browser.newContext();
  const cust = await custCtx.newPage();
  cust.on('console', (msg) => {
    if (msg.type() === 'error') console.log('CUSTOMER CONSOLE ERROR:', msg.text());
  });

  await cust.goto(BASE + '/');
  await cust.screenshot({ path: `${SHOTS}/01-landing.png`, fullPage: true });

  await cust.goto(BASE + '/login');
  await cust.getByPlaceholder('').first(); // noop
  await cust.locator('input[type=email]').fill('chris@truckgo.demo');
  await cust.locator('input[type=password]').fill('customer123');
  await cust.getByRole('button', { name: 'Log in' }).click();
  await cust.waitForURL('**/app');
  await cust.screenshot({ path: `${SHOTS}/02-customer-dashboard.png`, fullPage: true });

  await cust.getByRole('link', { name: /Book a move/i }).click();
  await cust.waitForURL('**/app/new');
  await cust.waitForTimeout(800);

  // click on pickup map to drop a pin, then dropoff map
  const maps = cust.locator('.leaflet-container');
  const pickupMap = maps.nth(0);
  const dropoffMap = maps.nth(1);
  const pBox = await pickupMap.boundingBox();
  await cust.mouse.click(pBox.x + pBox.width * 0.4, pBox.y + pBox.height * 0.5);
  await cust.waitForTimeout(300);
  const dBox = await dropoffMap.boundingBox();
  await cust.mouse.click(dBox.x + dBox.width * 0.65, dBox.y + dBox.height * 0.35);
  await cust.waitForTimeout(300);

  // pick box truck
  await cust.getByText('Box Truck').click();
  await cust.locator('textarea').fill('2 sofas and 10 boxes, please be careful with the piano.');
  await cust.screenshot({ path: `${SHOTS}/03-new-booking-form.png`, fullPage: true });

  await cust.getByRole('button', { name: /Request this move/i }).click();
  await cust.waitForURL(/\/bookings\/\d+/);
  await cust.waitForTimeout(500);
  const bookingUrl = cust.url();
  const bookingId = bookingUrl.match(/bookings\/(\d+)/)[1];
  console.log('Created booking id:', bookingId);
  await cust.screenshot({ path: `${SHOTS}/04-booking-detail-requested.png`, fullPage: true });

  // ---- Driver context ----
  const drvCtx = await browser.newContext();
  const drv = await drvCtx.newPage();
  drv.on('console', (msg) => {
    if (msg.type() === 'error') console.log('DRIVER CONSOLE ERROR:', msg.text());
  });
  await drv.goto(BASE + '/login');
  await drv.locator('input[type=email]').fill('dave@truckgo.demo');
  await drv.locator('input[type=password]').fill('driver123');
  await drv.getByRole('button', { name: 'Log in' }).click();
  await drv.waitForURL('**/driver');
  await drv.waitForTimeout(500);
  await drv.screenshot({ path: `${SHOTS}/05-driver-dashboard-available.png`, fullPage: true });

  await drv.getByRole('button', { name: /Accept/i }).first().click();
  await drv.waitForURL(/\/bookings\/\d+/);
  await drv.waitForTimeout(500);
  await drv.screenshot({ path: `${SHOTS}/06-driver-accepted-booking.png`, fullPage: true });

  // Driver sends a chat message
  await drv.locator('input[placeholder="Type a message…"]').fill('On my way to pick up your items!');
  await drv.locator('input[placeholder="Type a message…"]').press('Enter');
  await drv.waitForTimeout(500);

  // Advance status: accepted -> en_route_pickup (starts simulation)
  await drv.getByRole('button', { name: /Start driving to pickup/i }).click();
  await drv.waitForTimeout(1200);
  await drv.screenshot({ path: `${SHOTS}/07-driver-en-route-pickup.png`, fullPage: true });

  // Check customer side sees live tracking + chat message
  await cust.reload();
  await cust.waitForTimeout(1500);
  await cust.screenshot({ path: `${SHOTS}/08-customer-live-tracking.png`, fullPage: true });

  // Customer replies in chat
  await cust.locator('input[placeholder="Type a message…"]').fill('Great, thank you! I will be at the door.');
  await cust.locator('input[placeholder="Type a message…"]').press('Enter');
  await cust.waitForTimeout(500);

  // Advance through remaining statuses
  await drv.getByRole('button', { name: /Mark items picked up/i }).click();
  await drv.waitForTimeout(500);
  await drv.getByRole('button', { name: /Start driving to drop-off/i }).click();
  await drv.waitForTimeout(1500);
  await drv.screenshot({ path: `${SHOTS}/09-driver-en-route-dropoff.png`, fullPage: true });
  await drv.getByRole('button', { name: /Mark delivered/i }).click();
  await drv.waitForTimeout(500);
  await drv.screenshot({ path: `${SHOTS}/10-driver-delivered.png`, fullPage: true });

  // Customer rates driver
  await cust.reload();
  await cust.waitForTimeout(1000);
  await cust.screenshot({ path: `${SHOTS}/11-customer-delivered-rate.png`, fullPage: true });
  const rateBtn = cust.getByRole('button', { name: /Submit rating/i });
  if (await rateBtn.count()) {
    await rateBtn.click();
    await cust.waitForTimeout(500);
  }
  await cust.screenshot({ path: `${SHOTS}/12-customer-rated.png`, fullPage: true });

  // Check chat history rendered for both
  await drv.reload();
  await drv.waitForTimeout(800);
  await drv.screenshot({ path: `${SHOTS}/13-driver-chat-history.png`, fullPage: true });

  // ---- Admin context ----
  const adminCtx = await browser.newContext();
  const admin = await adminCtx.newPage();
  await admin.goto(BASE + '/login');
  await admin.locator('input[type=email]').fill('admin@truckgo.demo');
  await admin.locator('input[type=password]').fill('admin123');
  await admin.getByRole('button', { name: 'Log in' }).click();
  await admin.waitForURL('**/admin');
  await admin.waitForTimeout(500);
  await admin.screenshot({ path: `${SHOTS}/14-admin-pending-drivers.png`, fullPage: true });

  await admin.getByRole('button', { name: /Approve/i }).first().click();
  await admin.waitForTimeout(500);
  await admin.getByRole('button', { name: /All drivers/i }).click();
  await admin.waitForTimeout(300);
  await admin.screenshot({ path: `${SHOTS}/15-admin-all-drivers.png`, fullPage: true });

  await admin.getByRole('button', { name: /^Bookings/ }).click();
  await admin.waitForTimeout(300);
  await admin.screenshot({ path: `${SHOTS}/16-admin-bookings.png`, fullPage: true });

  // ---- New driver self-registration flow ----
  const newDrvCtx = await browser.newContext();
  const newDrv = await newDrvCtx.newPage();
  await newDrv.goto(BASE + '/drive');
  await newDrv.waitForTimeout(500);
  await newDrv.locator('input[type=text]').first().fill('Jamie Newtrucker');
  await newDrv.locator('input[type=email]').fill('jamie.newtrucker@truckgo.demo');
  await newDrv.locator('input[type=password]').fill('newdriver123');
  await newDrv.locator('input[placeholder="Ford Transit"]').fill('Isuzu NPR');
  const plateInput = newDrv.locator('label:has-text("Plate number") + input');
  await plateInput.fill('NT24 ABC');
  await newDrv.locator('input[placeholder="1000"]').fill('2000');
  await newDrv.screenshot({ path: `${SHOTS}/17-driver-signup-form.png`, fullPage: true });
  await newDrv.getByRole('button', { name: /Register as a driver/i }).click();
  await newDrv.waitForURL('**/driver');
  await newDrv.waitForTimeout(500);
  await newDrv.screenshot({ path: `${SHOTS}/18-driver-pending-screen.png`, fullPage: true });

  await browser.close();
  console.log('E2E test completed successfully.');
})().catch((e) => {
  console.error('E2E TEST FAILED:', e);
  process.exit(1);
});
