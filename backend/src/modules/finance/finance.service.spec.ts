import { Model } from 'mongoose';
import { ProductDocument } from '../products/schemas/product.schema';
import { SaleDocument } from '../sales/schemas/sale.schema';
import { ServiceOrderDocument } from '../services/schemas/service-order.schema';
import { ExpenseDocument } from './schemas/expense.schema';
import { FinanceService } from './finance.service';

describe('FinanceService', () => {
  it('includes paid service income and material cost in profit, separately from sales', async () => {
    const productModel = {
      find: jest.fn().mockReturnValue({ exec: jest.fn().mockResolvedValue([]) }),
    };
    const saleModel = {
      find: jest.fn().mockReturnValue({
        exec: jest.fn().mockResolvedValue([{
          subtotal: 100,
          vat: 15,
          total: 115,
          paymentStatus: 'paid',
          items: [{ costPrice: 40, quantity: 1 }],
        }]),
      }),
    };
    const serviceOrderModel = {
      find: jest.fn().mockReturnValue({
        exec: jest.fn().mockResolvedValue([{ serviceCharge: 80, materialCost: 20 }]),
      }),
    };
    const expenseModel = {
      aggregate: jest.fn().mockResolvedValue([{ expenses: 10, count: 1 }]),
    };
    const service = new FinanceService(
      productModel as unknown as Model<ProductDocument>,
      saleModel as unknown as Model<SaleDocument>,
      serviceOrderModel as unknown as Model<ServiceOrderDocument>,
      expenseModel as unknown as Model<ExpenseDocument>,
    );

    const summary = await service.getSummary();

    expect(summary).toMatchObject({
      totalSales: 115,
      serviceRevenue: 80,
      serviceMaterialCost: 20,
      serviceCount: 1,
      totalCollected: 195,
      grossProfit: 120,
      estimatedProfit: 110,
    });
  });
});
