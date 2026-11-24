import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    testTimeout: 30000,
    hookTimeout: 30000,
    // Backend testleri aynı yerel veritabanını kullanır. Dosyalar paralel çalışınca biri ötekinin
    // kayıtlarını görür (örn. closeExpiredRequests başka dosyanın süresi geçmiş talebini kapatır,
    // bloodRequest.count() karşılaştırmaları kayar). CI'da rastgele kırmızıyı önlemek için sırayla.
    fileParallelism: false,
  },
});
