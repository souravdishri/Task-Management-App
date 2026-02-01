// src/models/user.model.js
// MongoDB automatically generate user's id in bson format

import mongoose, { Schema } from "mongoose";
import jwt from "jsonwebtoken"
import bcrypt from "bcrypt"

const userSchema = new Schema(
    {
        // -----------------------
        // Identity
        // -----------------------
        fullName: {
            type: String,
            required: true,
            trim: true,
            index: true
        },

        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
            index: true
        },

        username: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
            index: true     //To make any field searchable (in optimize way) to search in DB
        },

        // -----------------------
        // Authentication
        // -----------------------
        password: {
            type: String,
            required: [true, 'Password is required'],
            select: false   // NEVER return password field by default in queries
        },

        refreshToken: {
            type: String,
            select: false   // NEVER return refreshToken field by default in queries
        },

        passwordChangedAt: {
            type: Date
        },

        // -----------------------
        // Authorship & Ownership
        // -----------------------
        role: {
            type: String,
            enum: ["admin", "manager", "user"],
            default: "user"
        },

        // -----------------------
        // Profile
        // -----------------------
        avatar: {
            url: String,
            public_id: String
        },

        bio: {
            type: String,
            maxlength: 160
        },

        // -----------------------
        // Preference (Frontend-heavy usage) Status
        // -----------------------
        preferences: {
            theme: {
                type: String,
                enum: ["light", "dark", "system"],
                default: "system",
            },
            language: {
                type: String,
                default: "en",
            },
        },

        // -----------------------
        // Account state
        // -----------------------
        isActive: {
            type: Boolean,
            default: true,
        },

        isEmailVerified: {
            type: Boolean,
            default: false,
        },

        lastLoginAt: Date,

        // -----------------------
        // Security (enterprise-level)
        // -----------------------
        failedLoginAttempts: {
            type: Number,
            default: 0,
        },

        lockUntil: Date,
    },
    {
        timestamps: true,
    }
);

// mongoose hooks (🔐 Password Hashing (Middleware))
userSchema.pre("save", async function (next) {
    if (!this.isModified("password")) return next();

    this.password = await bcrypt.hash(this.password, 10)
    this.passwordChangedAt = new Date() - 1000; //Set password changed at 1 sec before (prevents token race condition)
    next()
})

// 🔑 Instance Methods (Auth Logic)
// Return True/False
userSchema.methods.isPasswordCorrect = async function (password) {
    return await bcrypt.compare(password, this.password)
}

userSchema.methods.generateAccessToken = function () {
    return jwt.sign(
        {
            _id: this._id,
            role: this.role,
            username: this.username,
        },
        process.env.ACCESS_TOKEN_SECRET,
        {
            expiresIn: process.env.ACCESS_TOKEN_EXPIRY
        }
    )
}

userSchema.methods.generateRefreshToken = function () {
    return jwt.sign(
        {
            _id: this._id,

        },
        process.env.REFRESH_TOKEN_SECRET,
        {
            expiresIn: process.env.REFRESH_TOKEN_EXPIRY
        }
    )
}

// 🧠 Security Helper (Account Lock)
// prevent brute-force attacks
userSchema.methods.isLocked = function () {
    return !!(this.lockUntil && this.lockUntil > Date.now());
};

// Indexes for performance optimization
userSchema.index({ email: 1 });
userSchema.index({ username: 1 });

export const User = mongoose.model("User", userSchema)

