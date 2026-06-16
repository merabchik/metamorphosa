import { ConflictException, Injectable } from '@nestjs/common';
import { pbkdf2Sync, randomBytes } from 'crypto';
import { PublicUser, UserEntity } from './user.entity';

@Injectable()
export class UsersService {
  private readonly users = new Map<string, UserEntity>();
  private readonly emailIndex = new Map<string, string>();

  create(name: string, email: string, password: string): PublicUser {
    const normalizedEmail = this.normalizeEmail(email);

    if (this.emailIndex.has(normalizedEmail)) {
      throw new ConflictException('ამ ელ. ფოსტით მომხმარებელი უკვე არსებობს');
    }

    const user = UserEntity.create({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash: this.hashPassword(password),
    });

    this.users.set(user.id, user);
    this.emailIndex.set(user.email, user.id);

    return this.toPublicUser(user);
  }

  findByEmail(email: string): UserEntity | undefined {
    const userId = this.emailIndex.get(this.normalizeEmail(email));
    return userId ? this.users.get(userId) : undefined;
  }

  findById(id: string): PublicUser | undefined {
    const user = this.users.get(id);
    return user ? this.toPublicUser(user) : undefined;
  }

  verifyPassword(user: UserEntity, password: string): boolean {
    const [salt, storedHash] = user.passwordHash.split(':');
    const hash = pbkdf2Sync(password, salt, 100000, 64, 'sha512').toString('hex');
    return storedHash === hash;
  }

  updatePassword(userId: string, password: string): PublicUser | undefined {
    const user = this.users.get(userId);

    if (!user) {
      return undefined;
    }

    user.updatePasswordHash(this.hashPassword(password));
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

  private toPublicUser(user: UserEntity): PublicUser {
    return user.toPublic();
  }
}
