import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { AiService } from '../ai/ai.service';
import { MailService } from '../mail/mail.service';
import { ContactFormDto, ServiceRequestDto } from './forms.dto';

@Injectable()
export class FormsService {
  private readonly logger = new Logger(FormsService.name);
  private readonly appUrl: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly ai: AiService,
    private readonly mail: MailService,
    private readonly config: ConfigService,
  ) {
    this.appUrl = this.config.get<string>('APP_URL') ?? 'http://localhost:3002';
  }

  async acknowledgeForm(token: string): Promise<boolean> {
    // Tüm form tiplerinde token'ı ara
    const contact = await this.prisma.contactForm.findUnique({ where: { ackToken: token } });
    if (contact) {
      if (contact.status === 'completed') return false;
      await this.prisma.contactForm.update({
        where: { ackToken: token },
        data: { status: 'completed', completedAt: new Date() },
      });
      this.logger.log(`ContactForm completed via ack link: id=${contact.id}`);
      return true;
    }

    const serviceReq = await this.prisma.serviceRequest.findUnique({ where: { ackToken: token } });
    if (serviceReq) {
      if (serviceReq.status === 'completed') return false;
      await this.prisma.serviceRequest.update({
        where: { ackToken: token },
        data: { status: 'completed', completedAt: new Date() },
      });
      this.logger.log(`ServiceRequest completed via ack link: id=${serviceReq.id}`);
      return true;
    }

    return false;
  }

  async handleContactForm(dto: ContactFormDto, rawPayload?: any) {
    // 1. DB'ye kaydet
    const form = await this.prisma.contactForm.create({
      data: {
        firstName: dto.firstName,
        lastName: dto.lastName,
        email: dto.email,
        phone: dto.phone,
        message: dto.message,
        rawPayload: rawPayload ?? {},
      },
    });

    // 2. AI ile etiket ve otomatik cevap belirle
    const { label, reason, autoReply } = await this.ai.classifyContactForm({
      firstName: dto.firstName,
      lastName: dto.lastName,
      message: dto.message,
    });

    // 3. Label'ı kaydet
    await this.prisma.contactForm.update({
      where: { id: form.id },
      data: { label, labelReason: reason },
    });

    // 4. İlgili departmana mail gönder (AI önerilen cevap dahil)
    await this.mail.sendToRoutedDepartment(label, {
      subject: `Yeni İletişim Formu: ${label}`,
      html: this.buildContactMailHtml(dto, label, reason, autoReply, form.ackToken),
    });

    await this.prisma.contactForm.update({
      where: { id: form.id },
      data: { mailSent: true, mailSentAt: new Date() },
    });

    this.logger.log(`Contact form processed: id=${form.id}, label=${label}`);
    return { id: form.id, label, reason, autoReply };
  }

  async handleServiceRequest(dto: ServiceRequestDto, rawPayload?: any) {
    const record = await this.prisma.serviceRequest.create({
      data: {
        firstName: dto.firstName,
        lastName: dto.lastName,
        email: dto.email,
        phone: dto.phone,
        message: dto.message,
        serviceType: dto.serviceType,
        rawPayload: rawPayload ?? {},
      },
    });

    const { label, reason, autoReply } = await this.ai.classifyServiceRequest({
      firstName: dto.firstName,
      lastName: dto.lastName,
      message: dto.message,
      serviceType: dto.serviceType,
    });

    await this.prisma.serviceRequest.update({
      where: { id: record.id },
      data: { label, labelReason: reason },
    });

    await this.mail.sendToRoutedDepartment(label, {
      subject: `Yeni Hizmet Talebi${dto.serviceType ? ': ' + dto.serviceType : ''}`,
      html: this.buildServiceRequestMailHtml(dto, label, reason, autoReply, record.ackToken),
    });

    await this.prisma.serviceRequest.update({
      where: { id: record.id },
      data: { mailSent: true, mailSentAt: new Date() },
    });

    this.logger.log(`Service request processed: id=${record.id}, label=${label}`);
    return { id: record.id, label, reason, autoReply };
  }

  private buildContactMailHtml(dto: ContactFormDto, label: string, reason: string, autoReply: string, ackToken: string): string {
    const ackUrl = `${this.appUrl}/api/forms/ack/${ackToken}`;
    return `
      <h2>Yeni İletişim Formu</h2>
      <p><b>Ad Soyad:</b> ${dto.firstName} ${dto.lastName}</p>
      <p><b>E-posta:</b> ${dto.email}</p>
      <p><b>Telefon:</b> ${dto.phone ?? '-'}</p>
      <p><b>Mesaj:</b></p>
      <blockquote style="border-left:3px solid #ccc;padding-left:12px;color:#444">${dto.message}</blockquote>
      <hr/>
      <p><b>AI Etiketi:</b> ${label}</p>
      <p><b>Gerekçe:</b> ${reason}</p>
      ${autoReply ? `
      <hr/>
      <div style="background:#fffbe6;border:1px solid #ffe58f;border-radius:6px;padding:16px;margin-top:12px">
        <p style="margin:0 0 8px 0"><b>🤖 AI Önerilen Cevap</b> <span style="font-size:12px;color:#888">(Göndermek için kopyalayın)</span></p>
        <p style="margin:0 0 4px 0;font-size:12px;color:#888">Alıcı: ${dto.email}</p>
        <div style="background:#fff;border:1px solid #eee;border-radius:4px;padding:12px;margin-top:8px">${autoReply}</div>
      </div>` : ''}
      <hr/>
      <a href="${ackUrl}" style="display:inline-block;margin-top:16px;padding:10px 24px;background:#52c41a;color:#fff;border-radius:6px;text-decoration:none;font-weight:bold">✅ Tamamlandı olarak işaretle</a>
    `;
  }

  private buildServiceRequestMailHtml(dto: ServiceRequestDto, label: string, reason: string, autoReply: string, ackToken: string): string {
    const ackUrl = `${this.appUrl}/api/forms/ack/${ackToken}`;
    return `
      <h2>Yeni Hizmet Talebi</h2>
      <p><b>Ad Soyad:</b> ${dto.firstName} ${dto.lastName}</p>
      <p><b>E-posta:</b> ${dto.email}</p>
      <p><b>Telefon:</b> ${dto.phone ?? '-'}</p>
      ${dto.serviceType ? `<p><b>Hizmet Türü:</b> ${dto.serviceType}</p>` : ''}
      <p><b>Mesaj:</b></p>
      <blockquote style="border-left:3px solid #ccc;padding-left:12px;color:#444">${dto.message}</blockquote>
      <hr/>
      <p><b>AI Etiketi:</b> ${label}</p>
      <p><b>Gerekçe:</b> ${reason}</p>
      ${autoReply ? `
      <hr/>
      <div style="background:#fffbe6;border:1px solid #ffe58f;border-radius:6px;padding:16px;margin-top:12px">
        <p style="margin:0 0 8px 0"><b>🤖 AI Önerilen Cevap</b> <span style="font-size:12px;color:#888">(Göndermek için kopyalayın)</span></p>
        <p style="margin:0 0 4px 0;font-size:12px;color:#888">Alıcı: ${dto.email}</p>
        <div style="background:#fff;border:1px solid #eee;border-radius:4px;padding:12px;margin-top:8px">${autoReply}</div>
      </div>` : ''}
      <hr/>
      <a href="${ackUrl}" style="display:inline-block;margin-top:16px;padding:10px 24px;background:#52c41a;color:#fff;border-radius:6px;text-decoration:none;font-weight:bold">✅ Tamamlandı olarak işaretle</a>
    `;
  }
}
