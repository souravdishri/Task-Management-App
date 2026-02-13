import { Notification } from "../models/notification.model.js";
import { validateObjectId } from "../utils/validators.js";

export const createNotification = async ({ recipient, actor, workspace, type, entity, message, metadata }) => {
    if (recipient) validateObjectId(recipient, "Recipient ID");
    if (actor) validateObjectId(actor, "Actor ID");
    if (workspace) validateObjectId(workspace, "Workspace ID");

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
};

export const bulkCreateNotifications = async (items = []) => {
    if (!Array.isArray(items) || items.length === 0) return [];

    // Basic validation (caller should ensure correctness)
    const docs = items.map(i => ({
        recipient: i.recipient,
        actor: i.actor,
        workspace: i.workspace,
        type: i.type,
        entity: i.entity,
        message: i.message,
        metadata: i.metadata
    }));

    const created = await Notification.insertMany(docs);
    return created;
};

export default { createNotification, bulkCreateNotifications };
