// src/utils/validators.js

import { isValidObjectId } from "mongoose";
import { ApiError } from "./ApiError.js";

/**
 * Validates MongoDB ObjectId format
 * @param {string} id - The ID to validate
 * @param {string} name - The field name for error message (default: "ID")
 * @throws {ApiError} If ID is invalid
 * 
 * @example
 * validateObjectId(req.params.id, "User ID");
 */
const validateObjectId = (id, name = "ID") => {
    if (!isValidObjectId(id)) {
        throw new ApiError(400, `Invalid ${name}`);
    }
};

/**
 * Validates required field is not empty
 * @param {*} value - The value to check
 * @param {string} fieldName - The field name for error message
 * @throws {ApiError} If value is empty
 * 
 * @example
 * validateRequired(req.body.email, "Email");
 */
const validateRequired = (value, fieldName) => {
    if (!value || (typeof value === "string" && value.trim() === "")) {
        throw new ApiError(400, `${fieldName} is required`);
    }
};

/**
 * Validates email format
 * @param {string} email - The email to validate
 * @throws {ApiError} If email format is invalid
 * 
 * @example
 * validateEmail(req.body.email);
 */
const validateEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        throw new ApiError(400, "Invalid email format");
    }
};



const validateEnum = (value, allowedValues = [], fieldName = "Field") => {
    if (!allowedValues.includes(value)) {
        throw new ApiError(
            400,
            `Invalid ${fieldName}. Allowed values: ${allowedValues.join(", ")}`
        );
    }
};

/**
 * Validate array
 * @example
 * validateArray(labels, "Labels");
 */
const validateArray = (value, fieldName = "Field") => {
    if (!Array.isArray(value)) {
        throw new ApiError(400, `${fieldName} must be an array`);
    }
};

/**
 * Validate non-empty array
 * @example
 * validateNonEmptyArray(assignees, "Assignees");
 */
const validateNonEmptyArray = (value, fieldName = "Field") => {
    if (!Array.isArray(value) || value.length === 0) {
        throw new ApiError(400, `${fieldName} must be a non-empty array`);
    }
};

/**
 * Validate date
 * @example
 * validateDate(dueDate, "Due date");
 */
const validateDate = (value, fieldName = "Date") => {
    const date = new Date(value);
    if (isNaN(date.getTime())) {
        throw new ApiError(400, `Invalid ${fieldName}`);
    }
};

/**
 * Validate future date (useful for dueDate)
 * @example
 * validateFutureDate(dueDate, "Due date");
 */
const validateFutureDate = (value, fieldName = "Date") => {
    const date = new Date(value);
    if (isNaN(date.getTime())) {
        throw new ApiError(400, `Invalid ${fieldName}`);
    }
    if (date < new Date()) {
        throw new ApiError(400, `${fieldName} must be in the future`);
    }
};

/**
 * Validate array of ObjectIds
 * @example
 * validateObjectIdArray(assignees, "Assignees");
 */
const validateObjectIdArray = (ids = [], fieldName = "IDs") => {
    if (!Array.isArray(ids)) {
        throw new ApiError(400, `${fieldName} must be an array`);
    }

    ids.forEach((id) => {
        if (!isValidObjectId(id)) {
            throw new ApiError(400, `Invalid ${fieldName} item`);
        }
    });
};

export {
    validateObjectId,
    validateRequired,
    validateEmail,
    validateEnum,
    validateArray,
    validateNonEmptyArray,
    validateDate,
    validateFutureDate,
    validateObjectIdArray
}