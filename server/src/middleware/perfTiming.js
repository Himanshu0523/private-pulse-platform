const perfTimingMiddleware = (req, res, next) => {
  const start = Date.now();
  req._perfDbTime = 0;

  res.on('finish', () => {
    const total = Date.now() - start;
    const db = req._perfDbTime || 0;
    const logic = total - db;
    // Log timing without sensitive params/body
    console.log(`[PERF] ${req.method} ${req.originalUrl} total=${total}ms db=${db}ms logic=${logic}ms`);
  });

  next();
};

module.exports = perfTimingMiddleware;
