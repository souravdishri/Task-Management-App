// src/services/taskActivity.service.js

import { TaskActivity } from "../models/taskActivity.model.js";

/**
 * Creates a task activity log
 * Wrapped in try/catch to ensure main task actions are not interrupted
 */
const createTaskActivity = async ({
    taskId,
    actor,
    type,
    message,
    changes = {},
    meta = {},
    isSystem = false
}) => {
    try {
        // We don't use validateObjectId here because we don't want to throw 
        // an error that stops the controller. We just log the failure.
        if (!taskId || !type) {
            console.error("Activity Log Error: TaskID and Type are required");
            return null;
        }

        const activity = await TaskActivity.create({
            task: taskId,
            actor: actor || null,
            type,
            message,
            changes,
            meta,
            isSystem
        });

        return activity;
    } catch (error) {
        console.error("CRITICAL: Failed to log task activity:", error.message);
        return null;
    }
};

export { createTaskActivity };

