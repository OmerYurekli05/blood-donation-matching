/// <reference path="./node.d.ts" />

/**
 * M1 ve M2 Hızlı Doğrulama ve Raporlama Scripti (TypeScript)
 *
 * Doğrudan ts-node / tsx veya derlenmiş çıktı ile çalıştırılabilir:
 * npx tsx tests/verify-m1-m2.ts
 */

import * as assert from 'assert';
import {
  BLOOD_TYPES,
  COMPATIBILITY,
  getCompatibleDonorTypes,
  isBloodTypeCompatible,
  isValidBloodType,
  normalizeBloodType,
  type BloodType
} from '../src/services/matching/compatibility';
import {
  EARTH_RADIUS_KM,
  calculateDistance,
  haversineDistance
} from '../src/services/matching/haversine';
import type { CoordinatePoint } from '../src/services/matching/types';

let passedTests = 0;
let totalTests = 0;

function runTest(name: string, fn: () => void): void {
  totalTests++;
  try {
    fn();
    console.log(`  [OK] ${name}`);
    passedTests++;
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(`  [FAIL] ${name}`);
    console.error(`         Hata: ${message}`);
  }
}

console.log('='.repeat(65));
console.log('   M1: KAN GRUBU UYUMLULUK MATRİSİ DOĞRULAMA TESTLERİ (TS)');
console.log('='.repeat(65));

// Beklenen tam tablo
const EXPECTED_MATRIX: Record<BloodType, readonly BloodType[]> = {
  '0-': ['0-'],
  '0+': ['0-', '0+'],
  'A-': ['0-', 'A-'],
  'A+': ['0-', '0+', 'A-', 'A+'],
  'B-': ['0-', 'B-'],
  'B+': ['0-', '0+', 'B-', 'B+'],
  'AB-': ['0-', 'A-', 'B-', 'AB-'],
  'AB+': ['0-', '0+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+']
};

runTest('8 temel kan grubunun COMPATIBILITY içinde tanımlı olması', () => {
  assert.strictEqual(BLOOD_TYPES.length, 8);
  for (const type of BLOOD_TYPES) {
    assert.ok(COMPATIBILITY[type], `${type} COMPATIBILITY içinde bulunamadı.`);
  }
});

for (const [recipient, expectedDonors] of Object.entries(EXPECTED_MATRIX)) {
  runTest(`Alıcı "${recipient}" için uyumlu bağışçılar: [${expectedDonors.join(', ')}]`, () => {
    const actual = getCompatibleDonorTypes(recipient as BloodType);
    assert.deepStrictEqual([...actual].sort(), [...expectedDonors].sort());
  });
}

runTest('O harfi varyasyonu normalizasyonu (O+ -> 0+, O- -> 0-)', () => {
  assert.deepStrictEqual(getCompatibleDonorTypes('O+'), getCompatibleDonorTypes('0+'));
  assert.deepStrictEqual(getCompatibleDonorTypes('o-'), getCompatibleDonorTypes('0-'));
});

runTest('Prisma enum eşleştirmeleri (A_POS -> A+, ZERO_NEG -> 0-)', () => {
  assert.strictEqual(normalizeBloodType('A_POS'), 'A+');
  assert.strictEqual(normalizeBloodType('ZERO_NEG'), '0-');
});

runTest('Geçersiz kan grubu için hata fırlatılması', () => {
  assert.throws(() => getCompatibleDonorTypes('X+'), /Geçersiz kan grubu/);
});

runTest('isValidBloodType Type Guard doğrulaması', () => {
  assert.strictEqual(isValidBloodType('A+'), true);
  assert.strictEqual(isValidBloodType('INVALID'), false);
});

runTest('isBloodTypeCompatible yardımcı fonksiyonu', () => {
  assert.strictEqual(isBloodTypeCompatible('A+', '0-'), true);
  assert.strictEqual(isBloodTypeCompatible('0-', 'A+'), false);
  assert.strictEqual(isBloodTypeCompatible('AB+', 'B+'), true);
});

console.log('\n' + '='.repeat(65));
console.log('   M2: HAVERSINE MESAFE HESAPLAMA DOĞRULAMA TESTLERİ (TS)');
console.log('='.repeat(65));

runTest('Dünya yarıçapı R = 6371 km', () => {
  assert.strictEqual(EARTH_RADIUS_KM, 6371);
});

runTest('Adana (36.9914, 35.3308) - Mersin (36.8121, 34.6415) ~64.5 km doğrulaması', () => {
  const dist = calculateDistance(36.9914, 35.3308, 36.8121, 34.6415);
  console.log(`         Hesaplanan hassas mesafe: ${dist.toFixed(4)} km`);
  const rounded1 = calculateDistance(36.9914, 35.3308, 36.8121, 34.6415, { decimals: 1 });
  console.log(`         1 ondalıkla yuvarlanmış: ${rounded1} km (hedef: ~64.5 km)`);
  assert.strictEqual(rounded1, 64.5);
});

runTest('Aynı nokta arası mesafe 0 km olmalıdır', () => {
  const dist = calculateDistance(36.9914, 35.3308, 36.9914, 35.3308);
  assert.strictEqual(dist, 0);
});

runTest('Mesafe simetrisi (Adana -> Mersin == Mersin -> Adana)', () => {
  const d1 = calculateDistance(36.9914, 35.3308, 36.8121, 34.6415);
  const d2 = calculateDistance(36.8121, 34.6415, 36.9914, 35.3308);
  assert.strictEqual(Math.abs(d1 - d2) < 1e-9, true);
});

runTest('Nesne parametre desteği ({ latitude, longitude })', () => {
  const p1: CoordinatePoint = { latitude: 36.9914, longitude: 35.3308 };
  const p2: CoordinatePoint = { latitude: 36.8121, longitude: 34.6415 };
  const dist = calculateDistance(p1, p2, { decimals: 1 });
  assert.strictEqual(dist, 64.5);
});

runTest('Nesne parametre desteği ({ lat, lng })', () => {
  const p1: CoordinatePoint = { lat: 36.9914, lng: 35.3308 };
  const p2: CoordinatePoint = { lat: 36.8121, lng: 34.6415 };
  const dist = calculateDistance(p1, p2, { decimals: 1 });
  assert.strictEqual(dist, 64.5);
});

runTest('Sınır değer validasyonları (enlem > 90)', () => {
  assert.throws(() => calculateDistance(95, 35, 36, 35), RangeError);
});

console.log('\n' + '='.repeat(65));
console.log(`   SONUÇ: ${passedTests} / ${totalTests} TEST BAŞARIYLA GEÇTİ!`);
console.log('='.repeat(65));

if (passedTests !== totalTests) {
  process.exit(1);
}
