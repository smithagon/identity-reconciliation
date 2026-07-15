import request from 'supertest';
import { app } from '../server';
import { prisma } from '../prisma';

describe('Product Catalogue API - v1.0.0 Tests', () => {
  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    // Clear products to ensure clean database state for tests
    await prisma.product.deleteMany();
  });

  afterAll(async () => {
    await prisma.product.deleteMany();
    await prisma.$disconnect();
  });

  beforeEach(async () => {
    await prisma.product.deleteMany();
  });

  test('GET /health - should return status UP and version 1.0.0', async () => {
    const response = await request(app).get('/health');
    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('status', 'UP');
    expect(response.body).toHaveProperty('version', '1.0.0');
    expect(response.body).toHaveProperty('timestamp');
  });

  test('GET /products - should return empty list initially', async () => {
    const response = await request(app).get('/products');
    expect(response.status).toBe(200);
    expect(response.body).toEqual([]);
  });

  test('POST /products - should create a new product successfully', async () => {
    const response = await request(app)
      .post('/products')
      .send({
        name: 'Delorean Time Machine',
        description: 'Outatime flux capacitor edition',
        price: 120000.5,
        sku: 'OUTATIME-1985',
        category: 'Vehicles',
        stock: 1
      });

    expect(response.status).toBe(201);
    expect(response.body).toHaveProperty('id');
    expect(response.body.name).toBe('Delorean Time Machine');
    expect(response.body.sku).toBe('OUTATIME-1985');
    expect(response.body.price).toBe(120000.5);
    expect(response.body.stock).toBe(1);

    // Verify it is in the database
    const dbProduct = await prisma.product.findUnique({
      where: { sku: 'OUTATIME-1985' }
    });
    expect(dbProduct).toBeDefined();
    expect(dbProduct?.name).toBe('Delorean Time Machine');
  });

  test('POST /products - should return 400 for missing fields', async () => {
    const response = await request(app)
      .post('/products')
      .send({
        name: 'Incomplete Product'
      });

    expect(response.status).toBe(400);
    expect(response.body).toHaveProperty('error');
  });

  test('POST /products - should return 409 for duplicate SKU', async () => {
    // Create first product
    await request(app)
      .post('/products')
      .send({
        name: 'Product 1',
        price: 10,
        sku: 'DUPLICATE-SKU',
        category: 'Test'
      });

    // Try creating second product with same SKU
    const response = await request(app)
      .post('/products')
      .send({
        name: 'Product 2',
        price: 15,
        sku: 'DUPLICATE-SKU',
        category: 'Test'
      });

    expect(response.status).toBe(409);
    expect(response.body).toHaveProperty('error');
  });
});
