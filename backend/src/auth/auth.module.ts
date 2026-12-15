import { randomBytes } from 'node:crypto';
import { Module, Global } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { AuthGuard } from './auth.guard';
import { RateLimitModule } from '../common/rate-limit.module';

const secret = process.env.JWT_SECRET?.trim();
if (process.env.NODE_ENV === 'production') {
  if (!secret || secret.length < 32) throw new Error('Production requires a strong JWT_SECRET');
  if (!process.env.ADMIN_PASSWORD || process.env.ADMIN_PASSWORD === 'admin123') {
    throw new Error('Production requires a custom ADMIN_PASSWORD');
  }
}

@Global()
@Module({
  imports: [
    RateLimitModule,
    JwtModule.register({
      secret: secret || randomBytes(48).toString('hex'),
      signOptions: { expiresIn: '1h' },
    }),
  ],
  providers: [AuthService, AuthGuard],
  controllers: [AuthController],
  exports: [AuthService, AuthGuard],
})
export class AuthModule {}
