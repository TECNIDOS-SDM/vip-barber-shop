const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

const read = path => fs.readFileSync(path, 'utf8');
const migration = read('supabase/migrations/20261203120000_add_admin_managed_wednesday_promotion.sql');
const adminRoute = read('app/api/admin/promotion/route.ts');
const publicRoute = read('app/api/public-promotion/route.ts');
const settings = read('lib/promotion-settings.ts');
const toggle = read('components/admin/promotion-toggle.tsx');
const dashboard = read('components/admin/admin-dashboard.tsx');
const modal = read('components/booking/promotion-modal.tsx');

test('promotion flag is a single persistent row, disabled initially and private to service_role', () => {
  assert.match(migration, /create table public\.configuracion_promocion_publica/);
  assert.match(migration, /id = 1/);
  assert.match(migration, /miercoles_2x1_activa boolean not null default true/);
  assert.match(migration, /enable row level security/i);
  assert.match(migration, /revoke all[\s\S]*from public, anon, authenticated, service_role/i);
  assert.match(migration, /grant select, update[\s\S]*to service_role/i);
  assert.match(migration, /values \(1, false\)/i);
  assert.doesNotMatch(migration, /grant[^;]*(anon|authenticated)/i);
});

test('admin reads and changes the flag only through the existing administrator guard', () => {
  assert.equal((adminRoute.match(/requireAdministrator\(request\)/g) ?? []).length, 2);
  assert.match(adminRoute, /export async function PATCH/);
  assert.match(adminRoute, /typeof payload\.enabled !== "boolean"/);
  assert.match(adminRoute, /\.update\(\{ miercoles_2x1_activa: payload\.enabled \}\)/);
  assert.match(toggle, /Promoción miércoles 2x1/);
  assert.match(toggle, /role="switch"/);
  assert.match(toggle, /fetch\("\/api\/admin\/promotion"/);
  assert.match(dashboard, /<PromotionToggle \/>/);
});

test('admin toggle distinguishes initial loading from real read errors and retries safely', () => {
  assert.match(toggle, /type PromotionLoadState = "loading" \| "unavailable" \| "ready"/);
  assert.match(toggle, /setLoadState\("loading"\)/);
  assert.match(toggle, /loadState === "unavailable" \? "No disponible"/);
  assert.match(toggle, /Cargando promoción/);
  assert.match(toggle, /disabled=\{saving \|\| loadState !== "ready"\}/);
  assert.match(toggle, /window\.addEventListener\("online"/);
  assert.match(toggle, /document\.addEventListener\("visibilitychange"/);
  assert.match(toggle, /requestInFlight\.current/);
  assert.match(toggle, /removeEventListener\("online"/);
  assert.match(toggle, /removeEventListener\("visibilitychange"/);
  assert.match(toggle, /invisible col-start-1 row-start-1/);
});

test('admin toggle changes the displayed flag only after a successful boolean response', () => {
  assert.match(toggle, /if \(!response\.ok\) throw new Error\(payload\.error \?\? "No fue posible guardar la promoción\."\)/);
  assert.match(toggle, /if \(typeof payload\.enabled !== "boolean"\)/);
  assert.match(toggle, /setEnabled\(payload\.enabled\)/);
  assert.match(toggle, /catch \(error\) \{\s*toast\.error/);
});

test('public surface returns only the enabled boolean and modal preserves Wednesday-only content', () => {
  assert.match(settings, /select\("miercoles_2x1_activa"\)/);
  assert.match(settings, /return !error && data\?\.miercoles_2x1_activa === true/);
  assert.match(publicRoute, /\{ enabled \}/);
  assert.doesNotMatch(publicRoute, /reservas|cliente|whatsapp/i);
  assert.match(modal, /shouldShowWednesdayPromotion\(\)/);
  assert.match(modal, /promocion-miercoles-2x1\.png/);
});
