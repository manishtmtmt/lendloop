/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as http from "../http.js";
import type * as lib_auth from "../lib/auth.js";
import type * as lib_hmac from "../lib/hmac.js";
import type * as lib_loanDates from "../lib/loanDates.js";
import type * as lib_loanQueries from "../lib/loanQueries.js";
import type * as lib_loanStatus from "../lib/loanStatus.js";
import type * as lib_processedEvents from "../lib/processedEvents.js";
import type * as lib_retry from "../lib/retry.js";
import type * as lib_signedRequests from "../lib/signedRequests.js";
import type * as lib_toolDetails from "../lib/toolDetails.js";
import type * as loans from "../loans.js";
import type * as n8n from "../n8n.js";
import type * as n8nConnection from "../n8nConnection.js";
import type * as notifications from "../notifications.js";
import type * as reminders from "../reminders.js";
import type * as tools from "../tools.js";
import type * as users from "../users.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  http: typeof http;
  "lib/auth": typeof lib_auth;
  "lib/hmac": typeof lib_hmac;
  "lib/loanDates": typeof lib_loanDates;
  "lib/loanQueries": typeof lib_loanQueries;
  "lib/loanStatus": typeof lib_loanStatus;
  "lib/processedEvents": typeof lib_processedEvents;
  "lib/retry": typeof lib_retry;
  "lib/signedRequests": typeof lib_signedRequests;
  "lib/toolDetails": typeof lib_toolDetails;
  loans: typeof loans;
  n8n: typeof n8n;
  n8nConnection: typeof n8nConnection;
  notifications: typeof notifications;
  reminders: typeof reminders;
  tools: typeof tools;
  users: typeof users;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
