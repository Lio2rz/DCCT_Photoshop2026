export type DiagnosticSeverity = "error" | "warning";

export interface Diagnostic {
    code: string;
    message: string;
    severity: DiagnosticSeverity;
    path?: string;
    line?: number;
    column?: number;
}

export interface CommandContext {
    repositoryRoot: string;
}

export interface CommandResult {
    exitCode: 0 | 1 | 2;
    diagnostics: Diagnostic[];
    messages: string[];
}

export function errorDiagnostic(
    code: string,
    message: string,
    path?: string,
    line?: number,
    column?: number,
): Diagnostic {
    return {
        code,
        message,
        severity: "error",
        ...(path === undefined ? {} : { path }),
        ...(line === undefined ? {} : { line }),
        ...(column === undefined ? {} : { column }),
    };
}

export function successResult(messages: string[] = []): CommandResult {
    return { exitCode: 0, diagnostics: [], messages };
}

export function failureResult(diagnostics: Diagnostic[], messages: string[] = []): CommandResult {
    return { exitCode: 1, diagnostics, messages };
}

export function usageResult(message: string): CommandResult {
    return {
        exitCode: 2,
        diagnostics: [errorDiagnostic("CLI_USAGE", message)],
        messages: [],
    };
}

export function formatDiagnostic(diagnostic: Diagnostic): string {
    const location = diagnostic.path === undefined
        ? ""
        : `${diagnostic.path}${diagnostic.line === undefined ? "" : `:${diagnostic.line}`}`
            + `${diagnostic.column === undefined ? "" : `:${diagnostic.column}`}: `;

    return `${location}${diagnostic.severity.toUpperCase()} ${diagnostic.code}: ${diagnostic.message}`;
}
