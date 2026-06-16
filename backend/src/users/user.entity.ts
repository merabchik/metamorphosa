import { randomUUID } from 'crypto';
import { BaseEntity } from '../common/entities/base.entity';

export interface CreateUserProps {
  name: string;
  email: string;
  passwordHash: string;
  phone?: string | null;
}

export interface UserEntityProps extends CreateUserProps {
  id: string;
  createdAt?: string;
  modifyAt?: string | null;
  deleteAt?: string | null;
}

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  createdAt: string;
  modifyAt: string | null;
  deleteAt: string | null;
}

export class UserEntity extends BaseEntity {
  name: string;
  email: string;
  phone: string | null;
  passwordHash: string;

  constructor(props: UserEntityProps) {
    super({
      id: props.id,
      createdAt: props.createdAt,
      modifyAt: props.modifyAt,
      deleteAt: props.deleteAt,
    });
    this.name = props.name.trim();
    this.email = props.email.trim().toLowerCase();
    this.phone = props.phone?.trim() || null;
    this.passwordHash = props.passwordHash;
  }

  static create(props: CreateUserProps): UserEntity {
    return new UserEntity({
      id: randomUUID(),
      ...props,
    });
  }

  updatePasswordHash(passwordHash: string): void {
    this.passwordHash = passwordHash;
    this.touch();
  }

  toPublic(): PublicUser {
    return {
      id: this.id,
      name: this.name,
      email: this.email,
      phone: this.phone,
      createdAt: this.createdAt,
      modifyAt: this.modifyAt,
      deleteAt: this.deleteAt,
    };
  }
}
