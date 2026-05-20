import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcryptjs';

@Injectable()
export class AuthService {
  constructor(
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  async login(email: string, password: string): Promise<{ accessToken: string }> {
    const adminEmail = this.config.get<string>('ADMIN_EMAIL');
    const adminHash = this.config.get<string>('ADMIN_PASSWORD_HASH');

    if (!adminEmail || !adminHash) {
      throw new UnauthorizedException('Admin credentials not configured');
    }

    if (email !== adminEmail) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const valid = await bcrypt.compare(password, adminHash);
    if (!valid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const accessToken = this.jwt.sign({ sub: email, role: 'admin' });
    return { accessToken };
  }
}
