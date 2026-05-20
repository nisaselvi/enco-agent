import { Controller, Get, Post, Body, Query, UseGuards, ParseIntPipe, DefaultValuePipe } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { AdminService, FormStatus } from './admin.service';
import { FormsService } from '../forms/forms.service';

@ApiTags('Admin')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'))
@Controller('admin')
export class AdminController {
  constructor(
    private readonly adminService: AdminService,
    private readonly formsService: FormsService,
  ) {}

  @Get('stats')
  @ApiOperation({ summary: 'Form istatistikleri (toplam / yeni / tamamlandı)' })
  getStats() {
    return this.adminService.getStats();
  }

  @Get('contact-forms')
  @ApiOperation({ summary: 'İletişim formları listesi' })
  @ApiQuery({ name: 'status', enum: ['all', 'new', 'completed'], required: false })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'limit', required: false })
  getContactForms(
    @Query('status') status: FormStatus = 'all',
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number,
  ) {
    return this.adminService.getContactForms(status, page, limit);
  }

  @Get('service-requests')
  @ApiOperation({ summary: 'Hizmet talepleri listesi' })
  @ApiQuery({ name: 'status', enum: ['all', 'new', 'completed'], required: false })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'limit', required: false })
  getServiceRequests(
    @Query('status') status: FormStatus = 'all',
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number,
  ) {
    return this.adminService.getServiceRequests(status, page, limit);
  }

  @Post('test-webhook')
  @ApiOperation({ summary: 'Test amaçlı webhook isteği gönderir' })
  testWebhook(@Body() body: { type: string; payload: Record<string, any> }) {
    const { type, payload } = body;
    switch (type) {
      case 'contact':
        return this.formsService.handleContactForm(payload as any, payload);
      case 'service-request':
        return this.formsService.handleServiceRequest(payload as any, payload);
      default:
        return { error: 'Geçersiz form tipi. contact | service-request' };
    }
  }
}
