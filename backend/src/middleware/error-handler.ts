import multer from "multer";
import { NextFunction, Request, Response } from "express";
import { UploadValidationError } from "./upload";

export const notFoundHandler = (_req: Request, res: Response) => {
  res.status(404).json({ message: "Route not found" });
};

export const errorHandler = (
  error: Error,
  _req: Request,
  res: Response,
  _next: NextFunction,
) => {
  if (error instanceof multer.MulterError) {
    if (error.code === "LIMIT_FILE_SIZE") {
      return res.status(413).json({
        message: "Attachment size must be 5 MB or less",
      });
    }

    return res.status(400).json({
      message: error.message,
    });
  }

  if (error instanceof UploadValidationError) {
    return res.status(error.statusCode).json({
      message: error.message,
    });
  }

  const statusCode = res.statusCode >= 400 ? res.statusCode : 500;

  res.status(statusCode).json({
    message: error.message || "Internal server error",
  });
};
