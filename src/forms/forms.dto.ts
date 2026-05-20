import { IsEmail, IsOptional, IsString, MinLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ContactFormDto {
  @ApiProperty({ example: 'Ahmet' })
  @IsString()
  firstName: string;

  @ApiProperty({ example: 'Yılmaz' })
  @IsString()
  lastName: string;

  @ApiProperty({ example: 'ahmet@example.com' })
  @IsEmail()
  email: string;

  @ApiPropertyOptional({ example: '+90 555 000 0000' })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiProperty({ example: 'Merhaba, şoför pozisyonu için başvurmak istiyorum...' })
  @IsString()
  @MinLength(5)
  message: string;
}

export class ServiceRequestDto {
  @ApiProperty({ example: 'Mehmet' })
  @IsString()
  firstName: string;

  @ApiProperty({ example: 'Kaya' })
  @IsString()
  lastName: string;

  @ApiProperty({ example: 'mehmet@example.com' })
  @IsEmail()
  email: string;

  @ApiPropertyOptional({ example: '+90 555 111 2222' })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiProperty({ example: 'İstanbul-Berlin arası 20 ton yük taşıma talebi...' })
  @IsString()
  @MinLength(5)
  message: string;

  @ApiPropertyOptional({
    example: 'Karayolu Taşımacılığı',
    description: 'Hizmet türü (web sitesindeki sayfadan otomatik gelir)',
  })
  @IsOptional()
  @IsString()
  serviceType?: string;
}
