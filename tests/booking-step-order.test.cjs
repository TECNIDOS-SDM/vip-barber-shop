const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

const booking = fs.readFileSync('components/booking/booking-shell.tsx', 'utf8');

test('public booking sequence is day, hour, service, additions, and reservation summary', () => {
  assert.match(booking, /const dateStep = 2;\s*const hourStep = 3;\s*const serviceStep = 4;/);
  assert.match(booking, /const additionalSelectionStep = hasAdditionalServices \? 5 : null;/);
  assert.match(booking, /const detailsStep = hasAdditionalServices \? 6 : 5;/);
  assert.match(booking, /setCurrentStep\(hourStep\);/);
  assert.match(booking, /setCurrentStep\(serviceStep\);/);
  assert.match(booking, /setCurrentStep\(additionalSelectionStep \?\? detailsStep\);/);
  assert.match(booking, /onClick=\{\(\) => setCurrentStep\(detailsStep\)\}/);
});

test('date/hour selections and reservation submission retain existing validation and WhatsApp flow', () => {
  assert.match(booking, /if \(selectedDate !== day\.isoDate\) setSelectedHour\(""\)/);
  assert.match(booking, /isReservationSlotExpired\(selectedDate, selectedHour\)/);
  assert.match(booking, /fetch\("\/api\/reserve"/);
  assert.match(booking, /RESERVATION_WHATSAPP_NUMBER/);
  assert.match(booking, /openReservationWhatsApp/);
});
