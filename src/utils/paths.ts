import { isAbsolute, join, relative, resolve, sep } from "node:path";

export interface WorkspacePaths {
    repositoryRoot: string;
    extendScriptRoot: string;
    sourceRoot: string;
    buildRoot: string;
    distributionRoot: string;
    metadataSchema: string;
    ruleManifestSchema: string;
    checkRequestSchema: string;
    checkResultSchema: string;
}

const NAME_PATTERN = /^[a-z][a-z0-9]*(?:_[a-z0-9]+)*$/;

export function createWorkspacePaths(repositoryRoot: string): WorkspacePaths {
    const normalizedRoot = resolve(repositoryRoot);
    const extendScriptRoot = join(normalizedRoot, "extend-script");

    return {
        repositoryRoot: normalizedRoot,
        extendScriptRoot,
        sourceRoot: join(extendScriptRoot, "src"),
        buildRoot: join(extendScriptRoot, "build"),
        distributionRoot: join(extendScriptRoot, "dist"),
        metadataSchema: join(normalizedRoot, "schemas", "package-metadata.schema.json"),
        ruleManifestSchema: join(normalizedRoot, "schemas", "rule-manifest.schema.json"),
        checkRequestSchema: join(normalizedRoot, "schemas", "contracts", "request.schema.json"),
        checkResultSchema: join(normalizedRoot, "schemas", "contracts", "result.schema.json"),
    };
}

export function normalizePackagePath(value: string): string | undefined {
    const portable = value.replaceAll("\\", "/").replace(/^\.\//, "");
    const segments = portable.split("/");

    if (segments.length !== 2 || segments.some((segment) => !NAME_PATTERN.test(segment) || segment === "_shared")) {
        return undefined;
    }

    return segments.join("/");
}

export function isPathInside(root: string, candidate: string): boolean {
    const relativePath = relative(resolve(root), resolve(candidate));
    return relativePath === ""
        || (!relativePath.startsWith(`..${sep}`) && relativePath !== ".." && !isAbsolute(relativePath));
}

export function fromPortablePath(root: string, portablePath: string): string {
    return join(root, ...portablePath.split("/"));
}

export function toPortablePath(root: string, candidate: string): string {
    return relative(root, candidate).split(sep).join("/");
}
