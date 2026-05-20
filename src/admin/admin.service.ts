import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export type FormStatus = 'new' | 'completed' | 'all';

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  async getStats() {
    const [
      contactTotal, contactNew, contactCompleted,
      serviceTotal, serviceNew, serviceCompleted,
    ] = await Promise.all([
      this.prisma.contactForm.count(),
      this.prisma.contactForm.count({ where: { status: 'new' } }),
      this.prisma.contactForm.count({ where: { status: 'completed' } }),
      this.prisma.serviceRequest.count(),
      this.prisma.serviceRequest.count({ where: { status: 'new' } }),
      this.prisma.serviceRequest.count({ where: { status: 'completed' } }),
    ]);

    return {
      contactForm: { total: contactTotal, new: contactNew, completed: contactCompleted },
      serviceRequest: { total: serviceTotal, new: serviceNew, completed: serviceCompleted },
    };
  }

  async getContactForms(status: FormStatus = 'all', page = 1, limit = 20) {
    const where = status !== 'all' ? { status } : {};
    const [data, total] = await Promise.all([
      this.prisma.contactForm.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        select: {
          id: true, firstName: true, lastName: true, email: true, phone: true,
          message: true, label: true, labelReason: true, status: true,
          mailSent: true, createdAt: true, completedAt: true,
        },
      }),
      this.prisma.contactForm.count({ where }),
    ]);
    return { data, total, page, limit };
  }

  async getServiceRequests(status: FormStatus = 'all', page = 1, limit = 20) {
    const where = status !== 'all' ? { status } : {};
    const [data, total] = await Promise.all([
      this.prisma.serviceRequest.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        select: {
          id: true, firstName: true, lastName: true, email: true, phone: true,
          message: true, serviceType: true, label: true, labelReason: true,
          status: true, mailSent: true, createdAt: true, completedAt: true,
        },
      }),
      this.prisma.serviceRequest.count({ where }),
    ]);
    return { data, total, page, limit };
  }
}
