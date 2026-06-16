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
      throw new UnauthorizedException('ელ. ფოსტა ან პაროლი არასწორია');
    }

    const token = this.createSession(user.id);
    const publicUser = this.usersService.findById(user.id);

    if (!publicUser) {
      throw new UnauthorizedException('ელ. ფოსტა ან პაროლი არასწორია');
    }

    return { user: publicUser, token };
  }

  me(token: string): PublicUser {
    const userId = this.getUserIdFromToken(token);
    const user = this.usersService.findById(userId);

    if (!user) {
      throw new UnauthorizedException('სესია არასწორია ან ვადაგასულია');
    }

    return user;
  }

  forgotPassword(dto: ForgotPasswordDto): { message: string; resetToken: string } {
    const user = this.usersService.findByEmail(dto.email ?? '');

    if (!user) {
      throw new NotFoundException('ამ ელ. ფოსტით მომხმარებელი ვერ მოიძებნა');
    }

    const resetToken = this.createToken();
    this.passwordResets.set(resetToken, {
      userId: user.id,
      expiresAt: Date.now() + 1000 * 60 * 30,
    });

    return {
      message: 'პაროლის აღდგენის კოდი გენერირებულია',
      resetToken,
    };
  }

  resetPassword(dto: ResetPasswordDto): { user: PublicUser; token: string } {
    if (!dto.password || dto.password.length < 8) {
      throw new BadRequestException('პაროლი უნდა შეიცავდეს მინიმუმ 8 სიმბოლოს');
    }

    const reset = this.passwordResets.get(dto.token ?? '');

    if (!reset || reset.expiresAt < Date.now()) {
      throw new BadRequestException('აღდგენის კოდი არასწორია ან ვადაგასულია');
    }

    this.passwordResets.delete(dto.token);
    const user = this.usersService.updatePassword(reset.userId, dto.password);

    if (!user) {
      throw new BadRequestException('აღდგენის კოდი არასწორია ან ვადაგასულია');
    }

    const token = this.createSession(user.id);
    return { user, token };
  }

  private validateRegistration(dto: RegisterDto): void {
    if (!dto.name?.trim()) {
      throw new BadRequestException('სახელი სავალდებულოა');
    }

    if (!dto.email?.includes('@')) {
      throw new BadRequestException('სწორი ელ. ფოსტა სავალდებულოა');
    }

    if (!dto.password || dto.password.length < 8) {
      throw new BadRequestException('პაროლი უნდა შეიცავდეს მინიმუმ 8 სიმბოლოს');
    }
  }

  private getUserIdFromToken(token: string): string {
    const session = this.sessions.get(token);

    if (!session || session.expiresAt < Date.now()) {
      throw new UnauthorizedException('სესია არასწორია ან ვადაგასულია');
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
