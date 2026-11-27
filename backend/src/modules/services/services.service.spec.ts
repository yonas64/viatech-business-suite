import { BadRequestException } from '@nestjs/common';
import { Model, Types } from 'mongoose';
import { InventoryService } from '../inventory/inventory.service';
import { ProductDocument } from '../products/schemas/product.schema';
import { ServiceOrderDocument } from './schemas/service-order.schema';
import { ServicesService } from './services.service';

describe('ServicesService', () => {
  const productId = new Types.ObjectId();
  const variantId = new Types.ObjectId();
  const cashierId = new Types.ObjectId().toString();

  function createService(dependencies: {
    createServiceOrder: jest.Mock;
    removeStock: jest.Mock;
    addStock: jest.Mock;
  }) {
    const product = {
      _id: productId,
      name: 'Cleaning solution',
      active: true,
      variants: [{
        _id: variantId,
        sku: 'CLEAN-1',
        specification: '1 liter',
        quantity: 5,
        costPrice: 12,
      }],
    };
    const productModel = {
      findById: jest.fn().mockReturnValue({
        exec: jest.fn().mockResolvedValue(product),
      }),
    };
    return new ServicesService(
      productModel as unknown as Model<ProductDocument>,
      { create: dependencies.createServiceOrder } as unknown as Model<ServiceOrderDocument>,
      {
        removeStock: dependencies.removeStock,
        addStock: dependencies.addStock,
      } as unknown as InventoryService,
    );
  }

  it('records service income separately and deducts its materials from stock', async () => {
    const createServiceOrder = jest.fn().mockResolvedValue({ serviceReference: 'SRV-1' });
    const removeStock = jest.fn().mockResolvedValue(undefined);
    const addStock = jest.fn();
    const service = createService({ createServiceOrder, removeStock, addStock });

    await service.create({
      description: 'Equipment installation',
      serviceCharge: 100,
      materials: [{ productId: productId.toString(), variantId: variantId.toString(), quantity: 2 }],
    }, cashierId);

    expect(removeStock).toHaveBeenCalledWith(
      expect.objectContaining({
        productId: productId.toString(),
        variantId: variantId.toString(),
        quantity: 2,
      }),
      cashierId,
    );
    expect(createServiceOrder).toHaveBeenCalledWith(expect.objectContaining({
      serviceCharge: 100,
      materialCost: 24,
      paymentStatus: 'paid',
      materials: [expect.objectContaining({ sku: 'CLEAN-1', quantity: 2, costPrice: 12 })],
    }));
    expect(addStock).not.toHaveBeenCalled();
  });

  it('restores deducted materials if saving the service record fails', async () => {
    const createServiceOrder = jest.fn().mockRejectedValue(new Error('Database unavailable'));
    const removeStock = jest.fn().mockResolvedValue(undefined);
    const addStock = jest.fn().mockResolvedValue(undefined);
    const service = createService({ createServiceOrder, removeStock, addStock });

    await expect(service.create({
      description: 'Equipment installation',
      serviceCharge: 100,
      materials: [{ productId: productId.toString(), variantId: variantId.toString(), quantity: 1 }],
    }, cashierId)).rejects.toThrow('Database unavailable');

    expect(addStock).toHaveBeenCalledWith(
      expect.objectContaining({
        productId: productId.toString(),
        variantId: variantId.toString(),
        quantity: 1,
      }),
      cashierId,
    );
  });

  it('rejects invalid service charges before consuming stock', async () => {
    const removeStock = jest.fn();
    const service = createService({
      createServiceOrder: jest.fn(),
      removeStock,
      addStock: jest.fn(),
    });

    await expect(service.create({
      description: 'Equipment installation',
      serviceCharge: -1,
      materials: [],
    }, cashierId)).rejects.toBeInstanceOf(BadRequestException);
    expect(removeStock).not.toHaveBeenCalled();
  });
});
