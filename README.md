# ENCO Agent

ENCO form verilerini işleyen, AI ile etiketleyen, departmanlara yönlendiren ve JobSense'e köprü kuran servis.

## Mimari

```
[ENCO Admin Panel]
      │ webhook (POST /api/forms/contact | cv | service-request | job-application)
      ▼
[ENCO Agent - NestJS]
      ├── AI Classifier (OpenAI GPT) → etiket + önerilen cevap üretir
      ├── Mail Service → ilgili departmana mail gönderir (AI önerilen cevap + tamamlandı butonu)
      └── JobSense Bridge → CV ve iş başvurularını JobSense'e push eder
```

## Departman Etiketleri

| Etiket | Açıklama |
|--------|----------|
| `ozgur_gur_cto` | CTO Özgür Gür |
| `human_resources` | İnsan Kaynakları |
| `road_export` | Karayolu İhracat |
| `road_import` | Karayolu İthalat |
| `management_committee` | Yönetim Komitesi |
| `air_freight` | Havayolu |
| `sea_freight` | Denizyolu |
| `driver_application` | Şoför Başvurusu |
| `project` | Proje |
| `other` | Diğer |

## Kurulum

```bash
# 1. Bağımlılıkları yükle
npm install

# 2. .env oluştur
cp .env.example .env
# .env içindeki değerleri doldur

# 3. Docker ile PostgreSQL başlat
docker-compose up -d

# 4. Veritabanı migration'larını uygula
npx prisma migrate dev

# 5. Departman routing seed verisini yükle
npm run prisma:seed

# 6. Çalıştır
npm run start:dev
```

## Environment Variables (.env)

| Değişken | Açıklama |
|----------|----------|
| `PORT` | Sunucu portu (varsayılan: 3002) |
| `APP_URL` | Uygulamanın dış URL'i (tamamlandı linkleri için) |
| `DATABASE_URL` | PostgreSQL bağlantı URL'i |
| `WEBHOOK_API_KEY` | ENCO admin panelinin kullandığı webhook güvenlik anahtarı |
| `OPENAI_API_KEY` | OpenAI API anahtarı |
| `OPENAI_MODEL` | Kullanılacak model (varsayılan: gpt-4o-mini) |
| `MAIL_HOST` | SMTP host |
| `MAIL_PORT` | SMTP port |
| `MAIL_USER` | Gönderici mail adresi |
| `MAIL_PASS` | Gmail App Password |
| `MAIL_FROM` | Mail from adresi |
| `MAIL_FALLBACK` | DepartmentRouting'de eşleşme yoksa fallback adresi |
| `JOBSENSE_API_URL` | JobSense API URL'i |
| `JOBSENSE_API_KEY` | JobSense API anahtarı |

## API Endpoints

| Method | Path | Auth | Açıklama |
|--------|------|------|----------|
| POST | `/api/forms/contact` | Bearer / X-API-Key | İletişim formu webhook |
| POST | `/api/forms/cv` | Bearer / X-API-Key | CV başvurusu webhook |
| POST | `/api/forms/service-request` | Bearer / X-API-Key | Hizmet talebi webhook |
| POST | `/api/forms/job-application` | Bearer / X-API-Key | İş başvurusu webhook |
| GET | `/api/forms/ack/:token` | — | Form tamamlandı bildirimi (mail linkinden gelir) |

### Swagger Docs

`http://localhost:3002/api/docs`

---

## Faz Eklentileri

### Faz 1 — AI Otomatik Cevap Üretimi

**Amaç:** AI yalnızca departman etiketi değil, form içeriğine özel kişiselleştirilmiş bir Türkçe cevap da üretsin. Bu cevap departman yetkilisine iletilsin; göndermek yetkili kişinin kararıyla yapılsın.

**Yapılan değişiklikler:**

- `src/ai/ai.service.ts`
  - `classifyContactForm()` ve `classifyCvSubmission()` metodları hem `label` + `reason` hem de `autoReply` döndürecek şekilde güncellendi.
  - AI prompt'una "Otomatik cevap kuralları" bölümü eklendi: kişinin adıyla başlama, form türüne uygun yönlendirme, ENCO Lojistik imzası.
  - `runClassification()` return tipi `{ label, reason, autoReply }` olarak güncellendi.

- `src/mail/mail.service.ts`
  - `sendReplyToSubmitter()` metodu eklendi (ileride kullanılabilmesi için korundu).

- `src/forms/forms.service.ts`
  - `handleContactForm()` ve `handleCvSubmission()` metodları `autoReply` alanını kullanacak şekilde güncellendi.
  - Otomatik gönderim yapılmıyor; AI önerilen cevap departman mailine sarı kutucuk içinde ekleniyor.
  - Mail içinde "🤖 AI Önerilen Cevap" bölümü: alıcı maili ve hazır cevap metni gösteriliyor.

**Mail çıktısı örneği:**
```
[Form bilgileri]
──────────────────────────────
🤖 AI Önerilen Cevap  (Göndermek için kopyalayın)
Alıcı: ahmet@test.com

Merhaba Ahmet Bey,
Başvurunuzu aldık. İlgili ekibimiz sizinle en kısa sürede iletişime geçecektir.
ENCO Lojistik
```

---

### Faz 2 — Yeni Form Tipleri

**Amaç:** Sadece iletişim formu ve CV değil, ENCO'nun tüm form tipleri desteklensin.

**Eklenen form tipleri:**

#### ServiceRequest (Hizmet Talebi)
- `prisma/schema.prisma` → `ServiceRequest` modeli eklendi.
- Alanlar: `firstName`, `lastName`, `email`, `phone`, `message`, `serviceType` (Karayolu Taşımacılığı, Havayolu vs. — web sitesinden otomatik gelir), `label`, `labelReason`, `mailSent`, `mailSentAt`, `source`, `rawPayload`.
- `src/ai/ai.service.ts` → `classifyServiceRequest()` metodu eklendi. Hizmet türü varsa öncelikli baz alınır.
- `src/forms/forms.service.ts` → `handleServiceRequest()` metodu eklendi.
- `src/forms/forms.dto.ts` → `ServiceRequestDto` eklendi (`serviceType` opsiyonel).
- `src/forms/forms.controller.ts` → `POST /api/forms/service-request` endpoint'i eklendi.

#### JobApplication (İş Başvurusu)
- `prisma/schema.prisma` → `JobApplication` modeli eklendi.
- Alanlar: `firstName`, `lastName`, `email`, `phone`, `cvFileUrl`, `jobListingId` (opsiyonel, `JobListing` ile ilişkili), `label`, `labelReason`, `mailSent`, `pushedToJobsense`, `jobsenseCvId`, `source`, `rawPayload`.
- `JobListing` modeline `applications JobApplication[]` ilişkisi eklendi.
- `src/ai/ai.service.ts` → `classifyJobApplication()` metodu eklendi. İlan başlığı varsa öncelikli baz alınır.
- `src/forms/forms.service.ts` → `handleJobApplication()` metodu eklendi. İlanın başlığı DB'den çekilip AI'a iletiliyor. JobSense'e CV push da yapılıyor.
- `src/forms/forms.dto.ts` → `JobApplicationDto` eklendi.
- `src/forms/forms.controller.ts` → `POST /api/forms/job-application` endpoint'i eklendi.

**Migration:** `20260417142456_add_service_request_job_application`

---

### Faz 3 — Response Tracking (Mail Link ile Tamamlandı Takibi)

**Amaç:** Departman yetkilisi forma baktı mı, ilgilendi mi? Bunu takip edebilmek için maile tek tıkla "Tamamlandı" butonu eklendi.

**Tasarım kararı:** `DepartmentRouting` üzerinden çalışan mail içinde link. Yetkili butona basar → form `completed` olarak işaretlenir → ek yazılım gerektirmez.

**Yapılan değişiklikler:**

- `prisma/schema.prisma`
  - `ContactForm`, `CvSubmission`, `ServiceRequest`, `JobApplication` modellerine 3 alan eklendi:
    - `status String @default("new")` — `new` | `completed`
    - `ackToken String @unique @default(cuid())` — her form için benzersiz token
    - `completedAt DateTime?` — tamamlanma zamanı

- **Migrations:**
  - `20260417143308_add_status_ack_token` — ContactForm, ServiceRequest, JobApplication için
  - `20260417144209_add_ack_token_cv_submission` — CvSubmission için
  - Her iki migration'da mevcut kayıtlar için `gen_random_uuid()` ile token üretildi.

- `src/forms/forms.controller.ts`
  - `GET /api/forms/ack/:token` endpoint'i eklendi (auth gerektirmez).
  - Token geçerli → `200 OK` + yeşil onay sayfası.
  - Token geçersiz/zaten kullanılmış → `404` + hata mesajı.
  - Diğer POST endpoint'lerden `@ApiBearerAuth()` ve `@UseGuards(WebhookGuard)` dekoratörleri bireysel olarak taşındı (ack endpoint'i public kaldı).

- `src/forms/forms.service.ts`
  - `acknowledgeForm(token)` metodu eklendi. Tüm 4 form tipinde token'ı arar, bulunca `completed` yapar.
  - `buildContactMailHtml()`, `buildCvMailHtml()`, `buildServiceRequestMailHtml()`, `buildJobApplicationMailHtml()` metodları `ackToken` parametresi alacak şekilde güncellendi.
  - Her mail'e en alta yeşil "✅ Tamamlandı olarak işaretle" butonu eklendi.
  - `APP_URL` config'den okunuyor (canlı ortamda link doğru oluşsun diye).

- `.env`
  - `APP_URL=http://localhost:3002` eklendi.

**Mail çıktısı örneği:**
```
[Form bilgileri + AI önerilen cevap]
──────────────────────────────
[✅ Tamamlandı olarak işaretle]  ← yeşil buton, tek tıkla işaretler
```

---

## ENCO Yazılım Ekibinden İstenenler

1. **Webhook endpoint** — Yeni form geldiğinde ilgili adrese POST isteği atsın:
   - İletişim formu → `POST /api/forms/contact`
   - CV başvurusu → `POST /api/forms/cv`
   - Hizmet talebi → `POST /api/forms/service-request`
   - İş başvurusu → `POST /api/forms/job-application`
2. Her isteğe `X-API-Key: <WEBHOOK_API_KEY>` header'ı eklensin (ya da `Authorization: Bearer <key>`)
3. Hizmet talebi formlarında `serviceType` alanı gönderilsin (hangi sayfadan geldiği)
4. İş başvurularında `jobListingId` alanı gönderilsin (opsiyonel, ilanla eşleştirme için)

---

### Faz 4 — Admin Panel

**Amaç:** Gelen form başvurularını görsel arayüzden takip edebilmek için JWT kimlik doğrulamalı bir admin dashboard'u eklendi. Ayrı bir frontend framework kullanılmadı; NestJS'in static file sunucusu üzerinden HTML/CSS/JS olarak servis ediliyor.

**Eklenen modüller:**

- `src/auth/auth.module.ts` — JWT tabanlı auth modülü
- `src/auth/auth.service.ts` — Login doğrulama (`ADMIN_EMAIL` + `ADMIN_PASSWORD_HASH` env'den okunur, bcryptjs ile hash karşılaştırması)
- `src/auth/auth.controller.ts` — `POST /api/auth/login` → `{ accessToken }` döner
- `src/auth/jwt.strategy.ts` — Passport JWT strategy (Authorization: Bearer token)
- `src/admin/admin.module.ts` — Admin modülü
- `src/admin/admin.service.ts` — Dashboard sorguları
- `src/admin/admin.controller.ts` — Admin API endpoint'leri (JWT korumalı)

**Admin API endpoint'leri:**

| Method | Path | Açıklama |
|--------|------|----------|
| POST | `/api/auth/login` | Giriş, JWT token alır |
| GET | `/api/admin/stats` | 4 form tipinin toplam/yeni/tamamlandı sayıları |
| GET | `/api/admin/contact-forms` | İletişim formları (status, page, limit) |
| GET | `/api/admin/cv-submissions` | CV başvuruları (status, page, limit) |
| GET | `/api/admin/service-requests` | Hizmet talepleri (status, page, limit) |
| GET | `/api/admin/job-applications` | İş başvuruları (status, page, limit) |
| GET | `/api/admin/job-listings` | İş ilanları listesi (page, limit) |
| POST | `/api/admin/job-listings/sync` | JobSense'ten aktif ilanları çekip DB'ye upsert eder |

**Static dosyalar (`public/`):**

- `public/index.html` — Login sayfası
- `public/login.js` — Login mantığı (external JS, CSP uyumlu)
- `public/dashboard.html` — Ana dashboard (tab'lar, istatistik kartları, tablo, sayfalama)
- `public/dashboard.js` — Dashboard mantığı (external JS, CSP uyumlu)

**Güvenlik:**
- `helmet()` aktif, CSP: `script-src 'self'` (inline script yok)
- JWT 8 saat geçerli
- Şifre bcryptjs ile hash'leniyor

**Yeni env değişkenleri:**

| Değişken | Açıklama |
|----------|----------|
| `ADMIN_EMAIL` | Admin giriş e-posta adresi |
| `ADMIN_PASSWORD_HASH` | bcryptjs ile üretilmiş şifre hash'i |
| `ADMIN_JWT_SECRET` | JWT imzalama anahtarı |

Hash üretmek için:
```bash
node -e "const b=require('bcryptjs');b.hash('şifreniz',10).then(console.log)"
```

**Dashboard URL:** `http://localhost:3002/`

---

### Faz 5 — JobSense Entegrasyonu (Gerçek API)

**Amaç:** JobSense'in `service` endpoint'leri üzerinden ilanlar ve adaylar yönetilsin. ENCO API entegrasyonu hazır olana kadar ilanlar JobSense'te manuel açılır, bu uygulamadan senkronize edilir.

**Akış:**
```
JobSense'te ilan aç
  → Admin panelde "⟳ JobSense Sync" butonuna bas
  → POST /api/admin/job-listings/sync
  → GET /service/jobs çağrısı → ilanlar DB'ye upsert edilir
  → Kullanıcı ilana başvurur (webhook)
  → forms.service ilanın jobsenseJobId'sini bulur
  → POST /service/jobs/:jobId/candidates ile adayı push eder
```

**JobSense API:**

| Method | URL | Açıklama |
|--------|-----|----------|
| GET | `/api/service/jobs` | Aktif ilanları listeler |
| POST | `/api/service/jobs/:jobId/candidates` | Adayı ilana push eder |

Auth: `x-api-key: <JOBSENSE_API_KEY>` header

**Değiştirilen dosyalar:**

- `src/jobsense-bridge/jobsense-bridge.service.ts` — Tamamen yeniden yazıldı:
  - `getJobListings()` → `GET /service/jobs`
  - `pushCandidateToJob(jobId, candidate)` → `POST /service/jobs/:jobId/candidates`
  - Eski `pushCvToJobsense()` ve `pushJobListingToJobsense()` kaldırıldı
- `src/forms/forms.service.ts` — `handleJobApplication()` güncellendi: mail gönderimi kaldırıldı, ilanın `jobsenseJobId`'si varsa `pushCandidateToJob` çağrılır
- `src/admin/admin.module.ts` — `JobsenseBridgeModule` import edildi
- `src/admin/admin.service.ts` — `getJobListings()` ve `syncJobListingsFromJobsense()` metodları eklendi
- `src/admin/admin.controller.ts` — `GET /job-listings` ve `POST /job-listings/sync` endpoint'leri eklendi

