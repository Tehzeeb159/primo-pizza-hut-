import mongoose from 'mongoose';
import { ROLES } from '../lib/constants.js';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    username: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 40 },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ROLES, required: true },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

userSchema.methods.toSafe = function () {
  return { id: this._id, name: this.name, username: this.username, role: this.role, active: this.active };
};

export default mongoose.model('User', userSchema);
