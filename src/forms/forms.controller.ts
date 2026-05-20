import { Body, Controller, Post, Get, Param, UseGuards, Res, Req, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Response, Request } from 'express';
import { FormsService } from './forms.service';
import { ContactFormDto, ServiceRequestDto } from './forms.dto';
import { WebhookGuard } from '../common/webhook.guard';

@ApiTags('Forms')
@Controller('forms')
export class FormsController {
  constructor(private readonly formsService: FormsService) {}

  @Get('ack/:token')
  @ApiOperation({ summary: 'Form tamamlandı bildirimi (mail linkinden gelir)' })
  async acknowledgeForm(@Param('token') token: string, @Res() res: Response) {
    const result = await this.formsService.acknowledgeForm(token);
    if (!result) {
      return res.status(HttpStatus.NOT_FOUND).send('<h2>Bu link geçersiz veya zaten kullanıldı.</h2>');
    }
    return res.status(HttpStatus.OK).send(`
      <html><body style="font-family:sans-serif;text-align:center;padding:60px">
        <h1 style="color:#52c41a">✅ Tamamlandı</h1>
        <p>Form işaretlendi. Bu sekmeyi kapatabilirsiniz.</p>
      </body></html>
    `);
  }

  @ApiBearerAuth()
  @UseGuards(WebhookGuard)
  @Post('contact')
  @Throttle({ default: { ttl: 60000, limit: 20 } })
  @ApiOperation({ summary: 'ENCO admin panelinden gelen iletişim formu webhook' })
  async receiveContactForm(@Body() dto: ContactFormDto, @Req() req: Request) {
    return this.formsService.handleContactForm(dto, req.body);
  }

  @ApiBearerAuth()
  @UseGuards(WebhookGuard)
  @Post('service-request')
  @Throttle({ default: { ttl: 60000, limit: 20 } })
  @ApiOperation({ summary: 'ENCO admin panelinden gelen hizmet talebi webhook' })
  async receiveServiceRequest(@Body() dto: ServiceRequestDto, @Req() req: Request) {
    return this.formsService.handleServiceRequest(dto, req.body);
  }
}
