import { NextFunction, Request, Response } from "express";

const errorHandler = (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const response = {
    success: false,
    error_code: (err?.status || 500) as number,
    message: (err?.message || "Something went wrong!") as string,
    data: err?.data || {},
  };

  res.status(response.error_code).send(response);
  return next();
};

export default errorHandler;
