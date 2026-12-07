# MOPC — product quality remediation queue (repository snapshot)

> Generated 2026-12-07 from `docs/seo/product-audit.csv`. **This is an older repository snapshot, NOT a live production catalog or Search Console measurement.** Recheck each SKU in admin before editing, because product images, descriptions, availability and fitment may have changed since export.

## Snapshot checks

- Non-demo published products: **424**
- Products with **no image URL recorded in this export**: **74**
- Products whose English title is Arabic or does not contain an English word: **190** (heuristic; inspect manually before rewriting)
- Products without any model application or configuration fitment recorded: **0**. Model-only application is not proof of exact engine-level compatibility.
- Only Chevrolet, Opel, Peugeot and MG are in the current marketing scope. Do not change or delete other catalog records merely because they appear in an older audit.

## P1 — Published products with no recorded photo

Upload an image of the actual SKU/package or keep an honest placeholder. Do not use a photo from a different part as proof of an item.

| # | SKU | Arabic product | Part reference |
|---:|---|---|---|
| 1 | MS-53561FB0BC774E1F | شدادة سير دينامو | OP-1698284480 |
| 2 | MS-0C93D70F01644C4B | لاكور ماسورة تربو | OP-25199813 |
| 3 | MS-42393AC7F1624A1C | جوان | OP-55566665 |
| 4 | MS-A95D3F04EAC64AFC | عوامة بنزين | OP-13594914 |
| 5 | MS-DB6C627B154043EE | سويتش Parking نيكل | OP-20843230 |
| 6 | MS-1CC41709B7EA40C5 | خرطوم سخن خروج | OP-9678822580 |
| 7 | MS-FB475A1E801A44AC | خرطوم سخن دخول | OP-9678822280 |
| 8 | MS-C21B65D806E14284 | افيز ميزان | OP-9819962380 |
| 9 | MS-5315582477694827 | خرطوم سخن خروج | OP-9803389580 |
| 10 | MS-288F251217724471 | خرطوم سخن دخول | OP-9803391880 |
| 11 | MS-229140B21BDE46CD | خرطوم كمبرسور دخول | OP-9806874880 |
| 12 | MS-A5ACF449B5B6413C | وحدة تحكم فانوس | OP-YP00106580 |
| 13 | MS-82AAAF93A25F4AAB | سبيكة بيل | OP-0606AF |
| 14 | MS-F59C7FFAE620431A | خرطوم سخن دخول | OP-22794870 |
| 15 | MS-824D62B45E7C4C7C | خرطوم رادياتير سفلي | OP-22986928 |
| 16 | MS-3FFFDD5AFA1E4CE3 | خرطوم طلمبة مياه اضافية | OP-55509122 |
| 17 | MS-729D5ADB64B44E26 | كابل نقلات فتيس 2016 | OP-23270840 |
| 18 | MS-C4F0EC72688B40B3 | اورينج طلمبة زيت | OP-55575673 |
| 19 | MS-EB7721389679462D | اويل سيل | OP-55575505 |
| 20 | MS-741A0C3349D942B0 | اويل سيل ترموستات | OP-55570690 |

## P2 — English titles to verify/translate

Translate only after verifying the actual part meaning, maker and any abbreviation; do not manufacture compatibility or technical claims. A valid English title should be readable English rather than transliterated or copied Arabic.

| # | SKU | Arabic product | Part reference |
|---:|---|---|---|
| 1 | MS-53561FB0BC774E1F | شدادة سير دينامو | OP-1698284480 |
| 2 | MS-7098A2AF2CFA4A05 | حساس حرارة مياه ترموستات | OP-55591401 |
| 3 | MS-9EBEF2B95D684C2F | طقم بلف مانيفولد | OP-93191224 |
| 4 | MS-3EB9DB7094AA46A7 | خرطوم سخن خروج-GTC | OP-13251465 |
| 5 | MS-8F2ADCDC9C324CF0 | طقم ديسك | OP-95527030 |
| 6 | MS-AFF2B0B87E5A470E | جوان ترموستات-GTC | OP-55565619 |
| 7 | MS-E29A7D51823A4590 | خرطوم رادياتير دخول-GTC | OP-13291779 |
| 8 | MS-A1914A3378B74A50 | كوعة ترموستات علوية | OP-25193922 |
| 9 | MS-0C93D70F01644C4B | لاكور ماسورة تربو | OP-25199813 |
| 10 | MS-86226180F1F74006 | ماسورة تربو | OP-55568031 |
| 11 | MS-69332F203B004C9B | ماسورة راجع  تربو | OP-55567067 |
| 12 | MS-018B54AF79734CD6 | حساس كرنك | OP-55571977 |
| 13 | MS-333E283AA1E548AF | سير دينامو | OP-55583125 |
| 14 | MS-417CA049C408492E | كرتيرة زيت موتورA14XER | OP-25200827 |
| 15 | MS-ACA3257377BC483A | شداد كاتينة | OP-55562235 |
| 16 | MS-42393AC7F1624A1C | جوان | OP-55566665 |
| 17 | MS-FC77EA931DC849CE | جوان فرن شكمان | OP-55565348 |
| 18 | MS-BE9EB8258BE04ED8 | طلمبة بنزين A16LET | OP-13586321 |
| 19 | MS-9C35DCDE1E6440B1 | دينامو - GTC | OP-13597227 |
| 20 | MS-5954CD98935749F9 | اويل سيل علبة بيئة | OP-55570704 |

## Inventory-backed model pages

The repository's `docs/seo/verified-model-keyword-map.csv` records Chevrolet Cruze / Captiva / Malibu and multiple Opel pages with linked inventory. It records zero inventory for Peugeot and MG models at the time of that export. **Do not treat those counts as current** and do not force-index empty model pages. Prioritize model improvements only when the live catalog has published eligible products; the existing sitemap logic already gates empty pages.

## Admin workflow

1. Open the SEO remediation dashboard and filter **P1**. Search by SKU, verify the issue against the current product and attach accurate photos or missing manufacturer/part data.
2. Then filter **P2**. Correct untranslated titles, collisions and verified stock data without inventing values.
3. Export the updated audit CSV and compare counts with this snapshot; confirm product/vehicle landing pages remain aligned with the live catalog.
4. After deployment, verify `/sitemap.xml`, `/sitemaps/vehicles.xml`, representative product canonicals and actual Search Console indexing. No ranking claims follow from a code-only change.

No product data has been automatically rewritten, backfilled, or deleted by this report.
