import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { randomUUID } from 'node:crypto';
import { Model, Types } from 'mongoose';
import { InventoryService } from '../inventory/inventory.service';
import {
  formatVariantSpecification,
  Product,
  ProductDocument,
} from '../products/schemas/product.schema';
import { CreateServiceOrderDto } from './dto/create-service-order.dto';
import { ServiceOrder, ServiceOrderDocument } from './schemas/service-order.schema';

@Injectable()
export class ServicesService {
  constructor(
    @InjectModel(Product.name)
    private readonly productModel: Model<ProductDocument>,
    @InjectModel(ServiceOrder.name)
    private readonly serviceOrderModel: Model<ServiceOrderDocument>,
    private readonly inventoryService: InventoryService,
  ) {}

  async create(dto: CreateServiceOrderDto, cashierId: string) {
    const description = dto.description?.trim();
    if (!description) {
      throw new BadRequestException('A service description is required');
    }
    if (!Number.isFinite(dto.serviceCharge) || dto.serviceCharge < 0) {
      throw new BadRequestException('Service charge must be a finite non-negative amount');
    }
    if (!Array.isArray(dto.materials)) {
      throw new BadRequestException('Service materials must be an array');
    }
    if (!Types.ObjectId.isValid(cashierId)) {
      throw new BadRequestException('Authenticated user ID is invalid');
    }

    const materials: {
      product: Types.ObjectId;
      productName: string;
      variantId: string;
      variantName: string;
      sku: string;
      quantity: number;
      costPrice: number;
    }[] = [];

    for (const material of dto.materials) {
      if (!Types.ObjectId.isValid(material.productId)) {
        throw new NotFoundException('Product not found');
      }
      if (!Types.ObjectId.isValid(material.variantId)) {
        throw new NotFoundException('Product variant not found');
      }
      if (!Number.isFinite(material.quantity) || material.quantity <= 0) {
        throw new BadRequestException('Material quantity must be greater than zero');
      }

      const product = await this.productModel.findById(material.productId).exec();
      if (!product || !product.active) {
        throw new NotFoundException(`Product ${material.productId} not found`);
      }
      const variant = product.variants.find(
        (item) => item._id?.toString() === material.variantId,
      );
      if (!variant) {
        throw new NotFoundException(`Variant ${material.variantId} not found`);
      }
      if (variant.quantity < material.quantity) {
        throw new BadRequestException(
          `Insufficient stock for ${product.name} ${formatVariantSpecification(variant)}. Available: ${variant.quantity}`,
        );
      }

      materials.push({
        product: product._id,
        productName: product.name,
        variantId: variant._id?.toString() ?? material.variantId,
        variantName: formatVariantSpecification(variant),
        sku: variant.sku,
        quantity: material.quantity,
        costPrice: variant.costPrice,
      });
    }

    const materialCost = this.roundCurrency(
      materials.reduce((sum, item) => sum + item.quantity * item.costPrice, 0),
    );
    const serviceReference = `SRV-${Date.now()}-${randomUUID().slice(0, 8).toUpperCase()}`;
    const deductedMaterials: typeof materials = [];

    try {
      for (const material of materials) {
        await this.inventoryService.removeStock(
          {
            productId: material.product.toString(),
            variantId: material.variantId,
            quantity: material.quantity,
            reason: `Service ${serviceReference}: ${description}`,
          },
          cashierId,
        );
        deductedMaterials.push(material);
      }

      return await this.serviceOrderModel.create({
        cashier: new Types.ObjectId(cashierId),
        serviceReference,
        serviceDate: new Date(),
        description,
        serviceCharge: this.roundCurrency(dto.serviceCharge),
        materials,
        materialCost,
        paymentStatus: 'paid',
      });
    } catch (error) {
      for (const material of deductedMaterials.reverse()) {
        await this.inventoryService.addStock(
          {
            productId: material.product.toString(),
            variantId: material.variantId,
            quantity: material.quantity,
            reason: `Rollback service ${serviceReference}`,
          },
          cashierId,
        );
      }
      throw error;
    }
  }

  async findAll() {
    return this.serviceOrderModel
      .find()
      .populate('cashier', 'name username')
      .sort({ serviceDate: -1 })
      .exec();
  }

  private roundCurrency(value: number) {
    return Math.round((value + Number.EPSILON) * 100) / 100;
  }
}
