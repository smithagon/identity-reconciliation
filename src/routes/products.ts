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

// GET /products/search - Search products with advanced filters and query parameters
productsRouter.get('/products/search', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { q, category, minPrice, maxPrice, sortBy, sortOrder, limit, offset } = req.query;

    // Validation
    const errors: string[] = [];

    // At least one filter must be present
    if (!q && !category) {
      res.status(400).json({ error: "At least one of query parameters 'q' or 'category' is required for search" });
      return;
    }

    let parsedMinPrice: number | undefined;
    if (minPrice !== undefined) {
      parsedMinPrice = Number(minPrice);
      if (isNaN(parsedMinPrice) || parsedMinPrice < 0) {
        errors.push("'minPrice' must be a non-negative number");
      }
    }

    let parsedMaxPrice: number | undefined;
    if (maxPrice !== undefined) {
      parsedMaxPrice = Number(maxPrice);
      if (isNaN(parsedMaxPrice) || parsedMaxPrice < 0) {
        errors.push("'maxPrice' must be a non-negative number");
      }
    }

    if (parsedMinPrice !== undefined && parsedMaxPrice !== undefined && parsedMinPrice > parsedMaxPrice) {
      errors.push("'minPrice' cannot be greater than 'maxPrice'");
    }

    let parsedLimit = 10;
    if (limit !== undefined) {
      parsedLimit = Number(limit);
      if (isNaN(parsedLimit) || parsedLimit <= 0 || !Number.isInteger(parsedLimit)) {
        errors.push("'limit' must be a positive integer");
      }
    }

    let parsedOffset = 0;
    if (offset !== undefined) {
      parsedOffset = Number(offset);
      if (isNaN(parsedOffset) || parsedOffset < 0 || !Number.isInteger(parsedOffset)) {
        errors.push("'offset' must be a non-negative integer");
      }
    }

    const validSortFields = ['name', 'price', 'stock', 'createdAt'];
    let parsedSortBy = 'createdAt';
    if (sortBy !== undefined) {
      if (typeof sortBy !== 'string' || !validSortFields.includes(sortBy)) {
        errors.push(`'sortBy' must be one of: ${validSortFields.join(', ')}`);
      } else {
        parsedSortBy = sortBy;
      }
    }

    let parsedSortOrder: 'asc' | 'desc' = 'desc';
    if (sortOrder !== undefined) {
      if (sortOrder !== 'asc' && sortOrder !== 'desc') {
        errors.push("'sortOrder' must be either 'asc' or 'desc'");
      } else {
        parsedSortOrder = sortOrder;
      }
    }

    if (errors.length > 0) {
      res.status(400).json({ errors });
      return;
    }

    // Build query conditions
    const whereConditions: any = {};

    if (q && typeof q === 'string') {
      whereConditions.OR = [
        { name: { contains: q } },
        { description: { contains: q } },
        { sku: { contains: q } },
        { category: { contains: q } }
      ];
    }

    if (category && typeof category === 'string') {
      whereConditions.category = category;
    }

    if (parsedMinPrice !== undefined || parsedMaxPrice !== undefined) {
      whereConditions.price = {};
      if (parsedMinPrice !== undefined) {
        whereConditions.price.gte = parsedMinPrice;
      }
      if (parsedMaxPrice !== undefined) {
        whereConditions.price.lte = parsedMaxPrice;
      }
    }

    const products = await prisma.product.findMany({
      where: whereConditions,
      orderBy: { [parsedSortBy]: parsedSortOrder },
      take: parsedLimit,
      skip: parsedOffset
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
