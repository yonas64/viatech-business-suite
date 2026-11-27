import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type ServiceOrderDocument = HydratedDocument<ServiceOrder>;

@Schema({ _id: false })
export class ServiceMaterial {
  @Prop({ type: Types.ObjectId, ref: 'Product', required: true })
  product: Types.ObjectId;

  @Prop({ required: true, trim: true })
  productName: string;

  @Prop({ required: true, trim: true })
  variantId: string;

  @Prop({ required: true, trim: true })
  variantName: string;

  @Prop({ required: true, trim: true })
  sku: string;

  @Prop({ required: true, min: 0 })
  quantity: number;

  @Prop({ required: true, min: 0 })
  costPrice: number;
}

const ServiceMaterialSchema = SchemaFactory.createForClass(ServiceMaterial);

@Schema({ timestamps: true })
export class ServiceOrder {
  declare createdAt: Date;
  declare updatedAt: Date;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  cashier: Types.ObjectId;

  @Prop({ required: true, unique: true, trim: true, index: true })
  serviceReference: string;

  @Prop({ required: true, default: Date.now, index: true })
  serviceDate: Date;

  @Prop({ required: true, trim: true })
  description: string;

  @Prop({ required: true, min: 0 })
  serviceCharge: number;

  @Prop({ type: [ServiceMaterialSchema], default: [] })
  materials: ServiceMaterial[];

  @Prop({ required: true, min: 0 })
  materialCost: number;

  @Prop({ required: true, enum: ['paid'], default: 'paid' })
  paymentStatus: 'paid';
}

export const ServiceOrderSchema = SchemaFactory.createForClass(ServiceOrder);
