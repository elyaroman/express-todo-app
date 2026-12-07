
export function authenticateToken(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      error: "Требуется токен авторизации"
    });
  }

  const token = authHeader.slice(7);
  const expectedToken = process.env.API_TOKEN;

  if (!expectedToken || token !== expectedToken) {
    return res.status(401).json({
      error: "Неверный токен"
    });
  }

  next();
}
