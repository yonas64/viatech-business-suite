import { BadRequestException } from '@nestjs/common';
import { Types } from 'mongoose';
import { ReportsService } from './reports.service';

describe('ReportsService', () => {
  const productId = new Types.ObjectId();

  it('builds an all-time summary without date filters', async () => {
    const sale = {
      _id: new Types.ObjectId(),
      saleReference: 'SALE-1',
      saleDate: new Date('2025-01-01T00:00:00.000Z'),
      createdAt: new Date('2025-01-01T00:00:00.000Z'),
      paymentStatus: 'paid',
      items: [{
        product: productId,
        productName: 'Product',
        quantity: 2,
        subtotal: 20,
        vat: 3,
        total: 23,
        costPrice: 5,
      }],
    };
    const saleQuery = {
      sort: jest.fn().mockReturnThis(),
      exec: jest.fn().mockResolvedValue([sale]),
    };
    const productQuery = {
      populate: jest.fn().mockReturnThis(),
      exec: jest.fn().mockResolvedValue([]),
    };
    const movementQuery = {
      populate: jest.fn().mockReturnThis(),
      sort: jest.fn().mockReturnThis(),
      limit: jest.fn().mockReturnThis(),
      exec: jest.fn().mockResolvedValue([]),
    };
    const serviceOrderQuery = {
      exec: jest.fn().mockResolvedValue([{ serviceCharge: 100, materialCost: 8 }]),
    };
    const productModel = { find: jest.fn().mockReturnValue(productQuery) };
    const saleModel = { find: jest.fn().mockReturnValue(saleQuery) };
    const serviceOrderModel = { find: jest.fn().mockReturnValue(serviceOrderQuery) };
    const expenseModel = { aggregate: jest.fn().mockResolvedValue([{ amount: 4, count: 1 }]) };
    const movementModel = { find: jest.fn().mockReturnValue(movementQuery) };
    const service = new ReportsService(
      productModel as never,
      saleModel as never,
      serviceOrderModel as never,
      expenseModel as never,
      movementModel as never,
    );

    const report = await service.getSummary({});

    expect(saleModel.find).toHaveBeenCalledWith({});
    expect(expenseModel.aggregate).toHaveBeenCalledWith([
      { $match: {} },
      { $group: { _id: null, amount: { $sum: '$amount' }, count: { $sum: 1 } } },
    ]);
    expect(movementModel.find).toHaveBeenCalledWith({});
    expect(serviceOrderModel.find).toHaveBeenCalledWith({});
    expect(report).toMatchObject({
      period: { from: null, to: null },
      salesCount: 1,
      total: 23,
      serviceRevenue: 100,
      serviceMaterialCost: 8,
      estimatedProfit: 98,
    });
  });

  it('still requires both dates when a bounded summary is requested', async () => {
    const service = new ReportsService(
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
    );

    await expect(service.getSummary({ from: '2025-01-01' })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });
});
