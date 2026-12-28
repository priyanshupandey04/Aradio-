import WorkerQueue from "./workerQueue.js";

export const inFlightRequests = new Map();
export const CACHE_TTL = 10 * 60 * 1000; // 10 minutes
export const cache = new Map();
export const autoCompleteCache_TTL = 1 * 60 * 1000; // 1 minute

export const workerQueue = new WorkerQueue(12); // Limit to 20 concurrent YouTube call