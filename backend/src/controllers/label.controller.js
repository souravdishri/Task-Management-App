// src/controllers/label.controller.js

import { Label } from "../models/label.model.js";
import { Task } from "../models/task.model.js";
import { Workspace } from "../models/workspace.model.js";
import { ApiError } from "../utils/ApiError.js";
import * as taskService from "../services/task.service.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
    validateObjectId,
    validateRequired,
    validateArray
} from "../utils/validators.js";

/**
* Create a new label in a workspace
 * @route POST /api/v1/labels
 * @access ADMIN / OWNER
 */
const createLabel = asyncHandler(async (req, res) => {
    // 1. Extract IDs (Standardizing on req.params for workspace context)
    const { workspaceId } = req.params;
    const { name, color, description, scope = "personal" } = req.body;

    // 2. Basic Validation
    validateRequired(name, "Name");

    // 3. Conditional Workspace Logic
    let targetWorkspace = null;

    if (scope === "workspace") {
        validateObjectId(workspaceId, "Workspace ID");

        const ws = await Workspace.findById(workspaceId);
        if (!ws) {
            throw new ApiError(404, "Workspace not found");
        }
        targetWorkspace = workspaceId;
    }

    // 4. Create the Label
    const label = await Label.create({
        name,
        color: color || "#CBD5E1", // Default slate color if none provided
        description,
        scope,
        owner: req.user._id, // The creator of the label
        workspace: targetWorkspace // Only set if scope is 'workspace'
    });

    return res.status(201).json(
        new ApiResponse(201, { label }, "Label created successfully")
    );

});


/**
 * Get all labels for a workspace
 * @route GET /api/v1/labels
 * @access MEMBER+
 */
// const getLabels = asyncHandler(async (req, res) => {
//     const { workspaceId } = req.query;

//     const filter = { isArchived: false };
//     // personal labels for user
//     filter.$or = [{ owner: req.user._id, scope: "personal" }];

//     if (workspaceId) {
//         filter.$or.push({ scope: "workspace", workspace: workspaceId });
//     }

//     const labels = await Label.find(filter).sort({ name: 1 });
//     return res.status(200).json(new ApiResponse(200, { labels }, "Labels fetched"));

// });

const getLabels = asyncHandler(async (req, res) => {
    const { workspaceId, search } = req.query; // Get search from URL (?search=urgent)

    validateObjectId(workspaceId, "Workspace ID");

    if (search && typeof search !== "string") {
        throw new ApiError(400, "Search query must be a string");
    }

    const filter = { isArchived: false };

    // 1. Add Search Logic (if search term exists)
    if (search) {
        filter.name = { $regex: search, $options: "i" }; // 'i' makes it case-insensitive
    }

    // 2. Personal labels context
    filter.$or = [{ owner: req.user._id, scope: "personal" }];

    // 3. Workspace labels context
    if (workspaceId) {
        filter.$or.push({ scope: "workspace", workspace: workspaceId });
    }

    // 4. Case-Insensitive Sort
    const labels = await Label.find(filter)
        .collation({ locale: "en" }) // Ensures 'a' and 'A' are sorted together
        .sort({ name: 1 });

    return res.status(200).json(
        new ApiResponse(200, { labels }, "Labels fetched")
    );

});


/**
 * Get single label by ID
 * @route GET /api/v1/labels/:labelId
 * @access MEMBER+
 */
const getLabelById = asyncHandler(async (req, res) => {
    const { labelId } = req.params;
    validateObjectId(labelId, "Label ID");

    const label = await Label.findById(labelId);
    if (!label || label.isArchived) throw new ApiError(404, "Label not found");

    return res.status(200).json(new ApiResponse(200, { label }, "Label fetched"));

});

/**
 * Update label (name, color)
 * @route PATCH /api/v1/labels/:labelId
 * @access ADMIN / OWNER
 */
const updateLabel = asyncHandler(async (req, res) => {
    const { labelId } = req.params;
    const { name, color, description } = req.body;
    validateObjectId(labelId, "Label ID");

    const label = await Label.findById(labelId);
    if (!label || label.isArchived) throw new ApiError(404, "Label not found");

    if (label.owner.toString() !== req.user._id.toString()) throw new ApiError(403, "Only label owner can update");

    if (name) label.name = name;
    if (color) label.color = color;
    if (description) label.description = description;

    await label.save();

    return res.status(200).json(new ApiResponse(200, { label }, "Label updated"));

});

/**
 * Delete label
 * @route DELETE /api/v1/labels/:labelId
 * @access OWNER
 */
const deleteLabel = asyncHandler(async (req, res) => {
    const { labelId } = req.params;
    validateObjectId(labelId, "Label ID");

    const label = await Label.findById(labelId);
    if (!label || label.isArchived) throw new ApiError(404, "Label not found");

    if (label.owner.toString() !== req.user._id.toString()) throw new ApiError(403, "Only label owner can delete");

    label.isArchived = true;
    await label.save();

    return res.status(200).json(new ApiResponse(200, {}, "Label archived"));

});

/**
 * Attach label to task
 * @route POST /api/v1/tasks/:taskId/labels/:labelId
 * @access MEMBER+
 */
const attachLabelToTask = asyncHandler(async (req, res) => {
    const { taskId, labelId } = req.params;

    const task = await taskService.attachLabelToTask({ taskId, labelId });

    return res.status(200).json(new ApiResponse(200, { task }, "Label attached to task"));

});

/**
 * Remove label from task
 * @route DELETE /api/v1/tasks/:taskId/labels/:labelId
 * @access MEMBER+
 */
const removeLabelFromTask = asyncHandler(async (req, res) => {
    const { taskId, labelId } = req.params;

    const task = await taskService.removeLabelFromTask({ taskId, labelId });

    return res.status(200).json(new ApiResponse(200, { task }, "Label removed from task"));

});

/**
 * Bulk attach labels to multiple tasks
 * @route PATCH /api/v1/labels/bulk-attach
 * @access ADMIN / OWNER
 */
// const bulkAttachLabels = asyncHandler(async (req, res) => {
//     const { taskIds = [], labelId } = req.body;
    
//     validateRequired(labelId, "Label ID");

//     if (!Array.isArray(taskIds) || taskIds.length === 0) {
//         throw new ApiError(400, "taskIds must be a non-empty array");
//     }

//     const result = await (await import("../models/task.model.js")).Task.updateMany({ _id: { $in: taskIds } }, { $addToSet: { labels: labelId } });
//     const modified = result.modifiedCount ?? result.nModified ?? 0;

//     return res.status(200).json(new ApiResponse(200, { modifiedCount: modified }, "Labels attached to tasks"));

// });

/**
 * Bulk attach a label to multiple tasks
 * @route PATCH /api/v1/labels/bulk-attach/:workspaceId
 * Logic: 
 * @access - OWNER/ADMIN: Updates any task in the workspace.
 * @access - MEMBER: Updates only tasks they own within the workspace.
 * Note: (updateMany() returns the object which contains both 'matchedCount' & 'modifiedCount')
 */
const bulkAttachLabels = asyncHandler(async (req, res) => {
    const { workspaceId } = req.params;
    const { taskIds, labelId } = req.body;
    const permissions = req.userWorkspacePermissions; // Set by authorize middleware

    // 1. Basic Validations
    validateObjectId(workspaceId, "Workspace ID");
    validateObjectId(labelId, "Label ID");
    validateArray(taskIds, "Task IDs");

    // 2. Security: Verify the Label exists and is accessible
    // It must be a workspace label OR a personal label owned by this user
    const label = await Label.findOne({
        _id: labelId,
        $or: [
            { scope: "workspace", workspace: workspaceId },
            { scope: "personal", owner: req.user._id }
        ]
    });

    if (!label) {
        throw new ApiError(404, "Label not found or access denied");
    }

    // 3. Build the Task Query (Security Filter)
    const query = { 
        _id: { $in: taskIds }, 
        workspace: workspaceId 
    };

    // RBAC Logic: If user can't edit ALL, restrict them to their OWN tasks
    const canEditAll = permissions.includes("TASK_EDIT");
    const canEditOwn = permissions.includes("TASK_EDIT_OWN");

    if (!canEditAll && canEditOwn) {
        query.owner = req.user._id; // Add owner restriction for Members
    }

    // 4. Perform Atomic Update
    // $addToSet ensures the label is only added if it doesn't already exist
    const result = await Task.updateMany(query, { 
        $addToSet: { labels: labelId } 
    });

    // 5. Build informative response
    const message = result.modifiedCount > 0 
        ? `Successfully attached label to ${result.modifiedCount} tasks.`
        : "No tasks were updated (they might already have this label or permission was denied).";

    return res.status(200).json(
        new ApiResponse(
            200, 
            { 
                matchedCount: result.matchedCount, 
                modifiedCount: result.modifiedCount 
            }, 
            message
        )
    );
});



/**
 * Bulk remove labels from tasks
 * @route PATCH /api/v1/labels/bulk-remove
 * @access ADMIN / OWNER
 */
// const bulkRemoveLabels = asyncHandler(async (req, res) => {
//     const { taskIds = [], labelId } = req.body;
//     validateRequired(labelId, "Label ID");
//     if (!Array.isArray(taskIds) || taskIds.length === 0) throw new ApiError(400, "taskIds must be a non-empty array");

//     const result = await (await import("../models/task.model.js")).Task.updateMany({ _id: { $in: taskIds } }, { $pull: { labels: labelId } });
//     const modified = result.modifiedCount ?? result.nModified ?? 0;

//     return res.status(200).json(new ApiResponse(200, { modifiedCount: modified }, "Labels removed from tasks"));

// });


/**
 * Bulk remove a label from multiple tasks
 * @route PATCH /api/v1/labels/bulk-remove/:workspaceId
 * @access - OWNER/ADMIN: Removes a label from multiple tasks in the workspace.
 * @access - MEMBER: Removes only labels on tasks which they own within the workspace.
 */
const bulkRemoveLabels = asyncHandler(async (req, res) => {
    const { workspaceId } = req.params;
    const { taskIds, labelId } = req.body;
    const permissions = req.userWorkspacePermissions;

    // 1. Validations
    validateObjectId(workspaceId, "Workspace ID");
    validateObjectId(labelId, "Label ID");
    validateArray(taskIds, "Task IDs");

    // 2. Build the Security Query
    const query = { 
        _id: { $in: taskIds }, 
        workspace: workspaceId 
    };

    // 3. RBAC Enforcement
    const canEditAll = permissions.includes("TASK_EDIT");
    const canEditOwn = permissions.includes("TASK_EDIT_OWN");

    // If Member, they can only remove labels from tasks they OWN
    if (!canEditAll && canEditOwn) {
        query.owner = req.user._id;
    }

    // 4. Perform Atomic Removal
    // $pull removes the specific ID from the labels array
    const result = await Task.updateMany(query, { 
        $pull: { labels: labelId } 
    });

    // 5. Response
    const message = result.modifiedCount > 0 
        ? `Successfully removed label from ${result.modifiedCount} tasks.`
        : "No changes made (Tasks may not have had this label or permission denied).";

    return res.status(200).json(
        new ApiResponse(
            200, 
            { 
                matchedCount: result.matchedCount, 
                modifiedCount: result.modifiedCount 
            }, 
            message
        )
    );
});



export {
    createLabel,
    getLabels,
    getLabelById,
    updateLabel,
    deleteLabel,
    attachLabelToTask,
    removeLabelFromTask,
    bulkAttachLabels,
    bulkRemoveLabels
};

