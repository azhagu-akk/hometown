import { ApiError } from '../utils/ApiError.js';

export const validate = (schemas = {}) => (req, _res, next) => {
  try {
    const errors = [];

    if (schemas.params) {
      const result = schemas.params.safeParse(req.params);
      if (!result.success) {
        errors.push(...formatIssues(result.error.issues, 'params'));
      } else {
        Object.assign(req.params, result.data);
      }
    }

    if (schemas.query) {
      const result = schemas.query.safeParse(req.query);
      if (!result.success) {
        errors.push(...formatIssues(result.error.issues, 'query'));
      } else {
        req.validatedQuery = result.data;
      }
    }

    if (schemas.body) {
      const result = schemas.body.safeParse(req.body);
      if (!result.success) {
        errors.push(...formatIssues(result.error.issues, 'body'));
      } else {
        req.body = result.data;
      }
    }

    if (errors.length > 0) {
      return next(ApiError.badRequest('Validation failed', errors));
    }

    return next();
  } catch (err) {
    return next(err);
  }
};

function formatIssues(issues, location) {
  return issues.map((issue) => ({
    location,
    field: issue.path.join('.'),
    message: issue.message,
  }));
}
