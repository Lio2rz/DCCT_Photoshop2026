import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { runBuildCommand } from "./commands/build.ts";
import { runCheckCommand } from "./commands/check.ts";
import { runCreateCommand } from "./commands/create.ts";
import { runExecuteCommand } from "./commands/execute.ts";
import { runPackageCommand } from "./commands/package.ts";
import { runValidateCommand } from "./commands/validate.ts";
import {
    failureResult,
    formatDiagnostic,
    successResult,
    usageResult,
    type CommandContext,
    type CommandResult,
} from "./utils/diagnostics.ts";

const HELP = `DCCTool Photoshop development CLI

Usage:
    pnpm cli -- create extend_script <group>/<package> [options]
    pnpm cli -- validate extend_script [--id <id> | --path <group>/<package>]
    pnpm cli -- build extend_script [--id <id> | --path <group>/<package>]
    pnpm cli -- check extend_script [--id <id> | --path <group>/<package>] [--request <file>] [--json]
    pnpm cli -- execute extend_script (--id <id> | --path <group>/<package> | --file <file.jsx>)
    pnpm cli -- package extend_script

create required options:
    --id <photoshop.group.capability>
    --entry <name.jsx>
    --version <MAJOR.MINOR.PATCH>
    --min-host <Photoshop version>
    --display-name <en-US name>

create optional options:
    --max-host <Photoshop version>
    --description <en-US description>
    --interactive`;

export async function runCli(
    args: string[],
    context: CommandContext = { repositoryRoot: resolve(process.cwd()) },
): Promise<CommandResult> {
    if (args.length === 0 || args.includes("--help") || args.includes("-h")) {
        return successResult([HELP]);
    }

    const [command, runtime, ...commandArgs] = args;
    if (runtime !== "extend_script") {
        return usageResult("Runtime must be extend_script.");
    }

    try {
        switch (command) {
            case "create":
                return runCreateCommand(commandArgs, context);
            case "validate":
                return runValidateCommand(commandArgs, context);
            case "build":
                return runBuildCommand(commandArgs, context);
            case "check":
                return runCheckCommand(commandArgs, context);
            case "execute":
                return runExecuteCommand(commandArgs, context);
            case "package":
                return runPackageCommand(commandArgs, context);
            default:
                return usageResult(`Unknown command: ${command ?? "<missing>"}.`);
        }
    } catch (error) {
        return failureResult([{
            code: "CLI_INTERNAL",
            message: error instanceof Error ? error.message : String(error),
            severity: "error",
        }]);
    }
}

async function main(): Promise<void> {
    const result = await runCli(process.argv.slice(2));
    for (const message of result.messages) {
        console.log(message);
    }
    for (const diagnostic of result.diagnostics) {
        console.error(formatDiagnostic(diagnostic));
    }
    process.exitCode = result.exitCode;
}

const entryPath = process.argv[1];
if (entryPath !== undefined && pathToFileURL(resolve(entryPath)).href === import.meta.url) {
    await main();
}
