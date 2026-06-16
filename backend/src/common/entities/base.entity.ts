export interface BaseEntityProps {
  id: string;
  createdAt?: string;
  modifyAt?: string | null;
  deleteAt?: string | null;
}

export class BaseEntity {
  id: string;
  createdAt: string;
  modifyAt: string | null;
  deleteAt: string | null;

  constructor(props: BaseEntityProps) {
    this.id = props.id;
    this.createdAt = props.createdAt ?? new Date().toISOString();
    this.modifyAt = props.modifyAt ?? null;
    this.deleteAt = props.deleteAt ?? null;
  }

  touch(): void {
    this.modifyAt = new Date().toISOString();
  }

  softDelete(): void {
    this.deleteAt = new Date().toISOString();
    this.touch();
  }

  restore(): void {
    this.deleteAt = null;
    this.touch();
  }
}
