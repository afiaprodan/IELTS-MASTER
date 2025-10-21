class HttpError extends Error {
  statusCode;
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
  }

  static errorHandler = (err, req, res, next) => {
    if (err) {
      if (err instanceof HttpError) {
        return res.status(err.statusCode || 400).send({ message: err.message });
      } else {
        return res.status(500).send({
          message: `${err.message}`,
        });
      }
    }
    next();
  };
}

module.exports = HttpError;
