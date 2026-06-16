import { ConflictException, Injectable } from '@nestjs/common';
import { createHash, pbkdf2Sync, randomBytes, randomUUID } from 'crypto';
import { PublicUser, User } from './user.entity';

@Injectable()
export class UsersService {
  private readonly users = new Map<string, User>();
  private readonly emailIndex = new Map<string, string>();

  create(name: string, email: string, password: string): PublicUser {
    const normalizedEmail = this.normalizeEmail(email);

    if (this.emailIndex.has(normalizedEmail)) {
      throw new ConflictException('User with this email already exists');
    }

    const user: User = {
      id: randomUUID(),
      name: name.trim(),
      email: normalizedEmail,
      passwordHash: this.hashPassword(password),
      createdAt: new Date().toISOString(),
    };

    this.users.set(user.id, user);
    this.emailIndex.set(user.email, user.id);

    return this.toPublicUser(user);
  }

  findByEmail(email: string): User | undefined {
    const userId = this.emailIndex.get(this.normalizeEmail(email));
    return userId ? this.users.get(userId) : undefined;
  }

  findById(id: string): PublicUser | undefined {
    const user = this.users.get(id);
    return user ? this.toPublicUser(user) : undefined;
  }

  verifyPassword(user: User, password: string): boolean {
    const [salt, storedHash] = user.passwordHash.split(':');
    const hash = pbkdf2Sync(password, salt, 100000, 64, 'sha512').toString('hex');
    return storedHash === hash;
  }

  updatePassword(userId: string, password: string): PublicUser | undefined {
    const user = this.users.get(userId);

    if (!user) {
      return undefined;
    }

    user.passwordHash = this.hashPassword(password);
    return this.toPublicUser(user);
  }

  private hashPassword(password: string): string {
    const salt = randomBytes(16).toString('hex');
    const hash = pbkdf2Sync(password, salt, 100000, 64, 'sha512').toString('hex');
    return `${salt}:${hash}`;
  }

  private normalizeEmail(email: string): string {
    return email.trim().toLowerCase();
  }

  private toPublicUser(user: User): PublicUser {
    const { passwordHash: _passwordHash, ...publicUser } = user;
    return publicUser;
  }
}
