// src/models/label.model.js

import mongoose, { Schema } from "mongoose";

/**
 * Label Schema
 * Used to categorize and organize tasks
 */
const labelSchema = new Schema(
    {
        // =========================
        // BASIC INFO
        // =========================
        name: {
            type: String,
            required: true,
            trim: true,
            maxlength: 50,
        },

        color: {
            type: String,
            default: "#3b82f6", // default Tailwind blue-500
            match: /^#([0-9A-F]{3}){1,2}$/i, // 🔧 validate hex color
        },

        description: {
            type: String,
            trim: true,
            maxlength: 200,
        },

        // =========================
        // OWNERSHIP & SCOPE
        // =========================
        owner: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true,
        },

        /**
         * Labels can be:
         * - personal (user-level)
         * - workspace (team-level)
         */
        scope: {
            type: String,
            enum: ["personal", "workspace"],
            default: "personal",
            index: true,
        },

        workspace: {
            type: Schema.Types.ObjectId,
            ref: "Workspace",
            default: null,
            index: true,
        },

        // =========================
        // LIFECYCLE
        // =========================
        isArchived: {
            type: Boolean,
            default: false,
            index: true,
        },

        archivedAt: {
            type: Date,
        },

        isDeleted: { 
            type: Boolean, 
            default: false, 
            index: true 
        },

        // ========================= 
        // AUDIT // 
        // ======================== 
        createdBy: { 
            type: Schema.Types.ObjectId, 
            ref: "User" 
        }, 
        updatedBy: { 
            type: Schema.Types.ObjectId, 
            ref: "User" 
        },
    },
    {
        timestamps: true,
        versionKey: false,
    }
);

// =========================
// INDEXES (IMPORTANT)
// =========================

// Prevent duplicate label names per owner + scope
labelSchema.index(
    { name: 1, owner: 1, scope: 1, workspace: 1 },
    { unique: true }
);

// =========================
// MIDDLEWARE
// =========================
labelSchema.pre("save", function () {
    if (this.isModified("isArchived") && this.isArchived) {
        this.archivedAt = new Date();
    }
    // next();
});

// =========================
// MODEL EXPORT
// =========================
export const Label = mongoose.model("Label", labelSchema);

