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
const getMyNotifications = asyncHandler(async (req, res) => {
    const { page = 1, limit = 25, unreadOnly = false } = req.query;

    const filter = { recipient: req.user._id, isArchived: false };
    if (unreadOnly === "true" || unreadOnly === true) filter.isRead = false;

    const notifications = await Notification.find(filter)
        .sort({ createdAt: -1 })
        .skip((parseInt(page) - 1) * parseInt(limit))
        .limit(parseInt(limit));

    return res.status(200).json(new ApiResponse(200, { notifications }, "Notifications fetched"));

});

/**
 * Get unread notifications count
 * @route GET /api/v1/notifications/unread-count
 * @access USER
 */
const getUnreadNotificationCount = asyncHandler(async (req, res) => {
    const count = await Notification.countDocuments({ recipient: req.user._id, isRead: false, isArchived: false });
    return res.status(200).json(new ApiResponse(200, { count }, "Unread notification count"));

});

/**
 * Mark a notification as read
 * @route PATCH /api/v1/notifications/:notificationId/read
 * @access USER
 */
const markNotificationAsRead = asyncHandler(async (req, res) => {
    const { notificationId } = req.params;

    validateObjectId(notificationId, "Notification ID");

    const note = await Notification.findOneAndUpdate(
        { _id: notificationId, recipient: req.user._id },
        { isRead: true, readAt: new Date() },
        { new: true }
    );

    if (!note) throw new ApiError(404, "Notification not found");

    return res.status(200).json(new ApiResponse(200, { notification: note }, "Notification marked as read"));

});

/**
 * Mark all notifications as read
 * @route PATCH /api/v1/notifications/read-all
 * @access USER
 */
const markAllNotificationsAsRead = asyncHandler(async (req, res) => {
    const result = await Notification.updateMany({ recipient: req.user._id, isRead: false }, { isRead: true, readAt: new Date() });
    const modified = result.modifiedCount ?? result.nModified ?? 0;
    return res.status(200).json(new ApiResponse(200, { modifiedCount: modified }, "Notifications marked as read"));

});

/**
 * Delete a notification
 * @route DELETE /api/v1/notifications/:notificationId
 * @access USER
 */
const deleteNotification = asyncHandler(async (req, res) => {
    const { notificationId } = req.params;

    validateObjectId(notificationId, "Notification ID");

    const note = await Notification.findOneAndUpdate({ _id: notificationId, recipient: req.user._id }, { isArchived: true }, { new: true });
    if (!note) throw new ApiError(404, "Notification not found");

    return res.status(200).json(new ApiResponse(200, {}, "Notification deleted"));

});
/**
 * Create notification (internal use)
 * @note Triggered by task activity, assignment, comments, etc.
 * @access SYSTEM
 */
const createNotification = asyncHandler(async (req, res) => {
    // Internal: expects full payload in body
    const payload = req.body;

    const notification = await svcCreateNotification(payload);

    return res.status(201).json(new ApiResponse(201, { notification }, "Notification created"));

});

/**
 * Bulk create notifications (internal use)
 * @note Used for task assignment to multiple users
 * @access SYSTEM
 */
const bulkCreateNotifications = asyncHandler(async (req, res) => {
    const items = req.body.items || [];

    if (!Array.isArray(items) || items.length === 0) {
        throw new ApiError(400, "Items array is required");
    }

    const created = await svcBulkCreate(items);

    return res.status(201).json(new ApiResponse(201, { created }, "Notifications created"));

});
/**
 * Get notifications for a workspace (admin view)
 * @route GET /api/v1/workspaces/:workspaceId/notifications
 * @access ADMIN / OWNER
 */
const getWorkspaceNotifications = asyncHandler(async (req, res) => {
    const { workspaceId } = req.params;

    validateObjectId(workspaceId, "Workspace ID");

    const notifications = await Notification.find({ workspace: workspaceId, isArchived: false }).sort({ createdAt: -1 }).limit(100);

    return res.status(200).json(new ApiResponse(200, { notifications }, "Workspace notifications fetched"));

});

export {
    getMyNotifications,
    getUnreadNotificationCount,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    deleteNotification,
    createNotification,
    bulkCreateNotifications,
    getWorkspaceNotifications
};

