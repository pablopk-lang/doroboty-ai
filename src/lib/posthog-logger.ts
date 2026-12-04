import type { PostHog } from "posthog-js";

type LogAttributes = Record<string, boolean | number | string>;

/** Sends only the purpose-written logs that import this helper to PostHog. */
export function createPostHogLogger(posthog: PostHog | undefined) {
  return {
    info(body: string, attributes?: LogAttributes) {
      posthog?.captureLog({ body, level: "info", attributes });
    },
  };
}
