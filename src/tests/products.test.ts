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

  test('GET /products/search - should return matching products for query', async () => {
    // Insert test products
    await prisma.product.createMany({
      data: [
        { name: 'Flux Capacitor', price: 99.9, sku: 'FLUX-101', category: 'Gadgets', stock: 10 },
        { name: 'Hoverboard', price: 299.9, sku: 'HOVER-202', category: 'Toys', stock: 5 },
        { name: 'Mr. Fusion', price: 399.9, sku: 'FUSION-303', category: 'Gadgets', stock: 2 }
      ]
    });

    // Search by name "Flux"
    const res1 = await request(app).get('/products/search?q=Flux');
    expect(res1.status).toBe(200);
    expect(res1.body).toHaveLength(1);
    expect(res1.body[0].name).toBe('Flux Capacitor');

    // Search by category "Gadgets"
    const res2 = await request(app).get('/products/search?q=Gadgets');
    expect(res2.status).toBe(200);
    expect(res2.body).toHaveLength(2);

    // Search with query not matching anything
    const res3 = await request(app).get('/products/search?q=Plutonium');
    expect(res3.status).toBe(200);
    expect(res3.body).toHaveLength(0);
  });

  test('GET /products/search - should return 400 if q and category are missing', async () => {
    const response = await request(app).get('/products/search');
    expect(response.status).toBe(400);
    expect(response.body).toHaveProperty('error');
  });

  test('GET /products/search - should support advanced filters (category, minPrice, maxPrice)', async () => {
    await prisma.product.createMany({
      data: [
        { name: 'Flux Capacitor', price: 100, sku: 'FLUX-101', category: 'Gadgets', stock: 10 },
        { name: 'Hoverboard', price: 300, sku: 'HOVER-202', category: 'Toys', stock: 5 },
        { name: 'Mr. Fusion', price: 400, sku: 'FUSION-303', category: 'Gadgets', stock: 2 }
      ]
    });

    // Filter by category + price
    const res = await request(app).get('/products/search?category=Gadgets&minPrice=150&maxPrice=450');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].name).toBe('Mr. Fusion');
  });

  test('GET /products/search - should support sorting and pagination', async () => {
    await prisma.product.createMany({
      data: [
        { name: 'Product A', price: 10, sku: 'A', category: 'Test' },
        { name: 'Product B', price: 20, sku: 'B', category: 'Test' },
        { name: 'Product C', price: 30, sku: 'C', category: 'Test' }
      ]
    });

    // Sort by price desc, limit 2
    const res = await request(app).get('/products/search?category=Test&sortBy=price&sortOrder=desc&limit=2');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
    expect(res.body[0].sku).toBe('C');
    expect(res.body[1].sku).toBe('B');

    // Offset 1
    const resOffset = await request(app).get('/products/search?category=Test&sortBy=price&sortOrder=desc&limit=2&offset=1');
    expect(resOffset.status).toBe(200);
    expect(resOffset.body).toHaveLength(2);
    expect(resOffset.body[0].sku).toBe('B');
    expect(resOffset.body[1].sku).toBe('A');
  });

  test('GET /products/search - should return 400 validation errors for bad input', async () => {
    // Bad minPrice/maxPrice
    const res1 = await request(app).get('/products/search?q=test&minPrice=-10');
    expect(res1.status).toBe(400);
    expect(res1.body).toHaveProperty('errors');
    expect(res1.body.errors[0]).toContain('minPrice');

    // minPrice > maxPrice
    const res2 = await request(app).get('/products/search?q=test&minPrice=50&maxPrice=10');
    expect(res2.status).toBe(400);
    expect(res2.body.errors[0]).toContain('cannot be greater than');

    // Invalid sortBy
    const res3 = await request(app).get('/products/search?q=test&sortBy=invalidField');
    expect(res3.status).toBe(400);
    expect(res3.body.errors[0]).toContain('sortBy');
  });
});
