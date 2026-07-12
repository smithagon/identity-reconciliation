import { Router, Request, Response, NextFunction } from 'express';
import { reconcileIdentity } from '../services/reconciliation';

export const identifyRouter = Router();

identifyRouter.post('/identify', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, phoneNumber } = req.body;

    const result = await reconcileIdentity({ email, phoneNumber });

    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
});
