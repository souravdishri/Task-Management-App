// src/controllers/label.controller.js

import { Label } from "../models/label.model.js";
import { Workspace } from "../models/workspace.model.js";
import { ApiError } from "../utils/ApiError.js";
import * as taskService from "../services/task.service.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
    validateObjectId,
    validateRequired
} from "../utils/validators.js";
/**
* Create a new label in a workspace
 * @route POST /api/v1/labels
 * @access ADMIN / OWNER
 */
const createLabel = asyncHandler(async (req, res) => {
    const { name, color, description, scope = "personal", workspace } = req.body;

    validateRequired(name, "Name");

    if (scope === "workspace") {
        validateRequired(workspace, "Workspace");
    }

    const label = await Label.create({
        name,
        color,
        description,
        owner: req.user._id,
        scope,
        workspace: workspace || null
    });

    return res.status(201).json(new ApiResponse(201, { label }, "Label created"));

});


/**
 * Get all labels for a workspace
 * @route GET /api/v1/labels
 * @access MEMBER+
 */
const getLabels = asyncHandler(async (req, res) => {
    const { workspaceId } = req.query;

    const filter = { isArchived: false };
    // personal labels for user
    filter.$or = [ { owner: req.user._id, scope: "personal" } ];

    if (workspaceId) {
        filter.$or.push({ scope: "workspace", workspace: workspaceId });
    }

    const labels = await Label.find(filter).sort({ name: 1 });
    return res.status(200).json(new ApiResponse(200, { labels }, "Labels fetched"));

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
const bulkAttachLabels = asyncHandler(async (req, res) => {
    const { taskIds = [], labelId } = req.body;
    validateRequired(labelId, "Label ID");
    if (!Array.isArray(taskIds) || taskIds.length === 0) throw new ApiError(400, "taskIds must be a non-empty array");

    const result = await (await import("../models/task.model.js")).Task.updateMany({ _id: { $in: taskIds } }, { $addToSet: { labels: labelId } });
    const modified = result.modifiedCount ?? result.nModified ?? 0;

    return res.status(200).json(new ApiResponse(200, { modifiedCount: modified }, "Labels attached to tasks"));

});

/**
 * Bulk remove labels from tasks
 * @route PATCH /api/v1/labels/bulk-remove
 * @access ADMIN / OWNER
 */
const bulkRemoveLabels = asyncHandler(async (req, res) => {
    const { taskIds = [], labelId } = req.body;
    validateRequired(labelId, "Label ID");
    if (!Array.isArray(taskIds) || taskIds.length === 0) throw new ApiError(400, "taskIds must be a non-empty array");

    const result = await (await import("../models/task.model.js")).Task.updateMany({ _id: { $in: taskIds } }, { $pull: { labels: labelId } });
    const modified = result.modifiedCount ?? result.nModified ?? 0;

    return res.status(200).json(new ApiResponse(200, { modifiedCount: modified }, "Labels removed from tasks"));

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

