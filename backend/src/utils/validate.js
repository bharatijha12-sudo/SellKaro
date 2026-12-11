function validate(schema, source = "body") {
  return (req, res, next) => {
    const rawInput = source === "query" ? req.query : req.body;
    const result = schema.safeParse(rawInput ?? {});
    if (!result.success) {
      return next(result.error);
    }

    if (source === "query") {
      req.validatedQuery = result.data;
    } else {
      req.body = result.data;
    }
    return next();
  };
}

module.exports = { validate };
