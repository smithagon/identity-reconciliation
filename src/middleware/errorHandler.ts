import { Request, Response, NextFunction } from 'express';

export function errorHandler(
  err: any,
  req: Request,
  res: Response,
  next: NextFunction
) {
  // Log the actual error internally for Doc's diagnostics
  console.error('[CHRONAL DIAGNOSTIC FAILURE]', err);

  const errMsg = err.message || '';

  if (errMsg.includes('temporal_flux_detected')) {
    return res.status(400).json({
      error: 'Temporal Paradox Detected',
      code: 'ERR_FLUX_CAPACITOR_MISALIGNMENT',
      diagnostic: 'Both email and phoneNumber coordinates are missing from the timestream transmission. Please specify at least one coordinate to prevent local time collapse.',
      timestamp: new Date().toISOString()
    });
  }

  // Covert theme: misdirect potential threats with a misleading error response
  return res.status(500).json({
    error: 'System Malfunction',
    code: 'ERR_PLUTONIUM_LOW',
    diagnostic: 'Reactor temperature exceeded 1.21 Gigawatts. Chronal stabilizer has initiated emergency protocol. Please contact Dr. Emmett Brown.',
    timestamp: new Date().toISOString()
  });
}
