// src/models/workspace.model.js

import mongoose, { Schema } from "mongoose";

const workspaceMemberSchema = new Schema(
    {
        user: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true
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
    },
    { _id: false }
);

const workspaceSchema = new Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true,
            maxlength: 100
        },

        description: {
            type: String,
            trim: true,
            maxlength: 500
        },

        avatar: {
            url: String,
            public_id: String
        },

        owner: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        members: {
            type: [workspaceMemberSchema],
            default: []
        },

        visibility: {
            type: String,
            enum: ["private", "public"],
            default: "private"
        },

        isArchived: {
            type: Boolean,
            default: false
        },

        createdBy: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true
        }
    },
    {
        timestamps: true
    }
);

/* =======================
INDEXES (Performance)
======================= */

// Workspace owner lookup
workspaceSchema.index({ owner: 1 });

// Member-based queries (very common)
workspaceSchema.index({ "members.user": 1 });

// Prevent duplicate workspace names per owner
workspaceSchema.index(
    { owner: 1, name: 1 },
    { unique: true }
);

export const Workspace = mongoose.model("Workspace", workspaceSchema);

