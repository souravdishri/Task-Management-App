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
    { _id: false } // Prevents creation of a separate _id for each member subdocument
);

const workspaceSchema = new Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true,
            maxlength: 100,
            index: true
        },

        description: {
            type: String,
            trim: true,
            maxlength: 500
        },

        avatar: {
            url: {
                type: String,
                trim: true,
                default: ""
            },
            public_id: {
                type: String,
                trim: true,
                default: ""
            }
        },

        // 👤 Ownership
        owner: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true
        },
        createdBy: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        // 👥 Members
        members: {
            type: [workspaceMemberSchema],
            default: []
        },

        // 🔒 Visibility & State 
        // (private → The workspace is only visible to its members.)
        // public → The workspace is discoverable and accessible to anyone (depending on your app’s rules).

        visibility: {
            type: String,
            enum: ["private", "public"],
            default: "private",
            index: true
        },

        isArchived: {
            type: Boolean,
            default: false,
            index: true
        },
        isDeleted: {
            type: Boolean,
            default: false,
            index: true
        },
    },
    {
        timestamps: true
    }
);

/* =======================
INDEXES (Performance)
======================= */

// Workspace owner lookup
// workspaceSchema.index({ owner: 1 });

// Member-based queries (very common)
workspaceSchema.index({ "members.user": 1 });

// Prevent duplicate workspace names per owner
workspaceSchema.index(
    { owner: 1, name: 1 },
    { unique: true }
);
// Also useful for listing archived vs active workspaces
workspaceSchema.index({ owner: 1, isArchived: 1 });

export const Workspace = mongoose.model("Workspace", workspaceSchema);

