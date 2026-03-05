// src/config/config.js

import { validateConfig } from "./validateConfig.js";

// Raw environment from Vite
const env = import.meta.env;
validateConfig(env);    // Validate before using

//  Export normalized configuration object, (Never export raw env directly)
const config = {
    app: {
        name: env.VITE_APP_NAME || "TaskManagementApp",
    },

    api: {
        baseURL: env.VITE_API_BASE_URL,
    },

    environment: env.MODE || "development",

    debug: env.VITE_ENABLE_DEBUG === "true",

};


export {
    config
}



/**
 * =====================================================
 * ⚙️ Centralized Application Configuration
 * =====================================================
 *
 * This file:
 * - Reads environment variables
 * - Validates them
 * - Exposes safe configuration object
 *
 * Why centralized?
 * - Single source of truth
 * - Easy to maintain
 * - Prevents scattered env usage
 */
