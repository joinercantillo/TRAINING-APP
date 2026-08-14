import type { NextFunction, Request, Response } from 'express';
import { ZodError, type ZodSchema } from 'zod';
import { ApiError } from '../utils/ApiError';

/**
 * Valida body, query y params de la petición contra el esquema.
 * El esquema puede tener la forma z.object({ body?, query?, params? }).
 */
export function validate(schema: ZodSchema) {
  return (req: Request, _res: Response, next: NextFunction) => {
    try {
      const result = schema.parse({
        body: req.body ?? {},
        query: req.query,
        params: req.params,
      });
      if (result && typeof result === 'object') {
        if ('body' in result) req.body = result.body;
        if ('query' in result) req.query = result.query;
        if ('params' in result) req.params = result.params;
      }
      next();
    } catch (err) {
      if (err instanceof ZodError) {
        const issues = err.issues.map((i) => ({
          field: i.path.join('.'),
          message: i.message,
        }));
        return next(ApiError.validation('Datos inválidos', issues));
      }
      next(err);
    }
  };
}
