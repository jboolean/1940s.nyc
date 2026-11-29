import {
  Column,
  CreateDateColumn,
  Entity,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import MerchOrderFulfillmentState from '../enum/MerchOrderFulfillmentState';
import MerchOrderState from '../enum/MerchOrderState';
import MerchProvider from '../enum/MerchProvider';
import MerchOrderItem from './MerchOrderItem';
import ShippingAddress from './ShippingAddress';
import User from './User';

@Entity('merch_orders')
export default class MerchOrder {
  @PrimaryGeneratedColumn()
  id: number;

  @CreateDateColumn()
  createdAt: Date;

  @Column()
  state: MerchOrderState;

  @Column()
  provider: MerchProvider;

  @Column({ nullable: true })
  fulfillmentState?: MerchOrderFulfillmentState;

  @UpdateDateColumn()
  updatedAt: Date;

  // When the order reached submitted_for_fulfillment. updatedAt cannot stand in for it, since the
  // status sync touches every submitted order on each pass.
  @Column({ type: 'timestamp', nullable: true })
  submittedAt?: Date | null;

  // Counted when a submitter claims the order, so an order still waiting with any attempts has
  // had a submission fail.
  @Column({ type: 'integer', nullable: true })
  submitAttempts?: number | null;

  @OneToMany(() => MerchOrderItem, (item) => item.order, { eager: true })
  items: MerchOrderItem[];

  @Column({ type: 'varchar', nullable: true })
  providerOrderId?: string;

  @Column({ unique: true })
  stripeCheckoutSessionId: string;

  @Column()
  userId: number;

  @ManyToOne(() => User)
  user: User;

  // The address the order ships to, recorded at checkout.
  @Column({ type: 'jsonb', nullable: true })
  shippingAddress?: ShippingAddress | null;

  // Provider-specific shipping service chosen at checkout (a Prodigi shippingMethod for Prodigi orders).
  @Column({ type: 'varchar', nullable: true })
  providerShippingMethod?: string | null;

  @Column({ nullable: true })
  trackingUrl?: string;

  // The shipment URL the customer has already been emailed about.
  @Column({ type: 'varchar', nullable: true })
  emailedTrackingUrl?: string | null;
}
