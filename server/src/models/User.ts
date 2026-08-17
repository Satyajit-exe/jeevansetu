import { Schema, model, Document, Types } from "mongoose";
import { ROLES, LANGUAGES, Role, LanguageCode } from "@shared/constants";

export interface IUser extends Document {
  _id: Types.ObjectId;
  name: string;
  email: string;
  phone: string;
  passwordHash: string;
  role: Role;
  isActive: boolean;
  language: LanguageCode;
  refreshTokenHash?: string;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    phone: { type: String, required: true, trim: true, index: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ROLES, required: true, index: true },
    isActive: { type: Boolean, default: true },
    language: { type: String, enum: LANGUAGES, default: "en" },
    refreshTokenHash: { type: String, select: false },
  },
  { timestamps: true }
);

export const User = model<IUser>("User", userSchema);
