# Final sunumu üreticisi

- `icerik.cjs`: slayt sırası, konuşmacılar, süreler, İngilizce metin + Türkçe karşılığı, soru–cevap. **Metin değişiklikleri burada yapılır.** Yayın adresi hazır olunca `DEPLOY_URL` doldurulur.
- `deck.cjs` → `../CEN317_Final_Sunum_49.pptx`, `plan.cjs` → `../CEN317_Final_Sunum_Konusma_Plani_49.docx`.
- `img/`: rapordaki ekran görüntülerinin slayta göre kırpılmış halleri.

Bu klasörde bir kez `npm i --no-save docx pptxgenjs`, sonra:

```
node deck.cjs ../CEN317_Final_Sunum_49.pptx
node plan.cjs ../CEN317_Final_Sunum_Konusma_Plani_49.docx
```

Word ya da PowerPoint'te elle düzeltme yapıldıysa yeniden üretmek o düzeltmeleri siler.
