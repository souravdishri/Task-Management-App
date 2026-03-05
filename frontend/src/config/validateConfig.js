// src/config/validateConfig.js

function validateConfig(env) {
    // List ALL required environment variables here.
    const requiredVariables = [
        "VITE_API_BASE_URL",
    ];

    // Find missing variables
    const missing = requiredVariables.filter((key) => {
        const value = env[key];
        return !value || value.trim() === "";
    });

    // If any are missing → stop app startup
    if (missing.length > 0) {
        console.error("❌ Missing required environment variables:");
        missing.forEach((key) => {
            console.error(`   → ${key}`);
        });

        throw new Error(
            "Application configuration is invalid. Please check your .env file."
        );
    }
}


export {
    validateConfig
}



/**
 * =====================================================
 * 🔍 Environment Configuration Validator
 * =====================================================
 *
 * Purpose:
 * Ensures required environment variables are present.
 * Prevents the application from running in an invalid state.
 *
 * Why this matters:
 * - Avoids silent runtime failures
 * - Makes misconfiguration obvious
 * - Production-safe guard
 *
 * @param {ImportMetaEnv} env - Vite environment object
 * @throws {Error} If required variables are missing
 */
