// src/utils/ApiResponse.js

class ApiResponse {
    constructor(
        statusCode, 
        data = null, 
        message = "Success",
        meta = null  // For pagination, counts, etc.
    ) {
        this.statusCode = statusCode;
        this.data = data;
        this.message = message;
        this.success = statusCode < 400;
        this.status = this.success ? "success" : "error";
        this.timestamp = new Date().toISOString();
        
        // Optional metadata for pagination
        if (meta) this.meta = meta;
    }

    // USEFUL METHOD - Convert to JSON
    toJSON() {
        return {
            success: this.success,
            status: this.status,
            statusCode: this.statusCode,
            message: this.message,
            data: this.data,
            ...(this.meta && { meta: this.meta }),
            timestamp: this.timestamp
        };
    }
}

export { ApiResponse };
