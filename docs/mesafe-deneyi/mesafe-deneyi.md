# M9 · Haversine ve OSRM mesafe deneyi

Ölçüm zamanı (UTC) 2026-11-30T10:13:57.216Z. OSRM sunucusu `router.project-osrm.org`.

8 Adana hastanesi ve 20 sentetik seed bağışçı konumu kullanıldı. Hastane noktaları OpenStreetMap alanları için Nominatim'in döndürdüğü temsil noktalarıdır. © OpenStreetMap katkıcıları. Her hastaneden bütün bağışçılara bir OSRM Table isteği gönderildi. İstekler arasında en az 1100 ms beklendi ve zaman aşımı 3000 ms olarak ayarlandı. Bağışçılara uygunluk veya kan grubu filtresi uygulanmadı.

| Ölçüt | Değer |
| --- | ---: |
| Planlanan / yol mesafesi eksik çift | 160 / 0 |
| Oranı hesaplanan çift | 160 |
| Yol / kuş uçuşu oranı, ortalama | 1,569 |
| Yol / kuş uçuşu oranı, medyan | 1,466 |
| Yol / kuş uçuşu oranı, min / maks | 1,023 / 4,483 |
| OSRM ortalama / p95 yanıt süresi (ms) | 140 / 460 |
| Zaman aşımı / diğer hata / kısmi yanıt | 0 / 0 / 0 |
| İlk beş sırası değişen hastane | 8 / 8 |
| İlk bağışçısı değişen hastane | 2 / 8 |

| Hastane ve OSM kaynağı | Enlem, boylam | Yol mesafesi bulunan çift | OSRM (ms) | İlk beş değişti | İlk kişi değişti |
| --- | --- | ---: | ---: | --- | --- |
| [Ç.Ü. Balcalı Hastanesi](https://www.openstreetmap.org/way/401149826) | 37.055789, 35.362802 | 20/20 | 460 | Evet | Hayır |
| [Adana Şehir Hastanesi](https://www.openstreetmap.org/way/330200468) | 37.027923, 35.349995 | 20/20 | 96 | Evet | Hayır |
| [Seyhan Devlet Hastanesi](https://www.openstreetmap.org/way/199748600) | 37.019875, 35.318700 | 20/20 | 89 | Evet | Evet |
| [Adana 5 Ocak Devlet Hastanesi](https://www.openstreetmap.org/way/1530534703) | 36.995942, 35.238321 | 20/20 | 90 | Evet | Hayır |
| [Yüreğir Devlet Hastanesi](https://www.openstreetmap.org/way/401152646) | 37.010696, 35.353850 | 20/20 | 105 | Evet | Hayır |
| [Özel Ortadoğu Hastanesi](https://www.openstreetmap.org/way/368930430) | 37.014033, 35.325559 | 20/20 | 90 | Evet | Evet |
| [Dr. Ekrem Tok Ruh Sağlığı ve Hastalıkları Hastanesi](https://www.openstreetmap.org/way/368894042) | 37.051992, 35.262276 | 20/20 | 99 | Evet | Hayır |
| [Başkent Hastanesi](https://www.openstreetmap.org/way/931548486) | 37.043680, 35.256245 | 20/20 | 93 | Evet | Hayır |

Ölçülebilen 160 çiftte ortalama yol/kuş uçuşu oranı 1,57 idi (kuş uçuşuna göre ortalama %56,9 daha uzun). Tam ölçülen 8 hastanenin 8 tanesinde ilk beşin sıralı listesi, 2 tanesinde ilk bağışçı değişti. Yanıt süreleri, en az bir yol mesafesi dönen istekler için ölçüldü ve p95 en yakın sıra yöntemiyle hesaplandı. Sonuçlar bu hastaneler, sentetik bağışçı konumları ve ölçüm anındaki OSRM sunucusuyla sınırlıdır.

İlk beş karşılaştırmasına 20 yol mesafesi de dönen hastaneler alındı. Her iki yöntem de 20 adayın tamamından kendi ilk beşini seçti. Eşit mesafelerde seed sırası korundu.

[CSV ham verisinden](mesafe-deneyi.csv) oluşturulabilecek saçılım grafiğinde `haversine_km` sütunu X ekseninde, `road_km` sütunu Y ekseninde yer alır. Yol mesafesi eksik olan çiftler grafiğe dahil edilmez. `y = x` referans çizgisi iki mesafenin eşit olduğu noktaları gösterir.
