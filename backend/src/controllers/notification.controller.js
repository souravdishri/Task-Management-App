// src/controllers/notification.controller.js

import { Notification } from "../models/notification.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { validateObjectId } from "../utils/validators.js";
import { createNotification as svcCreateNotification, bulkCreateNotifications as svcBulkCreate } from "../services/notification.service.js";

/**
 * Get all notifications for logged-in user
 * @route GET /api/v1/notifications
 * @access USER
 */
// const getMyNotifications = asyncHandler(async (req, res) => {
//     const { page = 1, limit = 25, unreadOnly = false } = req.query;

//     const filter = { recipient: req.user._id, isArchived: false };
//     if (unreadOnly === "true" || unreadOnly === true) filter.isRead = false;

//     const notifications = await Notification.find(filter)
//         .sort({ createdAt: -1 })
//         .skip((parseInt(page) - 1) * parseInt(limit))
//         .limit(parseInt(limit));

//     return res.status(200).json(new ApiResponse(200, { notifications }, "Notifications fetched"));

// });


/**
 * Get notifications for the logged-in user
 * @route GET /api/v1/notifications
 * @query ?workspaceId=...&isRead=false&page=1&limit=20
 */
const getMyNotifications = asyncHandler(async (req, res) => {
    // 1. Extract Filters from Query
    const {
        workspaceId,
        isRead,
        page = 1,
        limit = 20
    } = req.query;

    // 2. Build the Filter Object
    // Security: Only fetch notifications where the logged-in user is the recipient
    const filter = {
        recipient: req.user._id,
        isDeleted: false,
        isArchived: false
    };

    // If a workspaceId is passed, we scope the search. 
    // If not, we fetch across all workspaces (Global View).
    if (workspaceId) {
        validateObjectId(workspaceId, "Workspace ID");
        filter.workspace = workspaceId;
    }

    // Filter by Read/Unread status if requested
    if (isRead !== undefined) filter.isRead = isRead === "true";

    // 3. Execution with Pagination and Population
    const skip = (page - 1) * limit;

    const [notifications, totalCount] = await Promise.all([
        Notification.find(filter)
            .populate("actor", "name avatar") // See WHO did the action
            .populate("workspace", "name") // Useful to show WHICH workspace the alert is from
            .sort({ createdAt: -1 }) // Newest first
            .skip(skip)
            .limit(parseInt(limit))
            .lean(), // Faster performance
        Notification.countDocuments(filter)
    ]);

    // 4. Calculate Pagination Meta
    const meta = {
        totalItems: totalCount,
        currentPage: parseInt(page),
        totalPages: Math.ceil(totalCount / limit),
        hasNextPage: page * limit < totalCount
    };

    return res.status(200).json(
        new ApiResponse(
            200,
            { notifications },
            "Notifications fetched successfully",
            meta
        )
    );
});



/**
 * Get unread notifications count
 * @route GET /api/v1/notifications/unread-count
 * @access USER
 */
const getUnreadNotificationCount = asyncHandler(async (req, res) => {
    const { workspaceId } = req.query;

    const query = {
        recipient: req.user._id,
        isRead: false,
        isDeleted: false
    };

    if (workspaceId) {
        validateObjectId(workspaceId, "Workspace ID");
        query.workspace = workspaceId;
    }

    const count = await Notification.countDocuments(query);

    return res.status(200).json(
        new ApiResponse(200, { count }, "Unread count fetched")
    );
});


/**
 * Mark a notification as read
 * @route PATCH /api/v1/notifications/:notificationId/read
 * @access USER
 */
const markNotificationAsRead = asyncHandler(async (req, res) => {
    const { notificationId } = req.params;

    validateObjectId(notificationId, "Notification ID");

    const notification = await Notification.findOneAndUpdate(
        {
            _id: notificationId,
            recipient: req.user._id,    // Security: Only MY notifications 
            isDeleted: false,
        },
        {
            $set: { isRead: true, readAt: new Date() }
        },
        { new: true }
    );

    if (!notification) throw new ApiError(404, "Notification not found or access denied");

    return res.status(200).json(new ApiResponse(200, { notification }, "Notification marked as read"));

});

/**
 * Mark all notifications as read
 * @route PATCH /api/v1/notifications/mark-all
 * @query ?workspaceId=...
 */
const markAllNotificationsAsRead = asyncHandler(async (req, res) => {
    const { workspaceId } = req.query;

    const query = {
        recipient: req.user._id,
        isRead: false,
        isDeleted: false
    };

    // If workspaceId is provided, only clear notifications for THAT workspace
    if (workspaceId) {
        validateObjectId(workspaceId, "Workspace ID");
        query.workspace = workspaceId;
    }

    const result = await Notification.updateMany(
        query,
        {
            $set: {
                isRead: true,
                readAt: new Date()
            }
        }
    );

    return res.status(200).json(
        new ApiResponse(200, { modifiedCount: result.modifiedCount }, "All notifications marked as read")
    );
});


/**
 * Delete a notification
 * @route DELETE /api/v1/notifications/:notificationId
 * @access USER
 */
const deleteNotification = asyncHandler(async (req, res) => {
    const { notificationId } = req.params;

    validateObjectId(notificationId, "Notification ID");

    const notification = await Notification.findOneAndUpdate({
        _id: notificationId,
        recipient: req.user._id
    },
        {
            $set: {
                isDeleted: true,
                deletedAt: new Date()
            }
        },
        { new: true }
    );

    if (!notification) throw new ApiError(404, "Notification not found");

    return res.status(200).json(new ApiResponse(200, {}, "Notification deleted"));

});
/**
 * Create notification (internal use)
 * @note Triggered by task activity, assignment, comments, etc.
 * @access SYSTEM
 */
// const createNotification = asyncHandler(async (req, res) => {
//     // Internal: expects full payload in body
//     const payload = req.body;

//     const notification = await svcCreateNotification(payload);

//     return res.status(201).json(new ApiResponse(201, { notification }, "Notification created"));

// });

/**
 * Bulk create notifications (internal use)
 * @note Used for task assignment to multiple users
 * @access SYSTEM
 */
// const bulkCreateNotifications = asyncHandler(async (req, res) => {
//     const items = req.body.items || [];

//     if (!Array.isArray(items) || items.length === 0) {
//         throw new ApiError(400, "Items array is required");
//     }

//     const created = await svcBulkCreate(items);

//     return res.status(201).json(new ApiResponse(201, { created }, "Notifications created"));

// });

/**
 * Get all notifications for a specific workspace (Admin/Owner Audit View)
 * @route GET /api/v1/notifications/workspace/:workspaceId
 * @access ADMIN / OWNER
 */
const getWorkspaceNotifications = asyncHandler(async (req, res) => {
    const { workspaceId } = req.params;
    const { type, page = 1, limit = 20 } = req.query;

    validateObjectId(workspaceId, "Workspace ID");

    // 1. Build Filter
    const filter = { 
        workspace: workspaceId, 
        isDeleted: false 
    };

    // Optional: Filter by type (e.g., only see TASK_COMPLETED alerts)
    if (type) filter.type = type;

    // 2. Execution with Pagination
    const skip = (page - 1) * limit;

    const [notifications, totalCount] = await Promise.all([
        Notification.find(filter)
            .populate("actor", "name avatar")
            .populate("recipient", "name") // Now we care who RECEIVED it
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(parseInt(limit))
            .lean(),
        Notification.countDocuments(filter)
    ]);

    return res.status(200).json(
        new ApiResponse(
            200, 
            { notifications }, 
            "Workspace audit logs fetched", 
            { totalItems: totalCount, currentPage: parseInt(page) }
        )
    );
});


export {
    getMyNotifications,
    getUnreadNotificationCount,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    deleteNotification,
    // createNotification,
    // bulkCreateNotifications,
    getWorkspaceNotifications
};

