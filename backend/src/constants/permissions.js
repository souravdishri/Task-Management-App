// src/constants/permission.js

export const ROLE_PERMISSIONS = {
    OWNER: [
        "TASK_READ",
        "TASK_CREATE",
        "TASK_EDIT",
        "TASK_DELETE",
        "TASK_ASSIGN",
        "WORKSPACE_SETTINGS",
        "MEMBER_MANAGE"
    ],

    ADMIN: [
        "TASK_READ",
        "TASK_CREATE",
        "TASK_EDIT",
        "TASK_ASSIGN",
        "MEMBER_INVITE"
    ],

    MEMBER: [
        "TASK_READ",
        "TASK_CREATE",
        "TASK_EDIT_OWN"
    ],

    VIEWER: [
        "TASK_READ"
    ]
};