// Checks a request against zod schemas and puts the cleaned values in
// req.valid.body / req.valid.query. Express 5 makes req.query read-only,
// which is why the parsed values live on req.valid instead.

// Returns { data } or { error } where error is the 400 response body.
export const check = (schema, input) => {
  const result = schema.safeParse(input ?? {});
  if (result.success) return { data: result.data };
  const issues = result.error.issues;
  return {
    error: {
      message: issues[0].message,
      errors: issues.map((issue) => ({ field: issue.path.join('.'), message: issue.message }))
    }
  };
};

export const validate = ({ body, query } = {}) => (req, res, next) => {
  req.valid = {};
  for (const [part, schema] of Object.entries({ query, body })) {
    if (!schema) continue;
    const { data, error } = check(schema, req[part]);
    if (error) return res.status(400).json(error);
    req.valid[part] = data;
  }
  next();
};
