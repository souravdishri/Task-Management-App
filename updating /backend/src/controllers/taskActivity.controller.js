// src/controllers/taskActivity.controller.js

import { Task } from "../models/task.model.js";
import { TaskActivity } from "../models/taskActivity.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { validateObjectId } from "../utils/validators.js";
import { createTaskActivity as svcCreateTaskActivity } from "../services/activity.service.js";

/**
 * Get all activities for a task
 * @route GET /api/v1/tasks/:taskId/activities
 * @access MEMBER+
 */
const getTaskActivities = asyncHandler(async (req, res) => {
    const { taskId } = req.params;
    validateObjectId(taskId, "Task ID");

    const activities = await TaskActivity.find({ task: taskId }).sort({ createdAt: -1 });

    return res.status(200).json(new ApiResponse(200, { activities }, "Activities fetched"));

});

/**
 * Get a single activity by ID
 * @route GET /api/v1/activities/:activityId
 * @access MEMBER+
 */
const getActivityById = asyncHandler(async (req, res) => {
    const { activityId } = req.params;
    validateObjectId(activityId, "Activity ID");

    const activity = await TaskActivity.findById(activityId);
    if (!activity) throw new ApiError(404, "Activity not found");

    return res.status(200).json(new ApiResponse(200, { activity }, "Activity fetched"));

});

/**
 * Create a task activity (internal use)
 * @note Called internally after task/comment/label updates
 * @access SYSTEM
 */
const createTaskActivity = asyncHandler(async (req, res) => {
    // Internal: expects activity payload in body
    const payload = req.body;

    const activity = await svcCreateTaskActivity(payload);

    return res.status(201).json(new ApiResponse(201, { activity }, "Activity created"));

});

/**
 * Delete an activity (admin cleanup)
 * @route DELETE /api/v1/activities/:activityId
 * @access ADMIN / OWNER
 */
const deleteActivity = asyncHandler(async (req, res) => {
    const { activityId } = req.params;
    validateObjectId(activityId, "Activity ID");

    const deleted = await TaskActivity.findByIdAndDelete(activityId);
    if (!deleted) throw new ApiError(404, "Activity not found");

    return res.status(200).json(new ApiResponse(200, {}, "Activity deleted"));

});

/**
 * Get activity feed for a workspace
 * @route GET /api/v1/workspaces/:workspaceId/activities
 * @access MEMBER+
 */
const getWorkspaceActivityFeed = asyncHandler(async (req, res) => {
    const { workspaceId } = req.params;
    validateObjectId(workspaceId, "Workspace ID");

    const tasks = await Task.find({ workspace: workspaceId }).select("_id").lean();
    const taskIds = tasks.map(t => t._id);

    const activities = await TaskActivity.find({ task: { $in: taskIds } }).sort({ createdAt: -1 }).limit(200);

    return res.status(200).json(new ApiResponse(200, { activities }, "Workspace activities fetched"));

});

/**
 * Get activity feed for a user
 * @route GET /api/v1/users/:userId/activities
 * @access USER / ADMIN
 */
const getUserActivityFeed = asyncHandler(async (req, res) => {
    const { userId } = req.params;
    validateObjectId(userId, "User ID");

    const activities = await TaskActivity.find({ actor: userId }).sort({ createdAt: -1 }).limit(200);

    return res.status(200).json(new ApiResponse(200, { activities }, "User activities fetched"));

});

/**
 * Mark activity as read
 * @route PATCH /api/v1/activities/:activityId/read
 * @access USER
 */
const markActivityAsRead = asyncHandler(async (req, res) => {

    const { activityId } = req.params;

    validateObjectId(activityId, "Activity ID");

    const activity = await TaskActivity.findById(activityId);

    if (!activity) {
        throw new ApiError(404, "Activity not found");
    }

    const readerIndex = activity.readers.findIndex(r => r.user?.toString() === req.user._id.toString());

    if (readerIndex !== -1) {
        activity.readers[readerIndex].readAt = new Date();
    } else {
        activity.readers.push({ user: req.user._id, readAt: new Date() });
    }

    await activity.save();

    return res.status(200).json(new ApiResponse(200, { activity }, "Activity marked as read"));

});

/**
 * Bulk mark activities as read
 * @route PATCH /api/v1/activities/read
 * @access USER
 */
const markAllActivitiesAsRead = asyncHandler(async (req, res) => {

    const { workspaceId } = req.body;

    let filter = { 'readers.user': { $ne: req.user._id } };

    if (workspaceId) {
        validateObjectId(workspaceId, "Workspace ID");

        const tasks = await Task.find({ workspace: workspaceId }).select("_id").lean();
        const taskIds = tasks.map(t => t._id);

        if (taskIds.length === 0) {
            return res.status(200).json(new ApiResponse(200, { modifiedCount: 0 }, "No activities to mark as read"));
        }

        filter = { task: { $in: taskIds }, 'readers.user': { $ne: req.user._id } };
    }

    const result = await TaskActivity.updateMany(
        filter,
        { $push: { readers: { user: req.user._id, readAt: new Date() } } }
    );

    const modified = result.modifiedCount ?? result.nModified ?? 0;

    return res.status(200).json(new ApiResponse(200, { modifiedCount: modified }, "Activities marked as read"));

});

export {
    getTaskActivities,
    getActivityById,
    createTaskActivity,
    deleteActivity,
    getWorkspaceActivityFeed,
    getUserActivityFeed,
    markActivityAsRead,
    markAllActivitiesAsRead
};

