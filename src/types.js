'use strict';

/**
 * @typedef {Object} Route
 * @property {'GET'|'POST'|'PUT'|'DELETE'|'PATCH'|'ALL'} method
 * @property {string} path - Fully resolved path including router prefix
 * @property {string} rawPath - Original path string from source
 * @property {boolean} isDynamic - true if path could not be statically resolved
 * @property {string[]} params - Path parameters e.g. ['userId', 'postId']
 * @property {string[]} middleware - Middleware function names before the handler
 * @property {string|null} description - JSDoc comment text above the route
 * @property {{ file: string, line: number }} source
 */

// This file is types-only — no runtime exports needed
module.exports = {};
