import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },

    password: {
      type: String,
      required: true
    },

    preferences: {
      defaultSection: {
        type: String,
        enum: [
          "dashboard",
          "transactions",
          "budgets",
          "goals",
          "recurring",
          "analytics",
          "reports"
        ],
        default: "dashboard"
      },
      compactMode: {
        type: Boolean,
        default: false
      },
      theme: {
        type: String,
        enum: ["dark", "light"],
        default: "dark"
      }
    }
  },
  {
    timestamps: true
  }
);

const User = mongoose.model("User", userSchema);

export default User;
