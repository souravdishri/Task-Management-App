// src/controllers/taskActivity.controller.js

import { Task } from "../models/task.model.js";
import { TaskActivity } from "../models/taskActivity.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { validateObjectId } from "../utils/validators.js";
// import { createTaskActivity as svcCreateTaskActivity } from "../services/activity.service.js";

/**
 * Get activity timeline for a specific task
 * @route GET /api/v1/activities/task/:taskId
 */
const getTaskActivities = asyncHandler(async (req, res) => {
    const { taskId } = req.params;
    const { page = 1, limit = 20 } = req.query;

    validateObjectId(taskId, "Task ID");

    const skip = (page - 1) * limit;

    const [activities, total] = await Promise.all([
        TaskActivity.find({ task: taskId, isDeleted: false })
            .populate("actor", "name avatar") // See WHO did the change
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(parseInt(limit))
            .lean(),
        TaskActivity.countDocuments({ task: taskId, isDeleted: false })
    ]);

    return res.status(200).json(
        new ApiResponse(
            200, 
            { activities }, 
            "Timeline fetched", 
            { totalItems: total, currentPage: parseInt(page) }
        )
    );
});


/**
 * Get single activity details
 * @route GET /api/v1/activities/:activityId
 */
const getActivityById = asyncHandler(async (req, res) => {
    const { activityId } = req.params;

    validateObjectId(activityId, "Activity ID");

    const activity = await TaskActivity.findById(activityId)
        .populate("actor", "name avatar")
        .populate("task", "title workspace")
        .lean();

    if (!activity || activity.isDeleted) {
        throw new ApiError(404, "Activity not found");
    }

    return res.status(200).json(
        new ApiResponse(200, { activity }, "Activity details fetched")
    );
});

/**
 * Create a task activity (internal use)
 * @note Called internally after task/comment/label updates
 * @access SYSTEM
 */
// const createTaskActivity = asyncHandler(async (req, res) => {
//     // Internal: expects activity payload in body
//     const payload = req.body;

//     const activity = await svcCreateTaskActivity(payload);

//     return res.status(201).json(new ApiResponse(201, { activity }, "Activity created"));

// });

/**
 * Soft delete an activity log
 * @route DELETE /api/v1/activities/:activityId
 */
const deleteActivity = asyncHandler(async (req, res) => {
    const { activityId } = req.params;

    validateObjectId(activityId, "Activity ID");

    const activity = await TaskActivity.findOneAndUpdate(
        { _id: activityId, actor: req.user._id }, // Only the actor can delete their log
        { $set: { isDeleted: true, deletedAt: new Date() } },
        { new: true }
    );

    if (!activity) {
        throw new ApiError(404, "Activity not found or unauthorized");
    }

    return res.status(200).json(
        new ApiResponse(200, null, "Activity log removed")
    );
});


/**
 * Get a live feed of all activity in a workspace
 * @route GET /api/v1/activities/workspace/:workspaceId
 * @access ADMIN / OWNER / MEMBER
 */
const getWorkspaceActivityFeed = asyncHandler(async (req, res) => {
    const { workspaceId } = req.params;
    const { 
        type, 
        page = 1, 
        limit = 15 
    } = req.query;

    validateObjectId(workspaceId, "Workspace ID");

    // 1. We need to find all TASKS in this workspace first
    // This ensures we only see activity for the current project
    const tasks = await Task.find({ workspace: workspaceId }).select("_id");
    const taskIds = tasks.map(t => t._id);

    // 2. Build Filter
    const filter = { 
        task: { $in: taskIds }, 
        isDeleted: false 
    };
    
    if (type) filter.type = type; // e.g., Filter only for "STATUS_CHANGED"

    const skip = (page - 1) * limit;

    // 3. Execution
    const [activities, total] = await Promise.all([
        TaskActivity.find(filter)
            .populate("actor", "name avatar")
            .populate("task", "title") // CRITICAL: Show which task this belongs to
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(parseInt(limit))
            .lean(),
        TaskActivity.countDocuments(filter)
    ]);

    return res.status(200).json(
        new ApiResponse(
            200, 
            { activities }, 
            "Workspace feed fetched", 
            { totalItems: total, currentPage: parseInt(page) }
        )
    );
});


/**
 * Get all activities performed by a specific user
 * @route GET /api/v1/activities/user/:userId
 */
const getUserActivityFeed = asyncHandler(async (req, res) => {
    const { userId } = req.params;
    const { page = 1, limit = 15 } = req.query;

    validateObjectId(userId, "User ID");

    const skip = (page - 1) * limit;

    const [activities, total] = await Promise.all([
        TaskActivity.find({ actor: userId, isDeleted: false })
            .populate("task", "title")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(parseInt(limit))
            .lean(),
        TaskActivity.countDocuments({ actor: userId, isDeleted: false })
    ]);

    return res.status(200).json(
        new ApiResponse(200, { activities }, "User activity feed fetched", { totalItems: total })
    );
});


/**
 * Mark activity as read
 * @route PATCH /api/v1/activities/:activityId/read
 * @access USER
 */
// const markActivityAsRead = asyncHandler(async (req, res) => {

//     const { activityId } = req.params;

//     validateObjectId(activityId, "Activity ID");

//     const activity = await TaskActivity.findById(activityId);

//     if (!activity) {
//         throw new ApiError(404, "Activity not found");
//     }

//     const readerIndex = activity.readers.findIndex(r => r.user?.toString() === req.user._id.toString());

//     if (readerIndex !== -1) {
//         activity.readers[readerIndex].readAt = new Date();
//     } else {
//         activity.readers.push({ user: req.user._id, readAt: new Date() });
//     }

//     await activity.save();

//     return res.status(200).json(new ApiResponse(200, { activity }, "Activity marked as read"));

// });

/**
 * Mark a single activity as read
 * @route PATCH /api/v1/activities/:activityId/read
 */
const markActivityAsRead = asyncHandler(async (req, res) => {
    const { activityId } = req.params;
    const userId = req.user._id;

    validateObjectId(activityId, "Activity ID");

    const activity = await TaskActivity.findOneAndUpdate(
        { _id: activityId, "readers.user": { $ne: userId } },
        { $addToSet: { readers: { user: userId, readAt: new Date() } } },
        { new: true }
    );

    return res.status(200).json(
        new ApiResponse(200, { activity }, "Activity marked as read")
    );
});


/**
 * Bulk mark activities as read
 * @route PATCH /api/v1/activities/read
 * @access USER
 */
// const markAllActivitiesAsRead = asyncHandler(async (req, res) => {

//     const { workspaceId } = req.body;

//     let filter = { 'readers.user': { $ne: req.user._id } };

//     if (workspaceId) {
//         validateObjectId(workspaceId, "Workspace ID");

//         const tasks = await Task.find({ workspace: workspaceId }).select("_id").lean();
//         const taskIds = tasks.map(t => t._id);

//         if (taskIds.length === 0) {
//             return res.status(200).json(new ApiResponse(200, { modifiedCount: 0 }, "No activities to mark as read"));
//         }

//         filter = { task: { $in: taskIds }, 'readers.user': { $ne: req.user._id } };
//     }

//     const result = await TaskActivity.updateMany(
//         filter,
//         { $push: { readers: { user: req.user._id, readAt: new Date() } } }
//     );

//     const modified = result.modifiedCount ?? result.nModified ?? 0;

//     return res.status(200).json(new ApiResponse(200, { modifiedCount: modified }, "Activities marked as read"));

// });


/**
 * Bulk mark activities as read
 * Scopes: Specific Task OR Entire Workspace
 * @route PATCH /api/v1/activities/mark-all-read
 * @query ?taskId=...&workspaceId=...
 */
const markAllActivitiesAsRead = asyncHandler(async (req, res) => {
    const { taskId, workspaceId } = req.query;
    const userId = req.user._id;

    // 1. Build the filter
    const query = { 
        isDeleted: false,
        "readers.user": { $ne: userId } // Only target what hasn't been read yet
    };

    if (taskId) {
        validateObjectId(taskId, "Task ID");
        query.task = taskId;
    } else if (workspaceId) {
        validateObjectId(workspaceId, "Workspace ID");
        
        // Security: Find all tasks in this workspace to ensure the user isn't 
        // marking activities for a workspace they don't belong to.
        const tasks = await Task.find({ workspace: workspaceId }).select("_id");
        const taskIds = tasks.map(t => t._id);
        query.task = { $in: taskIds };
    } else {
        throw new ApiError(400, "Either taskId or workspaceId is required");
    }

    // 2. Atomic Update
    const result = await TaskActivity.updateMany(
        query,
        { 
            $addToSet: { 
                readers: { user: userId, readAt: new Date() } 
            } 
        }
    );

    return res.status(200).json(
        new ApiResponse(
            200, 
            { modifiedCount: result.modifiedCount }, 
            "Activities marked as read"
        )
    );
});


export {
    getTaskActivities,
    getActivityById,
    // createTaskActivity,
    deleteActivity,
    getWorkspaceActivityFeed,
    getUserActivityFeed,
    markActivityAsRead,
    markAllActivitiesAsRead
};

