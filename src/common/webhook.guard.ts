import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Request } from 'express';

@Injectable()
export class WebhookGuard implements CanActivate {
  constructor(private readonly config: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    const expected = this.config.get<string>('WEBHOOK_API_KEY');

    const xApiKey = request.headers['x-api-key'];
    const authHeader = request.headers['authorization'];
    const bearerKey = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : undefined;

    const provided = xApiKey ?? bearerKey;

    if (!expected || provided !== expected) {
      throw new UnauthorizedException('Invalid or missing API key');
    }
    return true;
  }
}
