import argon2 from "argon2";
import { Request, Response } from "express";
import { prisma } from "../lib/prisma";
import { PASSWORD_MAX_LENGTH, USERNAME_MAX_LENGTH } from "../lib/validation";

const normalizeInput = (value?: string) => {
  const trimmedValue = value?.trim();
  return trimmedValue ? trimmedValue : null;
};

export const signIn = async (
  req: Request<
    Record<string, never>,
    unknown,
    { username?: string; password?: string }
  >,
  res: Response,
) => {
  try {
    const username = normalizeInput(req.body.username);
    const password = normalizeInput(req.body.password);

    if (!username || !password) {
      return res.status(400).json({
        message: "username and password are required and cannot be blank",
      });
    }

    if (username.length > USERNAME_MAX_LENGTH) {
      return res.status(400).json({
        message: `username must be ${USERNAME_MAX_LENGTH} characters or fewer`,
      });
    }

    if (password.length > PASSWORD_MAX_LENGTH) {
      return res.status(400).json({
        message: `password must be ${PASSWORD_MAX_LENGTH} characters or fewer`,
      });
    }

    const user = await prisma.user.findUnique({
      where: {
        username,
      },
      select: {
        id: true,
        username: true,
        displayName: true,
        passwordHash: true,
        role: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) {
      return res.status(401).json({
        message: "Invalid username or password",
      });
    }

    const isPasswordValid = await argon2.verify(user.passwordHash, password);

    if (!isPasswordValid) {
      return res.status(401).json({
        message: "Invalid username or password",
      });
    }

    return res.status(200).json({
      user: {
        id: user.id,
        username: user.username,
        displayName: user.displayName,
        role: user.role,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      },
    });
  } catch (error) {
    console.error("Failed to sign in", error);
    return res.status(500).json({
      message: "Failed to sign in",
    });
  }
};
