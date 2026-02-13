// src/services/notification.service.js

import { Notification } from "../models/notification.model.js";
import { validateObjectId } from "../utils/validators.js";

/**
 * Creates a single notification
 * Uses a try/catch to ensure main business logic isn't interrupted if notifications fail
 */
const createNotification = async ({
    recipient,
    actor,
    workspace,
    type,
    entity,
    message,
    metadata = {}
}) => {

    try {
        // 1. Basic format validation
        if (recipient) validateObjectId(recipient, "Recipient ID");
        if (actor) validateObjectId(actor, "Actor ID");
        if (workspace) validateObjectId(workspace, "Workspace ID");

        // 2. Prevent "Self-Notifications" 
        // (e.g., don't notify me if I reply to my own comment)
        if (recipient?.toString() === actor?.toString()) {
            return null;
        }

        // 3. Database creation
        const notification = await Notification.create({
            recipient,
            actor,
            workspace,
            type,
            entity,
            message,
            metadata
        });

        return notification;
    } catch (error) {
        // We log the error but don't 'throw' it 
        // to avoid crashing the caller (e.g., Task Controller)
        console.error("Notification Service Error [Single]:", error.message);
        return null;
    }
};


/**
 * Creates multiple notifications at once (e.g., notifying all assignees)
 * @param {Array} items - Array of notification objects
 */
const bulkCreateNotifications = async (items = []) => {
    try {
        if (!Array.isArray(items) || items.length === 0) return [];

        // 1. Filter out self-notifications and map to clean documents
        const docs = items
            .filter(item => item.recipient?.toString() !== item.actor?.toString())
            .map(i => ({
                recipient: i.recipient,
                actor: i.actor,
                workspace: i.workspace,
                type: i.type,
                entity: i.entity,
                message: i.message,
                metadata: i.metadata || {}
            }));

        if (docs.length === 0) return [];

        // 2. Perform high-performance bulk insert
        const created = await Notification.insertMany(docs, { ordered: false });
        return created;
    } catch (error) {
        console.error("Notification Service Error [Bulk]:", error.message);
        return [];
    }
};

export {
    createNotification,
    bulkCreateNotifications
};
