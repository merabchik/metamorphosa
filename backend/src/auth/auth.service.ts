import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { randomBytes } from 'crypto';
import { PublicUser } from '../users/user.entity';
import { UsersService } from '../users/users.service';
import { ForgotPasswordDto, LoginDto, RegisterDto, ResetPasswordDto } from './dto/auth.dto';

interface Session {
  userId: string;
  expiresAt: number;
}

interface PasswordReset {
  userId: string;
  expiresAt: number;
}

@Injectable()
export class AuthService {
  private readonly sessions = new Map<string, Session>();
  private readonly passwordResets = new Map<string, PasswordReset>();

  constructor(private readonly usersService: UsersService) {}

  register(dto: RegisterDto): { user: PublicUser; token: string } {
    this.validateRegistration(dto);

    const user = this.usersService.create(dto.name, dto.email, dto.password);
    const token = this.createSession(user.id);

    return { user, token };
  }

  login(dto: LoginDto): { user: PublicUser; token: string } {
    const user = this.usersService.findByEmail(dto.email ?? '');

    if (!user || !this.usersService.verifyPassword(user, dto.password ?? '')) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const token = this.createSession(user.id);
    const publicUser = this.usersService.findById(user.id);

    if (!publicUser) {
      throw new UnauthorizedException('Invalid email or password');
    }

    return { user: publicUser, token };
  }

  me(token: string): PublicUser {
    const userId = this.getUserIdFromToken(token);
    const user = this.usersService.findById(userId);

    if (!user) {
      throw new UnauthorizedException('Invalid session');
    }

    return user;
  }

  forgotPassword(dto: ForgotPasswordDto): { message: string; resetToken: string } {
    const user = this.usersService.findByEmail(dto.email ?? '');

    if (!user) {
      throw new NotFoundException('User with this email was not found');
    }

    const resetToken = this.createToken();
    this.passwordResets.set(resetToken, {
      userId: user.id,
      expiresAt: Date.now() + 1000 * 60 * 30,
    });

    return {
      message: 'Password reset token was generated',
      resetToken,
    };
  }

  resetPassword(dto: ResetPasswordDto): { user: PublicUser; token: string } {
    if (!dto.password || dto.password.length < 8) {
      throw new BadRequestException('Password must be at least 8 characters long');
    }

    const reset = this.passwordResets.get(dto.token ?? '');

    if (!reset || reset.expiresAt < Date.now()) {
      throw new BadRequestException('Reset token is invalid or expired');
    }

    this.passwordResets.delete(dto.token);
    const user = this.usersService.updatePassword(reset.userId, dto.password);

    if (!user) {
      throw new BadRequestException('Reset token is invalid or expired');
    }

    const token = this.createSession(user.id);
    return { user, token };
  }

  private validateRegistration(dto: RegisterDto): void {
    if (!dto.name?.trim()) {
      throw new BadRequestException('Name is required');
    }

    if (!dto.email?.includes('@')) {
      throw new BadRequestException('Valid email is required');
    }

    if (!dto.password || dto.password.length < 8) {
      throw new BadRequestException('Password must be at least 8 characters long');
    }
  }

  private getUserIdFromToken(token: string): string {
    const session = this.sessions.get(token);

    if (!session || session.expiresAt < Date.now()) {
      throw new UnauthorizedException('Invalid session');
    }

    return session.userId;
  }

  private createSession(userId: string): string {
    const token = this.createToken();
    this.sessions.set(token, {
      userId,
      expiresAt: Date.now() + 1000 * 60 * 60 * 24,
    });
    return token;
  }

  private createToken(): string {
    return randomBytes(32).toString('hex');
  }
}
