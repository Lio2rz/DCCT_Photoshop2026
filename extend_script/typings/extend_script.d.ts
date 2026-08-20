/**
 * Development-only ambient declarations for the ExtendScript runtime.
 *
 * Source: Adobe JavaScript Tools Guide CC, File System Access and ExtendScript Tools and Features.
 * Knowledge revision: ab5e4e3e53a42fad08e1225a22a991bb1ffe73f6.
 *
 * These declarations improve editor and static-checking support. They do not establish runtime compatibility and
 * must never be copied into a Photoshop artifact.
 */

interface Enumerator {
    readonly value: number;

    toString(): string;
    valueOf(): number;
}

interface ExtendScriptScreen {
    readonly bottom: number;
    readonly left: number;
    readonly primary: boolean;
    readonly right: number;
    readonly top: number;
}

interface Dollar {
    readonly build: string;
    readonly engineName: string;
    error: Error | string;
    readonly fileName: string;
    flags: number;
    readonly global: object;
    readonly hiresTimer: number;
    includePath: string;
    level: number;
    locale: string;
    localize: boolean;
    memCache: number;
    readonly os: string;
    readonly screens: ExtendScriptScreen[];
    readonly stack: string;
    strict: boolean;
    readonly version: string;

    about(): string;
    bp(condition?: string): void;
    colorPicker(color?: number): number;
    evalFile(path: File | string, timeout?: number): unknown;
    gc(): void;
    getenv(name: string): string | null;
    setenv(name: string, value: string): void;
    sleep(milliseconds: number): void;
    write(...values: unknown[]): void;
    writeln(...values: unknown[]): void;
}

declare const $: Dollar;

type FileSystemEntry = File | Folder;
type FileFilter = string | ((entry: FileSystemEntry) => boolean);

interface File {
    readonly absoluteURI: string;
    readonly alias: boolean;
    readonly created: Date | null;
    readonly creator: string;
    readonly displayName: string;
    encoding: string;
    readonly eof: boolean;
    error: string;
    readonly exists: boolean;
    readonly fsName: string;
    readonly fullName: string;
    readonly hidden: boolean;
    readonly length: number;
    lineFeed: string;
    readonly localizedName: string;
    readonly modified: Date | null;
    readonly name: string;
    readonly parent: Folder | null;
    readonly path: string;
    readonly relativeURI: string;
    readonly type: string;

    changePath(path: string): boolean;
    close(): boolean;
    copy(target: File | string): boolean;
    createAlias(path: string): boolean;
    execute(): boolean;
    getRelativeURI(basePath?: string): string;
    open(mode: "a" | "e" | "r" | "w", type?: string, creator?: string): boolean;
    openDlg(prompt?: string, filter?: FileFilter, multiSelect?: false): FileSystemEntry | null;
    openDlg(prompt: string | undefined, filter: FileFilter | undefined, multiSelect: true): FileSystemEntry[] | null;
    read(characterCount?: number): string;
    readch(): string;
    readln(): string;
    remove(): boolean;
    rename(newName: string): boolean;
    resolve(): File | null;
    saveDlg(prompt?: string, filter?: string): File | null;
    seek(position: number, mode?: 0 | 1 | 2): boolean;
    tell(): number;
    write(...values: unknown[]): boolean;
    writeln(...values: unknown[]): boolean;
}

interface FileConstructor {
    (path?: string): File;
    new(path?: string): File;

    readonly fs: string;

    decode(uri: string): string;
    encode(name: string): string;
    isEncodingAvailable(name: string): boolean;
    openDialog(prompt?: string, filter?: FileFilter, multiSelect?: false): File | null;
    openDialog(prompt: string | undefined, filter: FileFilter | undefined, multiSelect: true): File[] | null;
    saveDialog(prompt?: string, filter?: string): File | null;
}

declare const File: FileConstructor;

interface Folder {
    readonly absoluteURI: string;
    readonly alias: boolean;
    readonly created: Date | null;
    readonly displayName: string;
    error: string;
    readonly exists: boolean;
    readonly fsName: string;
    readonly fullName: string;
    readonly localizedName: string;
    readonly modified: Date | null;
    readonly name: string;
    readonly parent: Folder | null;
    readonly path: string;
    readonly relativeURI: string;

    changePath(path: string): boolean;
    create(): boolean;
    execute(): boolean;
    getFiles(mask?: FileFilter): FileSystemEntry[] | null;
    getRelativeURI(basePath?: string): string;
    remove(): boolean;
    rename(newName: string): boolean;
    resolve(): Folder | null;
    selectDlg(prompt?: string): Folder | null;
}

interface FolderConstructor {
    (path?: string): Folder;
    new(path?: string): Folder;

    readonly appData: Folder;
    readonly appPackage: Folder;
    readonly commonFiles: Folder;
    current: Folder;
    readonly desktop: Folder;
    readonly fs: string;
    readonly myDocuments: Folder;
    readonly startup: Folder;
    readonly system: Folder;
    readonly temp: Folder;
    readonly trash: Folder;
    readonly userData: Folder;

    decode(uri: string): string;
    encode(name: string): string;
    isEncodingAvailable(name: string): boolean;
    selectDialog(prompt?: string): Folder | null;
}

declare const Folder: FolderConstructor;

interface UnitValue {
    baseUnit: UnitValue | null;
    type: string;
    value: number;

    as(unit: string): number;
    convert(unit: string): boolean;
    toString(): string;
    valueOf(): number;
}

interface UnitValueConstructor {
    (value: number, unit: string): UnitValue;
    (value: string): UnitValue;
    new(value: number, unit: string): UnitValue;
    new(value: string): UnitValue;
}

declare const UnitValue: UnitValueConstructor;

declare function alert(message: unknown, title?: string, errorIcon?: boolean): void;
declare function confirm(message: unknown, noAsDefault?: boolean, title?: string): boolean;
declare function isValid(value: unknown): boolean;
declare function localize(value: string, ...arguments_: unknown[]): string;
declare function prompt(message: unknown, preset?: string, title?: string): string | null;
