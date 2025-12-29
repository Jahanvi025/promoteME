import { NextFunction, Request, Response } from "express";
import expressAsyncHandler from "express-async-handler";
import { ValidationChain, check, validationResult } from "express-validator";
import createHttpError from "http-errors";

const validations = {
  token: [
    check("access_token")
      .exists()
      .notEmpty()
      .withMessage("Access token is required"),
  ],
  login: [
    check("email")
      .exists()
      .notEmpty()
      .withMessage("Email is required"),
    check("password")
      .exists()
      .notEmpty()
      .withMessage("Password is required"),
  ],
  code : [
    check("code")
      .exists()
      .notEmpty()
      .withMessage("Code is required"),
  ]
};

export const catchError = expressAsyncHandler(
  (req: Request, res: Response, next: NextFunction) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const data = { errors: errors.array() };
      throw createHttpError(400, {
        message: "Validation error!",
        data,
      });
    } else {
      next();
    }
  }
);

export const validate = (key: keyof typeof validations) => {
  const validationChain: ValidationChain[] = validations[key];
  return [...validationChain, catchError];
};
