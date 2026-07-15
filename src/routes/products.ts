import { Router, Request, Response, NextFunction } from 'express';
import { prisma } from '../prisma';

export const productsRouter = Router();

// GET /products - List all products
productsRouter.get('/products', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const products = await prisma.product.findMany({
      orderBy: { createdAt: 'desc' }
    });
    res.json(products);
  } catch (error) {
    next(error);
  }
});

// GET /products/search - Search products by keyword
productsRouter.get('/products/search', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { q } = req.query;

    if (!q || typeof q !== 'string') {
      res.status(400).json({ error: "Query parameter 'q' is required for search" });
      return;
    }

    const products = await prisma.product.findMany({
      where: {
        OR: [
          { name: { contains: q } },
          { description: { contains: q } },
          { sku: { contains: q } },
          { category: { contains: q } }
        ]
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json(products);
  } catch (error) {
    next(error);
  }
});

// POST /products - Create a new product
productsRouter.post('/products', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { name, description, price, sku, category, stock } = req.body;

    // Simple validation for version 1.0
    if (!name || price === undefined || !sku || !category) {
      res.status(400).json({ error: 'Missing required fields: name, price, sku, category' });
      return;
    }

    const product = await prisma.product.create({
      data: {
        name,
        description,
        price: Number(price),
        sku,
        category,
        stock: stock !== undefined ? Number(stock) : 0
      }
    });

    res.status(201).json(product);
  } catch (error: any) {
    if (error.code === 'P2002') {
      res.status(409).json({ error: `Product with SKU '${req.body.sku}' already exists` });
      return;
    }
    next(error);
  }
});
