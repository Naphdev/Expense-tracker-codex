import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import { DEFAULT_ACCOUNTS } from "../config/constants.js";
import { loadEnv } from "../config/env.js";
import { Account } from "../models/Account.js";
import { User, type UserDocument } from "../models/User.js";
import { AppError } from "../utils/AppError.js";

export function publicUser(user: UserDocument) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    preferredLanguage: user.preferredLanguage,
    preferredTheme: user.preferredTheme,
    currency: user.currency,
    timezone: user.timezone,
  };
}

export async function registerUser(input: {
  name: string;
  email: string;
  password: string;
  preferredLanguage?: "th" | "en";
}) {
  const existing = await User.findOne({ email: input.email.toLowerCase() });
  if (existing) throw new AppError("Email already registered", 409);
  const passwordHash = await bcrypt.hash(input.password, 12);
  const recoveryCode = crypto.randomBytes(16).toString("hex").toUpperCase().match(/.{1,4}/g)!.join("-");
  const user = await User.create({
    name: input.name,
    email: input.email.toLowerCase(),
    passwordHash,
    preferredLanguage: input.preferredLanguage ?? "en",
    recoveryCodeHash: crypto.createHash("sha256").update(recoveryCode.replaceAll("-", "")).digest("hex"),
  });
  await Account.insertMany(
    DEFAULT_ACCOUNTS.map((account) => ({
      userId: user._id,
      name: account.name,
      accountType: account.accountType,
      balanceMinor: 0,
      currency: "THB",
    })),
  );
  return { user: publicUser(user), recoveryCode };
}

export async function loginUser(email: string, password: string) {
  const user = await User.findOne({ email: email.toLowerCase() }).select("+passwordHash");
  if (!user) throw new AppError("Invalid email or password", 401);
  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) throw new AppError("Invalid email or password", 401);
  return publicUser(user);
}

export async function resetPassword(email: string, recoveryCode: string, password: string) {
  const normalizedCode = recoveryCode.replace(/[^a-f\d]/gi, "").toUpperCase();
  const hash = crypto.createHash("sha256").update(normalizedCode).digest("hex");
  const user = await User.findOne({ email: email.toLowerCase(), recoveryCodeHash: hash }).select("+recoveryCodeHash +passwordHash");
  if (!user) throw new AppError("Email or recovery code is incorrect", 400);
  user.passwordHash = await bcrypt.hash(password, 12);
  const nextCode = crypto.randomBytes(16).toString("hex").toUpperCase().match(/.{1,4}/g)!.join("-");
  user.recoveryCodeHash = crypto.createHash("sha256").update(nextCode.replaceAll("-", "")).digest("hex");
  await user.save();
  return { user: publicUser(user), recoveryCode: nextCode };
}
