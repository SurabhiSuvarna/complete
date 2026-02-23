import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity()
export class Certificate {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  // Dynamic metadata (ANY fields go here)
  @Column({ type: 'jsonb', default: {} })
  metadata: Record<string, any>;

  // Link to asset
  @Column({ type: 'uuid', nullable: true })
  asset_id: string | null;

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;
}
