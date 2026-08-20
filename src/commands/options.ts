import { parseArgs } from "node:util";
import type { PackageSelector } from "../extendscript/discovery.ts";
import { normalizePackagePath } from "../utils/paths.ts";

export interface SelectorParseResult {
    selector?: PackageSelector;
    error?: string;
}

export function parseSelectorArgs(args: string[]): SelectorParseResult {
    let values;
    try {
        ({ values } = parseArgs({
            args,
            allowPositionals: false,
            strict: true,
            options: {
                id: { type: "string" },
                path: { type: "string" },
            },
        }));
    } catch (error) {
        return { error: error instanceof Error ? error.message : String(error) };
    }

    if (values.id !== undefined && values.path !== undefined) {
        return { error: "--id and --path are mutually exclusive." };
    }

    if (values.path !== undefined) {
        const normalizedPath = normalizePackagePath(values.path);
        if (normalizedPath === undefined) {
            return { error: "--path must be <snake_case group>/<snake_case package>." };
        }
        return { selector: { path: normalizedPath } };
    }

    return { selector: values.id === undefined ? {} : { id: values.id } };
}

export function selectsEntireWorkspace(selector: PackageSelector): boolean {
    return selector.id === undefined && selector.path === undefined;
}
