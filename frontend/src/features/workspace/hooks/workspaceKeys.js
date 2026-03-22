export const workspaceKeys = {
  all: ["workspaces"],
  detail: (workspaceId) => ["workspaces", "detail", workspaceId],
};


// Notes:
// In TanStack Query, these arrays are called `Query Keys`. 
// Think of them like a `file system path` for your cache.
// The first element (e.g., "workspaces") acts like a `Top-Level Folder`. 
// Every piece of data related to `workspaces` stays inside this folder so you can manage them all at once.

// example:

// Data Type          	      Query Key Array (Syntax)	                  Visual Path
// All Workspaces	            ["workspaces"]	                            /workspaces
// Specific Workspace	        ["workspaces", "detail", id]	              /workspaces/detail/123
// All Tasks in a Workspace	  ["workspaces", "tasks", id]	                /workspaces/tasks/123
// Single Task Detail	        ["workspaces", "tasks", id, taskId]	        /workspaces/tasks/123/abc

