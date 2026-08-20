const runtimeFileFromCall = File("~/input.txt");
const runtimeFileFromConstructor = new File("~/output.txt");

if (runtimeFileFromCall.open("r")) {
    const runtimeContents: string = runtimeFileFromCall.read();
    $.writeln(runtimeContents);
    runtimeFileFromCall.close();
}

if (runtimeFileFromConstructor.open("w")) {
    runtimeFileFromConstructor.encoding = "UTF-8";
    runtimeFileFromConstructor.writeln("saved");
    runtimeFileFromConstructor.close();
}

const runtimeFolderFromCall = Folder("~/Documents");
const runtimeFolderFromConstructor = new Folder(Folder.temp.fullName);
const runtimeEntries: FileSystemEntry[] | null = runtimeFolderFromCall.getFiles("*.jsx");
const runtimePixels = UnitValue(64, "px");
const runtimeInches = new UnitValue("2 in");
const runtimePoints: number = runtimeInches.as("pt");

$.writeln(runtimeFolderFromConstructor.fsName, runtimeEntries, runtimePixels, runtimePoints);
localize("$$$/DCCTool/Status=Ready");
isValid(runtimeFileFromCall);

// @ts-expect-error Absolute URIs are read-only runtime properties.
runtimeFileFromCall.absoluteURI = "file:///replacement";

// @ts-expect-error File.open only accepts ExtendScript file modes.
runtimeFileFromCall.open("read");

// @ts-expect-error Node globals must not leak into the ExtendScript project.
process.cwd();

// @ts-expect-error Browser globals must not leak into the ExtendScript project.
document.createElement("canvas");

// @ts-expect-error UXP globals are not part of ExtendScript.
uxp.storage.localFileSystem;

// @ts-expect-error ScriptUI is outside the first typings baseline.
new Window("dialog");

// @ts-expect-error Cross-application messaging is outside the first typings baseline.
new BridgeTalk();

// @ts-expect-error Socket is outside the first typings baseline.
new Socket();

// @ts-expect-error Native external libraries are outside the first typings baseline.
new ExternalObject("lib:test");
