import express from 'express';
import cors from 'cors';
import { identifyRouter } from './routes/identify';
import { healthRouter } from './routes/health';
import { productsRouter } from './routes/products';
import { errorHandler } from './middleware/errorHandler';

export const app = express();

app.use(cors());
app.use(express.json());

// Register routes
app.use('/', identifyRouter);
app.use('/', healthRouter);
app.use('/', productsRouter);

// Register custom error handler
app.use(errorHandler);

const PORT = process.env.PORT || 3000;

if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    console.log(`[CHRONAL TRANSCEIVER ACTIVE] Server running on port ${PORT}`);
  });
}
