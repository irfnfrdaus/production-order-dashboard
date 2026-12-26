import { ValidationError } from './errors.js';

/** Validates input against a Zod schema, reporting every invalid field at once. */
export function parse(schema, input) {
  const result = schema.safeParse(input);
  if (result.success) return result.data;

  throw new ValidationError(
    result.error.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    })),
  );
}
