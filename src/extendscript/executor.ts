import { execFile } from "node:child_process";

export interface ExtendScriptExecutionRequest {
    filePath: string;
    minimumHostVersion?: string;
    maximumHostVersion?: string;
    arguments?: Record<string, unknown>;
}

export type ExtendScriptExecutionErrorCode =
    | "EXECUTE_PLATFORM"
    | "EXECUTE_TRANSPORT"
    | "EXECUTE_PROTOCOL"
    | "PHOTOSHOP_UNAVAILABLE"
    | "HOST_VERSION_MISMATCH"
    | "EXECUTE_HOST";

export type ExtendScriptExecutionOutcome =
    | {
        success: true;
        hostVersion: string;
        result: string;
    }
    | {
        success: false;
        code: ExtendScriptExecutionErrorCode;
        message: string;
        hostVersion?: string;
    };

export type ExtendScriptFileExecutor = (
    request: ExtendScriptExecutionRequest,
) => Promise<ExtendScriptExecutionOutcome>;

export interface ProcessRequest {
    command: string;
    args: string[];
    env: NodeJS.ProcessEnv;
}

export interface ProcessResult {
    exitCode: number | null;
    stdout: string;
    stderr: string;
    errorCode?: string;
}

export type ProcessRunner = (request: ProcessRequest) => Promise<ProcessResult>;

export interface ExecutorDependencies {
    platform?: NodeJS.Platform;
    runProcess?: ProcessRunner;
}

type PowerShellResponse =
    | {
        success: true;
        hostVersion: string;
        result: string | null;
    }
    | {
        success: false;
        code: string;
        message: string;
        hostVersion?: string;
    };

const POWERSHELL_SCRIPT = String.raw`
$ErrorActionPreference = "Stop"
[Console]::OutputEncoding = New-Object System.Text.UTF8Encoding($false)

function Compare-Version {
    param(
        [Parameter(Mandatory = $true)][string]$Left,
        [Parameter(Mandatory = $true)][string]$Right
    )

    $leftParts = @($Left.Split(".") | ForEach-Object { [int]$_ })
    $rightParts = @($Right.Split(".") | ForEach-Object { [int]$_ })
    $length = [Math]::Max($leftParts.Count, $rightParts.Count)

    for ($index = 0; $index -lt $length; $index += 1) {
        $leftPart = if ($index -lt $leftParts.Count) { $leftParts[$index] } else { 0 }
        $rightPart = if ($index -lt $rightParts.Count) { $rightParts[$index] } else { 0 }
        if ($leftPart -lt $rightPart) { return -1 }
        if ($leftPart -gt $rightPart) { return 1 }
    }

    return 0
}

function Invoke-ExtendScript {
    $photoshop = $null
    $hostVersion = $null

    try {
        try {
            $photoshop = New-Object -ComObject "Photoshop.Application"
        } catch {
            return [ordered]@{
                success = $false
                code = "PHOTOSHOP_UNAVAILABLE"
                message = $_.Exception.Message
                hostVersion = $null
                result = $null
            }
        }

        $hostVersion = [string]$photoshop.Version
        $minimumHostVersion = $env:DCCTOOL_PHOTOSHOP_MIN_VERSION
        $maximumHostVersion = $env:DCCTOOL_PHOTOSHOP_MAX_VERSION

        if ($minimumHostVersion -and (Compare-Version $hostVersion $minimumHostVersion) -lt 0) {
            return [ordered]@{
                success = $false
                code = "HOST_VERSION_MISMATCH"
                message = "Photoshop $hostVersion is older than required version $minimumHostVersion."
                hostVersion = $hostVersion
                result = $null
            }
        }

        if ($maximumHostVersion -and (Compare-Version $hostVersion $maximumHostVersion) -gt 0) {
            return [ordered]@{
                success = $false
                code = "HOST_VERSION_MISMATCH"
                message = "Photoshop $hostVersion is newer than supported version $maximumHostVersion."
                hostVersion = $hostVersion
                result = $null
            }
        }

        try {
            $argumentsBase64 = $env:DCCTOOL_PHOTOSHOP_ARGUMENTS_BASE64
            if ($argumentsBase64) {
                $argumentsJson = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($argumentsBase64))
                $scriptCode = [IO.File]::ReadAllText($env:DCCTOOL_PHOTOSHOP_JSX_PATH, [Text.Encoding]::UTF8)
                $bootstrap = "var __dcctoolArguments = " + $argumentsJson + ";" + [Environment]::NewLine
                $targetPattern = '(?m)^[ \t]*#target[ \t]+[^\r\n]*(?:\r?\n|$)'
                $scriptCode = [Text.RegularExpressions.Regex]::Replace($scriptCode, $targetPattern, "")
                $executionResult = $photoshop.DoJavaScript($bootstrap + $scriptCode)
            } else {
                $executionResult = $photoshop.DoJavaScriptFile($env:DCCTOOL_PHOTOSHOP_JSX_PATH)
            }
        } catch {
            return [ordered]@{
                success = $false
                code = "EXECUTE_HOST"
                message = $_.Exception.Message
                hostVersion = $hostVersion
                result = $null
            }
        }

        return [ordered]@{
            success = $true
            code = $null
            message = $null
            hostVersion = $hostVersion
            result = if ($null -eq $executionResult) { "" } else { [string]$executionResult }
        }
    } catch {
        return [ordered]@{
            success = $false
            code = "EXECUTE_HOST"
            message = $_.Exception.Message
            hostVersion = $hostVersion
            result = $null
        }
    } finally {
        if ($null -ne $photoshop) {
            [void][Runtime.InteropServices.Marshal]::FinalReleaseComObject($photoshop)
        }
    }
}

$response = Invoke-ExtendScript
$json = $response | ConvertTo-Json -Compress
[Console]::Out.Write($json)
if (-not $response.success) { exit 1 }
`;

const ENCODED_POWERSHELL_SCRIPT = Buffer.from(POWERSHELL_SCRIPT, "utf16le").toString("base64");
const POWERSHELL_ARGUMENTS = [
    "-NoLogo",
    "-NoProfile",
    "-NonInteractive",
    "-EncodedCommand",
    ENCODED_POWERSHELL_SCRIPT,
];

export async function executeExtendScriptFile(
    request: ExtendScriptExecutionRequest,
    dependencies: ExecutorDependencies = {},
): Promise<ExtendScriptExecutionOutcome> {
    if ((dependencies.platform ?? process.platform) !== "win32") {
        return {
            success: false,
            code: "EXECUTE_PLATFORM",
            message: "ExtendScript execution is currently supported on Windows only.",
        };
    }

    const processResult = await (dependencies.runProcess ?? runProcess)({
        command: "powershell.exe",
        args: [...POWERSHELL_ARGUMENTS],
        env: {
            ...process.env,
            DCCTOOL_PHOTOSHOP_JSX_PATH: request.filePath,
            DCCTOOL_PHOTOSHOP_MIN_VERSION: request.minimumHostVersion ?? "",
            DCCTOOL_PHOTOSHOP_MAX_VERSION: request.maximumHostVersion ?? "",
            DCCTOOL_PHOTOSHOP_ARGUMENTS_BASE64: request.arguments === undefined
                ? ""
                : Buffer.from(JSON.stringify(request.arguments), "utf8").toString("base64"),
        },
    });

    if (processResult.errorCode !== undefined) {
        return {
            success: false,
            code: "EXECUTE_TRANSPORT",
            message: processResult.errorCode === "ENOENT"
                ? "powershell.exe is unavailable. Windows PowerShell is required to execute ExtendScript files."
                : `Unable to start Windows PowerShell: ${processResult.errorCode}.`,
        };
    }

    const response = parsePowerShellResponse(processResult.stdout);
    if (response === undefined || (processResult.exitCode === 0 && !response.success)) {
        const detail = processResult.stderr.trim();
        return {
            success: false,
            code: "EXECUTE_PROTOCOL",
            message: detail === ""
                ? "Windows PowerShell returned an invalid ExtendScript execution response."
                : `Windows PowerShell returned an invalid ExtendScript execution response: ${detail}`,
        };
    }

    if (!response.success) {
        if (!isExecutionErrorCode(response.code)) {
            return {
                success: false,
                code: "EXECUTE_PROTOCOL",
                message: "Windows PowerShell returned an unknown ExtendScript execution error code.",
            };
        }
        return {
            success: false,
            code: response.code,
            message: response.message,
            ...(response.hostVersion === undefined ? {} : { hostVersion: response.hostVersion }),
        };
    }

    if (processResult.exitCode !== 0) {
        return {
            success: false,
            code: "EXECUTE_PROTOCOL",
            message: "Windows PowerShell returned an inconsistent ExtendScript execution response.",
        };
    }

    return {
        success: true,
        hostVersion: response.hostVersion,
        result: response.result ?? "",
    };
}

function parsePowerShellResponse(stdout: string): PowerShellResponse | undefined {
    try {
        const value: unknown = JSON.parse(stdout.trim().replace(/^\uFEFF/, ""));
        if (typeof value !== "object" || value === null || !("success" in value)
            || typeof value.success !== "boolean") {
            return undefined;
        }

        const response = value as Record<string, unknown> & { success: boolean };
        if (response.success) {
            return typeof response.hostVersion === "string"
                && (typeof response.result === "string" || response.result === null)
                ? { success: true, hostVersion: response.hostVersion, result: response.result }
                : undefined;
        }

        if (typeof response.code !== "string" || typeof response.message !== "string"
            || (response.hostVersion !== undefined && response.hostVersion !== null
                && typeof response.hostVersion !== "string")) {
            return undefined;
        }
        return {
            success: false,
            code: response.code,
            message: response.message,
            ...(typeof response.hostVersion === "string" ? { hostVersion: response.hostVersion } : {}),
        };
    } catch {
        return undefined;
    }
}

function isExecutionErrorCode(value: string): value is ExtendScriptExecutionErrorCode {
    return value === "PHOTOSHOP_UNAVAILABLE"
        || value === "HOST_VERSION_MISMATCH"
        || value === "EXECUTE_HOST";
}

function runProcess(request: ProcessRequest): Promise<ProcessResult> {
    return new Promise((resolve) => {
        execFile(
            request.command,
            request.args,
            {
                encoding: "utf8",
                env: request.env,
                maxBuffer: 10 * 1024 * 1024,
                windowsHide: true,
            },
            (error, stdout, stderr) => {
                const errorCode = error !== null && typeof error.code === "string" ? error.code : undefined;
                resolve({
                    exitCode: error === null ? 0 : typeof error.code === "number" ? error.code : null,
                    stdout,
                    stderr,
                    ...(errorCode === undefined ? {} : { errorCode }),
                });
            },
        );
    });
}
