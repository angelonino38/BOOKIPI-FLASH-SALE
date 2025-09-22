import { Request, Response, NextFunction } from "express";
import Joi from "joi";

export const validateRequest = (schema: Joi.ObjectSchema) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const { error } = schema.validate(req.body);

    if (error) {
      const response = {
        success: false,
        error: error.details[0].message,
      };
      res.status(400).json(response);
      return;
    }

    next();
  };
};

export const validateParams = (schema: Joi.ObjectSchema) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const { error } = schema.validate(req.params);

    if (error) {
      const response = {
        success: false,
        error: error.details[0].message,
      };
      res.status(400).json(response);
      return;
    }

    next();
  };
};

// Validation schemas
export const createUserSchema = Joi.object({
  email: Joi.string().email().required(),
  username: Joi.string().alphanum().min(3).max(30).required(),
});

export const purchaseRequestSchema = Joi.object({
  userId: Joi.string().uuid().required(),
  saleId: Joi.string().uuid().required(),
});

export const userIdSchema = Joi.object({
  userId: Joi.string().uuid().required(),
});

export const saleIdSchema = Joi.object({
  saleId: Joi.string().uuid().required(),
});

export const userEmailSchema = Joi.object({
  email: Joi.string().email().required(),
});

export const updateUserSchema = Joi.object({
  email: Joi.string().email().optional(),
  username: Joi.string().alphanum().min(3).max(30).optional(),
}).min(1);




