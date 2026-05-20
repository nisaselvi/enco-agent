import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';

// ENCO'da tanımlı departman etiketleri
export const ENCO_LABELS = [
  'ozgur_gur_cto',
  'human_resources',
  'road_export',
  'road_import',
  'management_committee',
  'air_freight',
  'sea_freight',
  'driver_application',
  'project',
  'other',
] as const;

export type EncoLabel = (typeof ENCO_LABELS)[number];

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);
  private readonly openai: OpenAI;

  constructor(private readonly config: ConfigService) {
    const apiKey = this.config.get<string>('OPENAI_API_KEY');
    this.openai = new OpenAI({ apiKey });
  }

  async classifyContactForm(data: {
    firstName: string;
    lastName: string;
    message: string;
  }): Promise<{ label: EncoLabel; reason: string; autoReply: string }> {
    const prompt = `
Sen ENCO Lojistik şirketinin akıllı form sınıflandırma asistanısın.
Aşağıdaki iletişim formunu okuyup en uygun departman etiketini belirle ve formu gönderen kişiye Türkçe, samimi, profesyonel bir otomatik cevap yaz.

Mevcut etiketler:
- ozgur_gur_cto: CTO Özgür Gür'e yönelik teknik/yazılım konular
- human_resources: İnsan kaynakları, kariyer, genel iş başvuruları
- road_export: Karayolu ihracat operasyonları
- road_import: Karayolu ithalat operasyonları
- management_committee: Yönetim komitesine yönelik üst düzey konular
- air_freight: Havayolu taşımacılığı
- sea_freight: Denizyolu taşımacılığı
- driver_application: Şoför başvurusu (tır, kamyon, araç sürücüsü)
- project: Proje teklifleri, iş ortaklığı
- other: Hiçbirine uymayan

Form:
Ad Soyad: ${data.firstName} ${data.lastName}
Mesaj: ${data.message}

Otomatik cevap kuralları:
- Kişinin adıyla başla (örn: "Merhaba ${data.firstName} Bey/Hanım,")
- Formu aldığımızı belirt
- Etikete uygun yönlendirme yap (örn: driver_application için CV gönderme linki yerine "ilgili ekibimiz sizinle iletişime geçecektir" de)
- Kısa ve net tut (3-5 cümle)
- ENCO Lojistik imzasıyla bitir

Yanıtını SADECE şu JSON formatında ver, başka açıklama ekleme:
{"label": "<etiket>", "reason": "<kısa gerekçe>", "autoReply": "<kullanıcıya gönderilecek HTML cevap>"}
    `;

    return this.runClassification(prompt);
  }

  async classifyServiceRequest(data: {
    firstName: string;
    lastName: string;
    message: string;
    serviceType?: string;
  }): Promise<{ label: EncoLabel; reason: string; autoReply: string }> {
    const prompt = `
Sen ENCO Lojistik şirketinin akıllı form sınıflandırma asistanısın.
Aşağıdaki hizmet talebini okuyup en uygun departman etiketini belirle ve müşteriye Türkçe, profesyonel bir otomatik cevap yaz.

Mevcut etiketler:
- road_export: Karayolu ihracat operasyonları
- road_import: Karayolu ithalat operasyonları
- air_freight: Havayolu taşımacılığı
- sea_freight: Denizyolu taşımacılığı
- project: Proje teklifleri, iş ortaklığı, e-ticaret lojistiği, depo hizmetleri, demiryolu
- management_committee: Üst düzey konular
- other: Hiçbirine uymayan

Hizmet Talebi:
Ad Soyad: ${data.firstName} ${data.lastName}
${data.serviceType ? `Hizmet Türü: ${data.serviceType}` : ''}
Mesaj: ${data.message}

NOT: Hizmet türü varsa öncelikli olarak baz al.

Otomatik cevap kuralları:
- Kişinin adıyla başla
- Talebi aldığımızı ve ilgili ekibin en kısa sürede dönüş yapacağını belirt
- Hizmet türüne uygun kısa bilgi ver
- ENCO Lojistik imzasıyla bitir

Yanıtını SADECE şu JSON formatında ver:
{"label": "<etiket>", "reason": "<kısa gerekçe>", "autoReply": "<kullanıcıya gönderilecek HTML cevap>"}
    `;

    return this.runClassification(prompt);
  }

  private async runClassification(prompt: string): Promise<{ label: EncoLabel; reason: string; autoReply: string }> {
    try {
      const model = this.config.get<string>('OPENAI_MODEL') ?? 'gpt-4o-mini';
      const completion = await this.openai.chat.completions.create({
        model,
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.3,
      });
      const text = completion.choices[0].message.content?.trim() ?? '';

      // JSON bloğu varsa çıkar
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (!jsonMatch) throw new Error('No JSON in response');

      const parsed = JSON.parse(jsonMatch[0]);
      const label = ENCO_LABELS.includes(parsed.label) ? parsed.label : 'other';
      return { label, reason: parsed.reason ?? '', autoReply: parsed.autoReply ?? '' };
    } catch (err) {
      this.logger.error('AI classification failed', err);
      return { label: 'other', reason: 'AI sınıflandırması başarısız, varsayılan etiket atandı.', autoReply: '' };
    }
  }
}
