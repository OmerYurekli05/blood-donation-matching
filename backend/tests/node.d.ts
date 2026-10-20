/**
 * Node.js Tip Tanımları (node.d.ts)
 *
 * verify-m1-m2.ts ve diğer script dosyalarında assert, process ve console
 * için tam tip desteği sağlar.
 *
 * @types/node yüklü olmadığında dahi editörde kırmızı çizgi / tip hatası
 * oluşmasını engeller ve @types/node yüklendiğinde sorunsuz birleşir.
 */

declare module 'assert' {
  export function strictEqual(actual: unknown, expected: unknown, message?: string | Error): void;
  export function deepStrictEqual(actual: unknown, expected: unknown, message?: string | Error): void;
  export function notStrictEqual(actual: unknown, expected: unknown, message?: string | Error): void;
  export function ok(value: unknown, message?: string | Error): asserts value;
  export function throws(block: () => unknown, error?: RegExp | Function | object | Error, message?: string): void;
  export function doesNotThrow(block: () => unknown, message?: string): void;

  const assert: {
    strictEqual: typeof strictEqual;
    deepStrictEqual: typeof deepStrictEqual;
    notStrictEqual: typeof notStrictEqual;
    ok: typeof ok;
    throws: typeof throws;
    doesNotThrow: typeof doesNotThrow;
    (value: unknown, message?: string | Error): asserts value;
  };

  export default assert;
}

declare var process: {
  exit(code?: number): never;
  env: Record<string, string | undefined>;
  cwd(): string;
  [key: string]: any;
};

declare var console: {
  log(...args: any[]): void;
  error(...args: any[]): void;
  warn(...args: any[]): void;
  info(...args: any[]): void;
  [key: string]: any;
};
