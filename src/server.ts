import express from 'express';
import cors from 'cors';
import { identifyRouter } from './routes/identify';
import { errorHandler } from './middleware/errorHandler';

export const app = express();

app.use(cors());
app.use(express.json());

// Register identify routes
app.use('/', identifyRouter);

// Register custom error handler
app.use(errorHandler);

const PORT = process.env.PORT || 3000;

if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    console.log(`[CHRONAL TRANSCEIVER ACTIVE] Server running on port ${PORT}`);
  });
}
