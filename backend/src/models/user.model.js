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

        passwordChangedAt: {
            type: Date
        },

        // -----------------------
        // Security (enterprise-level)
        // -----------------------
        failedLoginAttempts: {
            type: Number,
            default: 0,
        },

        lockUntil: Date,

        refreshToken: {
            type: String,
            select: false   // NEVER return refreshToken field by default in queries
        },

        // 📧 Email verification & reset flows
        isEmailVerified: {
            type: Boolean,
            default: false,
        },
        emailVerificationToken: String,
        emailVerificationExpires: Date,
        passwordResetToken: String,
        passwordResetExpires: Date,

        // 👤 Profile 
        bio: {
            type: String,
            maxlength: 300,
            default: "",
        },
        avatar: {
            url: {
                type: String,
                default: ""
            },
            public_id: {
                type: String,
                default: ""
            },
        },

        // ⚙️ Preferences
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

        // 🏢 Workspace membership
        workspaces: [
            {
                workspace: {
                    type: mongoose.Schema.Types.ObjectId,
                    ref: "Workspace",
                    required: true,
                    index: true     // To quickly find users by their workspace membership
                },
                role: {
                    type: String,
                    enum: ["OWNER", "ADMIN", "MEMBER", "VIEWER"],
                    default: "MEMBER"
                },
                joinedAt: {
                    type: Date,
                    default: Date.now
                }
            }
        ],

        // ⚡ Account state
        isActive: {
            type: Boolean,
            default: true,
            index: true,
        },

        isDeleted: {
            type: Boolean,
            default: false,
            index: true,
        },

        lastLoginAt: Date,

    },
    // {
    //     toJSON: { virtuals: true }, // allows virtual fields to be included when converting to JSON
    //     toObject: { virtuals: true },   // allows virtual fields to be included when converting to Object
    // },
    {
        timestamps: true,
        toJSON: { virtuals: true }, // allows virtual fields to be included when converting to JSON
    }
);

// mongoose hooks (🔐 Password Hashing (Middleware))
userSchema.pre("save", async function () {
    if (this.isModified("password")) {
        this.password = await bcrypt.hash(this.password, 10)    // salt rounds = 10
        this.passwordChangedAt = new Date(Date.now() - 1000)   // Set passwordChangedAt to 1 second before current time to avoid token issues
    }

    if (this.email) this.email = this.email.toLowerCase();
    if (this.username) this.username = this.username.toLowerCase();
})

// 🔑 Instance Methods (Auth Logic)
// Return True/False
userSchema.methods.isPasswordCorrect = async function (password) {
    if (!this.password) return false;
    try {
        return await bcrypt.compare(password, this.password);
    } catch (err) {
        return false;
    }
}

userSchema.methods.generateAccessToken = function () {
    return jwt.sign(
        {
            _id: this._id,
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

// Virtuals: (optionally expose it as a virtual field) (it is not stored in DB)
// Check if account is locked and it helps to decide whether to allow login attempts based on lockUntil field
// Can be automatically included when you convert a document to JSON/Object using toJSON: { virtuals: true }.
userSchema.virtual("isAccountLocked").get(function () {     // helps in admin dashboards
    return this.lockUntil && this.lockUntil > Date.now();
});

// Indexes for performance optimization
// Note: field-level `index: true` is used above for `email` and `username`.
// Avoid duplicate single-field index declarations to prevent Mongoose warnings.
userSchema.index({email:1, isActive: 1, isDeleted: 1 });
// userSchema.index({ "workspaces.workspace": 1 });    // To quickly find users by their workspace membership

export const User = mongoose.model("User", userSchema)




// Note:
// Comparison Summary
// Feature 	Method (.methods)	Virtual (.virtual)
// Access	user.isLocked() (Function call)	user.isAccountLocked (Property access)
// Persistence	Not stored in DB	Not stored in DB
// Primary Use	Logical checks, actions, "doing"	Formatting, UI display, "being"
// JSON Output	Hidden by default	Can be included automatically in API responses
// Important Limitation: Neither can be used in a database query (e.g., User.find({ isAccountLocked: true }) will not work) because the database doesn't know these fields exist

// Critical Caveats
// Lean Queries: If you use .lean() in your query (e.g., User.find().lean()), virtuals will not work. Lean queries return raw POJOs (Plain Old JavaScript Objects) from the database, skipping the Mongoose document logic entirely.
// Explicit Selection: Ensure all fields required for the virtual's calculation (like lockUntil) are included in your query's projection. If you use .select("-lockUntil"), the virtual will return false because it can't find the data it needs to calculate. 
