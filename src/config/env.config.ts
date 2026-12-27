import { log } from "@acdh-oeaw/lib";
import { createEnv, ValidationError } from "@acdh-oeaw/validate-env/astro";
import * as v from "valibot";

/**
 * Public variables are inlined at build time by `astro.config.ts`, and private variables are read from
 * `process.env` at runtime.
 *
 * Do not use the env object which `vite` provides on `import.meta` in this file: `astro` inlines the
 * values of private variables as well, and even mentioning it in a comment is enough to trigger that.
 */
function getEnvironment(): Record<string, unknown> {
	/** Not defined when this file is not processed by `vite`. */
	const publicEnv = typeof __PUBLIC_ENV__ === "undefined" ? {} : __PUBLIC_ENV__;
	const isServer = typeof document === "undefined";

	return isServer ? { ...process.env, ...publicEnv } : { ...publicEnv };
}

const environment = getEnvironment();

function parse<TSchema extends v.GenericSchema>(
	schema: TSchema,
	input: Record<string, unknown>,
): v.InferOutput<TSchema> {
	const result = v.safeParse(schema, input);
	if (!result.success) {
		log.error("Invalid environment variables:", v.flatten(result.issues).nested);
		throw new ValidationError("Invalid environment variables");
	}
	return result.output;
}

export const env = createEnv({
	environment,
	schemas: {
		system(input) {
			const Schema = v.object({
				NODE_ENV: v.optional(v.picklist(["development", "production", "test"]), "production"),
			});
			return parse(Schema, input);
		},
		private(input) {
			const Schema = v.object({
				KEYSTATIC_GITHUB_CLIENT_ID: v.optional(v.pipe(v.string(), v.nonEmpty())),
				KEYSTATIC_GITHUB_CLIENT_SECRET: v.optional(v.pipe(v.string(), v.nonEmpty())),
				KEYSTATIC_SECRET: v.optional(v.pipe(v.string(), v.nonEmpty())),
			});
			return parse(Schema, input);
		},
		public(input) {
			const Schema = v.object({
				PUBLIC_APP_BASE_PATH: v.optional(v.pipe(v.string(), v.nonEmpty())),
				PUBLIC_APP_BASE_URL: v.pipe(v.string(), v.url()),
				PUBLIC_BOTS: v.optional(v.picklist(["disabled", "enabled"]), "disabled"),
				PUBLIC_GOOGLE_SITE_VERIFICATION: v.optional(v.string()),
				PUBLIC_KEYSTATIC_GITHUB_APP_SLUG: v.optional(v.pipe(v.string(), v.nonEmpty())),
				PUBLIC_KEYSTATIC_GITHUB_REPO_NAME: v.optional(v.pipe(v.string(), v.nonEmpty())),
				PUBLIC_KEYSTATIC_GITHUB_REPO_OWNER: v.optional(v.pipe(v.string(), v.nonEmpty())),
				PUBLIC_KEYSTATIC_MODE: v.optional(v.picklist(["github", "local"]), "local"),
				PUBLIC_MATOMO_BASE_URL: v.optional(v.pipe(v.string(), v.url())),
				PUBLIC_MATOMO_ID: v.optional(
					v.pipe(v.string(), v.transform(Number), v.number(), v.integer(), v.minValue(1)),
				),
				PUBLIC_REDMINE_ID: v.pipe(
					v.string(),
					v.transform(Number),
					v.number(),
					v.integer(),
					v.minValue(1),
				),
			});
			return parse(Schema, input);
		},
	},
	validation: v.parse(
		v.optional(v.picklist(["disabled", "enabled", "public"]), "enabled"),
		environment.ENV_VALIDATION,
	),
});
