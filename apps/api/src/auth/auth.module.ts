import { Body, Controller, Ip, Module, Post } from '@nestjs/common';
import { IsIn, IsString, Length, Matches } from 'class-validator';
import { OtpService } from './otp.service';

class OtpRequestDto {
  @Matches(/^(\+98|0)?9\d{9}$/, { message: 'INVALID_MOBILE' }) mobile!: string;
  @IsIn(['REGISTER', 'LOGIN', 'VERIFY_MOBILE', 'RESET']) purpose!: 'REGISTER' | 'LOGIN' | 'VERIFY_MOBILE' | 'RESET';
}
class OtpVerifyDto {
  @Matches(/^(\+98|0)?9\d{9}$/, { message: 'INVALID_MOBILE' }) mobile!: string;
  @IsString() @Length(6, 6) code!: string;
}

@Controller('auth')
class AuthController {
  constructor(private readonly otp: OtpService) {}
  @Post('otp/request') request(@Body() dto: OtpRequestDto, @Ip() ip: string) { return this.otp.request(dto.mobile, dto.purpose, ip); }
  // TODO: on success create/find User, issue access JWT (15m) + rotating refresh cookie (30d), set trustLevel=1.
  @Post('otp/verify') async verify(@Body() dto: OtpVerifyDto) { const mobile = await this.otp.verify(dto.mobile, dto.code); return { verified: true, mobile }; }
}

@Module({ controllers: [AuthController], providers: [OtpService], exports: [OtpService] })
export class AuthModule {}
