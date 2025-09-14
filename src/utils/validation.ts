import { validate } from 'class-validator';
import { Request, Response, NextFunction } from 'express';

export const validateEntity = (entityClass: any) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    const entity = Object.assign(new entityClass(), req.body);
    
    const errors = await validate(entity);
    if (errors.length > 0) {
      const errorMessages = errors.map(error => 
        Object.values(error.constraints || {}).join(', ')
      ).join('; ');
      
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: errorMessages 
      });
    }
    
    next();
  };
};