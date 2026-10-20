/**
 * Jest ve Test Çalıştırıcı Tip Tanımları (jest.d.ts)
 *
 * compatibility.test.ts ve haversine.test.ts dosyalarında
 * describe, test, it, expect ve Jest eşleştiricileri (matchers) için
 * tam tip desteği sağlar.
 *
 * @types/jest yüklü olmadığında bile editörde kırmızı çizgi / tip hatası
 * oluşmasını engeller ve @types/jest yüklendiğinde sorunsuz birleşir.
 */

declare namespace jest {
  interface Matchers<R, T = any> {
    toBe(expected: any): R;
    toEqual(expected: any): R;
    toStrictEqual(expected: any): R;
    toBeCloseTo(expected: number, numDigits?: number): R;
    toBeGreaterThan(expected: number): R;
    toBeGreaterThanOrEqual(expected: number): R;
    toBeLessThan(expected: number): R;
    toBeLessThanOrEqual(expected: number): R;
    toHaveLength(expected: number): R;
    toHaveProperty(keyPath: string | readonly string[], value?: any): R;
    toContain(expected: any): R;
    toContainEqual(expected: any): R;
    toBeTruthy(): R;
    toBeFalsy(): R;
    toBeNull(): R;
    toBeUndefined(): R;
    toBeDefined(): R;
    toBeNaN(): R;
    toMatch(expected: string | RegExp): R;
    toThrow(expected?: string | RegExp | Error | (new (...args: any[]) => Error)): R;
    not: Matchers<R, T>;
  }

  interface Expect {
    <T = any>(actual: T): Matchers<void, T>;
    arrayContaining<E = any>(arr: readonly E[]): any;
    objectContaining<O = any>(obj: O): any;
    stringContaining(str: string): any;
    stringMatching(str: string | RegExp): any;
  }

  interface Describe {
    (name: string, fn: () => void): void;
    only(name: string, fn: () => void): void;
    skip(name: string, fn: () => void): void;
  }

  interface It {
    (name: string, fn: () => void | Promise<void>): void;
    only(name: string, fn: () => void | Promise<void>): void;
    skip(name: string, fn: () => void | Promise<void>): void;
    todo(name: string): void;
  }
}

declare var describe: jest.Describe;
declare var test: jest.It;
declare var it: jest.It;
declare var expect: jest.Expect;
declare var beforeEach: (fn: () => void | Promise<void>) => void;
declare var afterEach: (fn: () => void | Promise<void>) => void;
declare var beforeAll: (fn: () => void | Promise<void>) => void;
declare var afterAll: (fn: () => void | Promise<void>) => void;
