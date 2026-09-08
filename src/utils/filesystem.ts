import { createHash, randomUUID } from "node:crypto";
import { access, mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { basename, dirname, join, parse } from "node:path";

export function normalizeCrLf(value: string): string {
    return `${value.replace(/\r?\n/g, "\n").replace(/\n*$/, "")}\n`.replace(/\n/g, "\r\n");
}

export async function pathExists(path: string): Promise<boolean> {
    try {
        await access(path);
        return true;
    } catch {
        return false;
    }
}

export async function readText(path: string): Promise<string> {
    return readFile(path, "utf8");
}

export async function readBinary(path: string): Promise<Uint8Array> {
    return readFile(path);
}

export async function readOptionalBinary(path: string): Promise<Uint8Array | undefined> {
    try {
        return await readBinary(path);
    } catch (error) {
        if (error instanceof Error && "code" in error && error.code === "ENOENT") {
            return undefined;
        }
        throw error;
    }
}

export async function writeText(path: string, value: string): Promise<void> {
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, normalizeCrLf(value), "utf8");
}

export async function writeBinary(path: string, value: Uint8Array): Promise<void> {
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, value);
}

export function sha256(value: string | Uint8Array): string {
    return typeof value === "string"
        ? createHash("sha256").update(value, "utf8").digest("hex")
        : createHash("sha256").update(value).digest("hex");
}

export async function createDirectoryAtomically(
    target: string,
    populate: (temporaryDirectory: string) => Promise<void>,
): Promise<void> {
    assertSafeDirectoryTarget(target);

    if (await pathExists(target)) {
        throw new Error(`Directory already exists: ${target}`);
    }

    const temporaryDirectory = createSiblingPath(target, "create");
    await mkdir(temporaryDirectory, { recursive: true });

    try {
        await populate(temporaryDirectory);
        await rename(temporaryDirectory, target);
    } catch (error) {
        await rm(temporaryDirectory, { recursive: true, force: true });
        throw error;
    }
}

export async function replaceDirectoryAtomically(
    target: string,
    populate: (temporaryDirectory: string) => Promise<void>,
): Promise<void> {
    assertSafeDirectoryTarget(target);

    const temporaryDirectory = createSiblingPath(target, "replace");
    const backupDirectory = createSiblingPath(target, "backup");
    const targetExists = await pathExists(target);

    await mkdir(temporaryDirectory, { recursive: true });

    try {
        await populate(temporaryDirectory);

        if (targetExists) {
            await rename(target, backupDirectory);
        }

        try {
            await rename(temporaryDirectory, target);
        } catch (error) {
            if (targetExists && await pathExists(backupDirectory)) {
                await rename(backupDirectory, target);
            }
            throw error;
        }

        await rm(backupDirectory, { recursive: true, force: true });
    } catch (error) {
        await rm(temporaryDirectory, { recursive: true, force: true });
        throw error;
    }
}

function createSiblingPath(target: string, purpose: string): string {
    return join(dirname(target), `.${basename(target)}.${purpose}-${randomUUID()}`);
}

function assertSafeDirectoryTarget(target: string): void {
    const parsed = parse(target);
    if (target === parsed.root || basename(target) === "") {
        throw new Error(`Unsafe directory target: ${target}`);
    }
}
