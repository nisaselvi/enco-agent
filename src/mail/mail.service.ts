import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import * as nodemailer from 'nodemailer';

const DEFAULT_ROUTINGS = [
  { label: 'ozgur_gur_cto', displayName: 'CTO - Özgür Gür' },
  { label: 'human_resources', displayName: 'İnsan Kaynakları' },
  { label: 'road_export', displayName: 'Karayolu İhracat' },
  { label: 'road_import', displayName: 'Karayolu İthalat' },
  { label: 'management_committee', displayName: 'Yönetim Komitesi' },
  { label: 'air_freight', displayName: 'Havayolu' },
  { label: 'sea_freight', displayName: 'Denizyolu' },
  { label: 'driver_application', displayName: 'Sürücü Başvurusu' },
  { label: 'project', displayName: 'Proje' },
  { label: 'other', displayName: 'Diğer' },
];

@Injectable()
export class MailService implements OnModuleInit {
  private readonly logger = new Logger(MailService.name);
  private transporter: nodemailer.Transporter;

  constructor(
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    this.transporter = nodemailer.createTransport({
      host: this.config.get('MAIL_HOST'),
      port: this.config.get<number>('MAIL_PORT') ?? 587,
      secure: this.config.get('MAIL_SECURE') === 'true',
      auth: {
        user: this.config.get('MAIL_USER'),
        pass: this.config.get('MAIL_PASS'),
      },
    });
  }

  async onModuleInit() {
    const fallback = this.config.get<string>('MAIL_FALLBACK');
    if (!fallback) {
      this.logger.warn('MAIL_FALLBACK not set — department routing emails may be missing');
      return;
    }
    for (const route of DEFAULT_ROUTINGS) {
      await this.prisma.departmentRouting.upsert({
        where: { label: route.label },
        update: {},
        create: { label: route.label, displayName: route.displayName, email: fallback },
      });
    }
    this.logger.log('DepartmentRouting table verified/seeded');
  }

  async sendToRoutedDepartment(
    label: string,
    mail: { subject: string; html: string },
  ): Promise<void> {
    const routing = await this.prisma.departmentRouting.findUnique({
      where: { label },
    });

    if (!routing) {
      this.logger.warn(`No routing found for label: ${label}, using fallback`);
    }

    const to = routing?.email ?? this.config.get<string>('MAIL_FALLBACK');
    if (!to) {
      this.logger.error('No recipient email found, skipping mail send');
      return;
    }

    try {
      await this.transporter.sendMail({
        from: `"ENCO Agent" <${this.config.get('MAIL_FROM')}>`,
        to,
        subject: mail.subject,
        html: mail.html,
      });
      this.logger.log(`Mail sent to ${to} for label: ${label}`);
    } catch (err) {
      this.logger.error(`Mail send failed for ${to}`, err);
    }
  }

}
