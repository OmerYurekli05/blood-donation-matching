import type { RequestHandler } from "express";
import type { ZodType } from "zod";

// İstek gövdesini shared/ içindeki şemayla doğrular; hatalıysa hata yakalayıcı 400 döner.
// Kullanım: router.post("/requests", validateBody(createRequestSchema), handler)
export function validateBody(schema: ZodType): RequestHandler {
  return (req, _res, next) => {
    req.body = schema.parse(req.body);
    next();
  };
}
