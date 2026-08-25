/**
 * Development-only ambient declarations for the Photoshop ExtendScript DOM.
 *
 * Source: Adobe Photoshop JavaScript Scripting Reference 2020.
 * Knowledge revision: ab5e4e3e53a42fad08e1225a22a991bb1ffe73f6.
 * Documentation baseline: Photoshop 2020. This is not a minimum-version or host-compatibility claim.
 */

interface PhotoshopEnumerator<Name extends string> extends Enumerator {
    readonly __photoshopEnumeratorBrand: Name;
}

type PhotoshopUnit = number | UnitValue;
type PhotoshopBounds = [UnitValue, UnitValue, UnitValue, UnitValue];
type PhotoshopPoint = [number, number];
type PhotoshopSelectionRegion = PhotoshopPoint[];

type DialogModes = PhotoshopEnumerator<"DialogModes">;
declare const DialogModes: {
    readonly ALL: DialogModes;
    readonly ERROR: DialogModes;
    readonly NO: DialogModes;
};

type Units = PhotoshopEnumerator<"Units">;
declare const Units: {
    readonly CM: Units;
    readonly INCHES: Units;
    readonly MM: Units;
    readonly PERCENT: Units;
    readonly PICAS: Units;
    readonly PIXELS: Units;
    readonly POINTS: Units;
};

type TypeUnits = PhotoshopEnumerator<"TypeUnits">;
declare const TypeUnits: {
    readonly MM: TypeUnits;
    readonly PIXELS: TypeUnits;
    readonly POINTS: TypeUnits;
};

type NewDocumentMode = PhotoshopEnumerator<"NewDocumentMode">;
declare const NewDocumentMode: {
    readonly BITMAP: NewDocumentMode;
    readonly CMYK: NewDocumentMode;
    readonly GRAYSCALE: NewDocumentMode;
    readonly LAB: NewDocumentMode;
    readonly RGB: NewDocumentMode;
};

type DocumentMode = PhotoshopEnumerator<"DocumentMode">;
declare const DocumentMode: {
    readonly BITMAP: DocumentMode;
    readonly CMYK: DocumentMode;
    readonly DUOTONE: DocumentMode;
    readonly GRAYSCALE: DocumentMode;
    readonly INDEXEDCOLOR: DocumentMode;
    readonly LAB: DocumentMode;
    readonly MULTICHANNEL: DocumentMode;
    readonly RGB: DocumentMode;
};

type DocumentFill = PhotoshopEnumerator<"DocumentFill">;
declare const DocumentFill: {
    readonly BACKGROUNDCOLOR: DocumentFill;
    readonly TRANSPARENT: DocumentFill;
    readonly WHITE: DocumentFill;
};

type BitsPerChannelType = PhotoshopEnumerator<"BitsPerChannelType">;
declare const BitsPerChannelType: {
    readonly EIGHT: BitsPerChannelType;
    readonly ONE: BitsPerChannelType;
    readonly SIXTEEN: BitsPerChannelType;
    readonly THIRTYTWO: BitsPerChannelType;
};

type ChannelType = PhotoshopEnumerator<"ChannelType">;
declare const ChannelType: {
    readonly COMPONENT: ChannelType;
    readonly MASKEDAREA: ChannelType;
    readonly SELECTEDAREA: ChannelType;
    readonly SPOTCOLOR: ChannelType;
};

type SaveOptions = PhotoshopEnumerator<"SaveOptions">;
declare const SaveOptions: {
    readonly DONOTSAVECHANGES: SaveOptions;
    readonly PROMPTTOSAVECHANGES: SaveOptions;
    readonly SAVECHANGES: SaveOptions;
};

type Extension = PhotoshopEnumerator<"Extension">;
declare const Extension: {
    readonly LOWERCASE: Extension;
    readonly UPPERCASE: Extension;
};

type ElementPlacement = PhotoshopEnumerator<"ElementPlacement">;
declare const ElementPlacement: {
    readonly INSIDE: ElementPlacement;
    readonly PLACEAFTER: ElementPlacement;
    readonly PLACEATBEGINNING: ElementPlacement;
    readonly PLACEATEND: ElementPlacement;
    readonly PLACEBEFORE: ElementPlacement;
};

type LayerKind = PhotoshopEnumerator<"LayerKind">;
declare const LayerKind: {
    readonly BLACKANDWHITE: LayerKind;
    readonly BRIGHTNESSCONTRAST: LayerKind;
    readonly CHANNELMIXER: LayerKind;
    readonly COLORBALANCE: LayerKind;
    readonly CURVES: LayerKind;
    readonly EXPOSURE: LayerKind;
    readonly GRADIENTFILL: LayerKind;
    readonly GRADIENTMAP: LayerKind;
    readonly HUESATURATION: LayerKind;
    readonly INVERSION: LayerKind;
    readonly NORMAL: LayerKind;
    readonly PATTERNFILL: LayerKind;
    readonly PHOTOFILTER: LayerKind;
    readonly POSTERIZE: LayerKind;
    readonly SELECTIVECOLOR: LayerKind;
    readonly SMARTOBJECT: LayerKind;
    readonly SOLIDFILL: LayerKind;
    readonly TEXT: LayerKind;
    readonly THRESHOLD: LayerKind;
    readonly VIBRANCE: LayerKind;
    readonly VIDEO: LayerKind;
};

type BlendMode = PhotoshopEnumerator<"BlendMode">;
declare const BlendMode: {
    readonly COLOR: BlendMode;
    readonly COLORBURN: BlendMode;
    readonly COLORDODGE: BlendMode;
    readonly DARKEN: BlendMode;
    readonly DARKERCOLOR: BlendMode;
    readonly DIFFERENCE: BlendMode;
    readonly DISSOLVE: BlendMode;
    readonly DIVIDE: BlendMode;
    readonly EXCLUSION: BlendMode;
    readonly HARDLIGHT: BlendMode;
    readonly HARDMIX: BlendMode;
    readonly HUE: BlendMode;
    readonly LIGHTEN: BlendMode;
    readonly LIGHTERCOLOR: BlendMode;
    readonly LINEARBURN: BlendMode;
    readonly LINEARDODGE: BlendMode;
    readonly LINEARLIGHT: BlendMode;
    readonly LUMINOSITY: BlendMode;
    readonly MULTIPLY: BlendMode;
    readonly NORMAL: BlendMode;
    readonly OVERLAY: BlendMode;
    readonly PASSTHROUGH: BlendMode;
    readonly PINLIGHT: BlendMode;
    readonly SATURATION: BlendMode;
    readonly SCREEN: BlendMode;
    readonly SOFTLIGHT: BlendMode;
    readonly SUBTRACT: BlendMode;
    readonly VIVIDLIGHT: BlendMode;
};

type ColorBlendMode = PhotoshopEnumerator<"ColorBlendMode">;
declare const ColorBlendMode: {
    readonly COLOR: ColorBlendMode;
    readonly COLORBURN: ColorBlendMode;
    readonly COLORDODGE: ColorBlendMode;
    readonly DARKEN: ColorBlendMode;
    readonly DIFFERENCE: ColorBlendMode;
    readonly DISSOLVE: ColorBlendMode;
    readonly EXCLUSION: ColorBlendMode;
    readonly HARDLIGHT: ColorBlendMode;
    readonly HUE: ColorBlendMode;
    readonly LIGHTEN: ColorBlendMode;
    readonly LINEARBURN: ColorBlendMode;
    readonly LINEARDODGE: ColorBlendMode;
    readonly LINEARLIGHT: ColorBlendMode;
    readonly LUMINOSITY: ColorBlendMode;
    readonly MULTIPLY: ColorBlendMode;
    readonly NORMAL: ColorBlendMode;
    readonly OVERLAY: ColorBlendMode;
    readonly PINLIGHT: ColorBlendMode;
    readonly SATURATION: ColorBlendMode;
    readonly SCREEN: ColorBlendMode;
    readonly SOFTLIGHT: ColorBlendMode;
    readonly VIVIDLIGHT: ColorBlendMode;
};

type SelectionType = PhotoshopEnumerator<"SelectionType">;
declare const SelectionType: {
    readonly DIMINISH: SelectionType;
    readonly EXTEND: SelectionType;
    readonly INTERSECT: SelectionType;
    readonly REPLACE: SelectionType;
};

type StrokeLocation = PhotoshopEnumerator<"StrokeLocation">;
declare const StrokeLocation: {
    readonly CENTER: StrokeLocation;
    readonly INSIDE: StrokeLocation;
    readonly OUTSIDE: StrokeLocation;
};

type ResampleMethod = PhotoshopEnumerator<"ResampleMethod">;
declare const ResampleMethod: {
    readonly AUTOMATIC: ResampleMethod;
    readonly BICUBIC: ResampleMethod;
    readonly BICUBICSHARPER: ResampleMethod;
    readonly BICUBICSMOOTHER: ResampleMethod;
    readonly BILINEAR: ResampleMethod;
    readonly NEARESTNEIGHBOR: ResampleMethod;
    readonly NONE: ResampleMethod;
    readonly PRESERVEDETAILS: ResampleMethod;
};

type AnchorPosition = PhotoshopEnumerator<"AnchorPosition">;
declare const AnchorPosition: {
    readonly BOTTOMCENTER: AnchorPosition;
    readonly BOTTOMLEFT: AnchorPosition;
    readonly BOTTOMRIGHT: AnchorPosition;
    readonly MIDDLECENTER: AnchorPosition;
    readonly MIDDLELEFT: AnchorPosition;
    readonly MIDDLERIGHT: AnchorPosition;
    readonly TOPCENTER: AnchorPosition;
    readonly TOPLEFT: AnchorPosition;
    readonly TOPRIGHT: AnchorPosition;
};

type Direction = PhotoshopEnumerator<"Direction">;
declare const Direction: {
    readonly HORIZONTAL: Direction;
    readonly VERTICAL: Direction;
};

type RasterizeType = PhotoshopEnumerator<"RasterizeType">;
declare const RasterizeType: {
    readonly ENTIRELAYER: RasterizeType;
    readonly FILLCONTENT: RasterizeType;
    readonly LAYERCLIPPINGPATH: RasterizeType;
    readonly LINKEDLAYERS: RasterizeType;
    readonly SHAPE: RasterizeType;
    readonly TEXTCONTENTS: RasterizeType;
};

type ExportType = PhotoshopEnumerator<"ExportType">;
declare const ExportType: {
    readonly ILLUSTRATORPATHS: ExportType;
    readonly SAVEFORWEB: ExportType;
};

type SaveDocumentType = PhotoshopEnumerator<"SaveDocumentType">;
declare const SaveDocumentType: {
    readonly BMP: SaveDocumentType;
    readonly COMPUSERVEGIF: SaveDocumentType;
    readonly JPEG: SaveDocumentType;
    readonly PHOTOSHOP: SaveDocumentType;
    readonly PNG: SaveDocumentType;
    readonly TARGA: SaveDocumentType;
    readonly TIFF: SaveDocumentType;
};

type MatteType = PhotoshopEnumerator<"MatteType">;
declare const MatteType: {
    readonly BACKGROUND: MatteType;
    readonly BLACK: MatteType;
    readonly FOREGROUND: MatteType;
    readonly NETSCAPE: MatteType;
    readonly NONE: MatteType;
    readonly SEMIGRAY: MatteType;
    readonly WHITE: MatteType;
};

type FormatOptions = PhotoshopEnumerator<"FormatOptions">;
declare const FormatOptions: {
    readonly OPTIMIZEDBASELINE: FormatOptions;
    readonly PROGRESSIVE: FormatOptions;
    readonly STANDARDBASELINE: FormatOptions;
};

type TIFFEncoding = PhotoshopEnumerator<"TIFFEncoding">;
declare const TIFFEncoding: {
    readonly JPEG: TIFFEncoding;
    readonly NONE: TIFFEncoding;
    readonly TIFFLZW: TIFFEncoding;
    readonly TIFFZIP: TIFFEncoding;
};

type ByteOrder = PhotoshopEnumerator<"ByteOrder">;
declare const ByteOrder: {
    readonly IBM: ByteOrder;
    readonly MACOS: ByteOrder;
};

type LayerCompression = PhotoshopEnumerator<"LayerCompression">;
declare const LayerCompression: {
    readonly RLE: LayerCompression;
    readonly ZIP: LayerCompression;
};

type PDFEncoding = PhotoshopEnumerator<"PDFEncoding">;
declare const PDFEncoding: {
    readonly JPEG: PDFEncoding;
    readonly JPEG2000: PDFEncoding;
    readonly NONE: PDFEncoding;
    readonly PDFZIP: PDFEncoding;
};

type ColorReductionType = PhotoshopEnumerator<"ColorReductionType">;
declare const ColorReductionType: {
    readonly ADAPTIVE: ColorReductionType;
    readonly BLACKWHITE: ColorReductionType;
    readonly CUSTOM: ColorReductionType;
    readonly GRAYSCALE: ColorReductionType;
    readonly MACINTOSH: ColorReductionType;
    readonly PERCEPTUAL: ColorReductionType;
    readonly RESTRICTIVE: ColorReductionType;
    readonly SELECTIVE: ColorReductionType;
    readonly WINDOWS: ColorReductionType;
};

type PurgeTarget = PhotoshopEnumerator<"PurgeTarget">;
declare const PurgeTarget: {
    readonly ALLCACHES: PurgeTarget;
    readonly CLIPBOARDCACHE: PurgeTarget;
    readonly HISTORYCACHES: PurgeTarget;
    readonly UNDOCACHES: PurgeTarget;
};

type DescValueType = PhotoshopEnumerator<"DescValueType">;
declare const DescValueType: {
    readonly ALIASTYPE: DescValueType;
    readonly BOOLEANTYPE: DescValueType;
    readonly CLASSTYPE: DescValueType;
    readonly DOUBLETYPE: DescValueType;
    readonly ENUMERATEDTYPE: DescValueType;
    readonly INTEGERTYPE: DescValueType;
    readonly LARGEINTEGERTYPE: DescValueType;
    readonly LISTTYPE: DescValueType;
    readonly OBJECTTYPE: DescValueType;
    readonly RAWTYPE: DescValueType;
    readonly REFERENCETYPE: DescValueType;
    readonly STRINGTYPE: DescValueType;
    readonly UNITDOUBLE: DescValueType;
};

type ReferenceFormType = PhotoshopEnumerator<"ReferenceFormType">;
declare const ReferenceFormType: {
    readonly CLASSTYPE: ReferenceFormType;
    readonly ENUMERATED: ReferenceFormType;
    readonly IDENTIFIER: ReferenceFormType;
    readonly INDEX: ReferenceFormType;
    readonly NAME: ReferenceFormType;
    readonly OFFSET: ReferenceFormType;
    readonly PROPERTY: ReferenceFormType;
};

interface Preferences {
    interpolation: ResampleMethod;
    rulerUnits: Units;
    readonly typename: string;
    typeUnits: TypeUnits;
}

interface Application {
    activeDocument: Document;
    backgroundColor: SolidColor;
    displayDialogs: DialogModes;
    readonly documents: Documents;
    foregroundColor: SolidColor;
    readonly freeMemory: number;
    readonly locale: string;
    readonly name: string;
    readonly path: File;
    readonly preferences: Preferences;
    readonly typename: string;
    readonly version: string;

    bringToFront(): void;
    charIDToTypeID(characterID: string): number;
    doAction(action: string, actionSet: string): void;
    executeAction(eventID: number, descriptor?: ActionDescriptor, displayDialogs?: DialogModes): ActionDescriptor;
    executeActionGet(reference: ActionReference): ActionDescriptor;
    load(document: File): void;
    open(document: File): Document;
    purge(target: PurgeTarget): void;
    refresh(): void;
    runMenuItem(menuID: number): void;
    stringIDToTypeID(stringID: string): number;
    typeIDToCharID(typeID: number): string;
    typeIDToStringID(typeID: number): string;
}

declare const app: Application;

interface Documents {
    readonly [index: number]: Document;
    readonly length: number;
    readonly parent: Application;
    readonly typename: string;

    add(
        width?: PhotoshopUnit,
        height?: PhotoshopUnit,
        resolution?: number,
        name?: string,
        mode?: NewDocumentMode,
        initialFill?: DocumentFill,
        pixelAspectRatio?: number,
        bitsPerChannel?: BitsPerChannelType,
        colorProfileName?: string,
    ): Document;
    getByName(name: string): Document;
}

type PhotoshopFileSaveOptions =
    | JPEGSaveOptions
    | LargeDocumentFormatSaveOptions
    | PDFSaveOptions
    | PhotoshopSaveOptions
    | PNGSaveOptions
    | TiffSaveOptions;

interface Channel {
    kind: ChannelType;
    name: string;
    readonly parent: Document;
    readonly typename: string;
}

interface Channels {
    readonly [index: number]: Channel;
    readonly length: number;
    readonly parent: Document;
    readonly typename: string;

    add(): Channel;
    getByName(name: string): Channel;
    removeAll(): void;
}

interface Document {
    activeLayer: ArtLayer | LayerSet;
    readonly artLayers: ArtLayers;
    readonly backgroundLayer: ArtLayer;
    bitsPerChannel: BitsPerChannelType;
    readonly channels: Channels;
    colorProfileName: string;
    readonly fullName: File;
    readonly height: UnitValue;
    readonly layers: Layers;
    readonly layerSets: LayerSets;
    readonly mode: DocumentMode;
    readonly name: string;
    readonly parent: Application;
    readonly path: Folder;
    pixelAspectRatio: number;
    quickMaskMode: boolean;
    readonly resolution: number;
    readonly saved: boolean;
    readonly selection: Selection;
    readonly typename: string;
    readonly width: UnitValue;

    close(saving?: SaveOptions): void;
    crop(bounds: PhotoshopBounds, angle?: number, width?: PhotoshopUnit, height?: PhotoshopUnit): void;
    duplicate(name?: string, mergeLayersOnly?: boolean): Document;
    exportDocument(exportIn: File, exportAs: ExportType, options?: ExportOptionsSaveForWeb): void;
    flatten(): void;
    flipCanvas(direction: Direction): void;
    mergeVisibleLayers(): ArtLayer;
    paste(intoSelection?: boolean): ArtLayer;
    resizeCanvas(width?: PhotoshopUnit, height?: PhotoshopUnit, anchor?: AnchorPosition): void;
    resizeImage(
        width?: PhotoshopUnit,
        height?: PhotoshopUnit,
        resolution?: number,
        resampleMethod?: ResampleMethod,
        amount?: number,
    ): void;
    rotateCanvas(angle: number): void;
    save(): void;
    saveAs(
        saveIn: File,
        options?: PhotoshopFileSaveOptions,
        asCopy?: boolean,
        extensionType?: Extension,
    ): void;
}

interface Layer {
    allLocked: boolean;
    blendMode: BlendMode;
    readonly bounds: PhotoshopBounds;
    name: string;
    opacity: number;
    readonly parent: Document | LayerSet;
    readonly typename: string;
    visible: boolean;

    duplicate(relativeObject?: Layer, insertionLocation?: ElementPlacement): Layer;
    move(relativeObject: Layer, insertionLocation: ElementPlacement): void;
    remove(): void;
    translate(deltaX?: PhotoshopUnit, deltaY?: PhotoshopUnit): void;
}

interface ArtLayer extends Layer {
    fillOpacity: number;
    grouped: boolean;
    isBackgroundLayer: boolean;
    kind: LayerKind;
    pixelsLocked: boolean;
    positionLocked: boolean;
    transparentPixelsLocked: boolean;

    applyGaussianBlur(radius: number): void;
    duplicate(relativeObject?: Layer, insertionLocation?: ElementPlacement): ArtLayer;
    link(withLayer: ArtLayer): void;
    merge(): ArtLayer;
    rasterize(target: RasterizeType): void;
    resize(horizontal: number, vertical: number, anchor?: AnchorPosition): void;
    rotate(angle: number, anchor?: AnchorPosition): void;
    unlink(): void;
}

interface LayerSet extends Layer {
    readonly artLayers: ArtLayers;
    readonly layerSets: LayerSets;
    readonly layers: Layers;

    duplicate(relativeObject?: Layer, insertionLocation?: ElementPlacement): LayerSet;
    merge(): ArtLayer;
}

interface ArtLayers {
    readonly [index: number]: ArtLayer;
    readonly length: number;
    readonly parent: Document | LayerSet;
    readonly typename: string;

    add(): ArtLayer;
    getByName(name: string): ArtLayer;
    removeAll(): void;
}

interface LayerSets {
    readonly [index: number]: LayerSet;
    readonly length: number;
    readonly parent: Document | LayerSet;
    readonly typename: string;

    add(): LayerSet;
    getByName(name: string): LayerSet;
    removeAll(): void;
}

interface Layers {
    readonly [index: number]: ArtLayer | LayerSet;
    readonly length: number;
    readonly parent: Document | LayerSet;
    readonly typename: string;

    getByName(name: string): ArtLayer | LayerSet;
}

interface Selection {
    readonly bounds: PhotoshopBounds;
    readonly parent: Document;
    readonly typename: string;

    clear(): void;
    contract(by: number): void;
    copy(merge?: boolean): void;
    cut(): void;
    deselect(): void;
    expand(by: number): void;
    feather(by: number): void;
    fill(color: SolidColor, mode?: ColorBlendMode, opacity?: number, preserveTransparency?: boolean): void;
    grow(tolerance?: number, antiAlias?: boolean): void;
    invert(): void;
    select(
        region: PhotoshopSelectionRegion,
        type?: SelectionType,
        feather?: number,
        antiAlias?: boolean,
    ): void;
    selectAll(): void;
    similar(tolerance?: number, antiAlias?: boolean): void;
    smooth(by: number): void;
    stroke(
        color: SolidColor,
        width: number,
        location?: StrokeLocation,
        mode?: ColorBlendMode,
        opacity?: number,
        preserveTransparency?: boolean,
    ): void;
    translate(deltaX?: PhotoshopUnit, deltaY?: PhotoshopUnit): void;
    translateBoundary(deltaX?: PhotoshopUnit, deltaY?: PhotoshopUnit): void;
}

interface SolidColor {
    cmyk: CMYKColor;
    gray: GrayColor;
    hsb: HSBColor;
    lab: LabColor;
    rgb: RGBColor;
    readonly typename: string;

    isEqual(color: SolidColor): boolean;
    nearestWebColor(): SolidColor;
}

declare const SolidColor: { new(): SolidColor };

interface RGBColor {
    blue: number;
    green: number;
    hexValue: string;
    red: number;
    readonly typename: string;
}

declare const RGBColor: { new(): RGBColor };

interface CMYKColor {
    black: number;
    cyan: number;
    magenta: number;
    readonly typename: string;
    yellow: number;
}

declare const CMYKColor: { new(): CMYKColor };

interface GrayColor {
    gray: number;
    readonly typename: string;
}

declare const GrayColor: { new(): GrayColor };

interface HSBColor {
    brightness: number;
    hue: number;
    saturation: number;
    readonly typename: string;
}

declare const HSBColor: { new(): HSBColor };

interface LabColor {
    a: number;
    b: number;
    l: number;
    readonly typename: string;
}

declare const LabColor: { new(): LabColor };

interface PhotoshopSaveOptions {
    alphaChannels: boolean;
    annotations: boolean;
    embedColorProfile: boolean;
    layers: boolean;
    spotColors: boolean;
    readonly typename: string;
}

declare const PhotoshopSaveOptions: { new(): PhotoshopSaveOptions };

interface LargeDocumentFormatSaveOptions extends PhotoshopSaveOptions {}

declare const LargeDocumentFormatSaveOptions: { new(): LargeDocumentFormatSaveOptions };

interface JPEGSaveOptions {
    embedColorProfile: boolean;
    formatOptions: FormatOptions;
    matte: MatteType;
    quality: number;
    scans: number;
    readonly typename: string;
}

declare const JPEGSaveOptions: { new(): JPEGSaveOptions };

interface PNGSaveOptions {
    compression: number;
    interlaced: boolean;
    readonly typename: string;
}

declare const PNGSaveOptions: { new(): PNGSaveOptions };

interface TiffSaveOptions {
    alphaChannels: boolean;
    annotations: boolean;
    byteOrder: ByteOrder;
    embedColorProfile: boolean;
    imageCompression: TIFFEncoding;
    interleaveChannels: boolean;
    jpegQuality: number;
    layerCompression: LayerCompression;
    layers: boolean;
    saveImagePyramid: boolean;
    spotColors: boolean;
    transparency: boolean;
    readonly typename: string;
}

declare const TiffSaveOptions: { new(): TiffSaveOptions };

interface PDFSaveOptions {
    alphaChannels: boolean;
    annotations: boolean;
    embedColorProfile: boolean;
    encoding: PDFEncoding;
    jpegQuality: number;
    layers: boolean;
    preserveEditing: boolean;
    spotColors: boolean;
    readonly typename: string;
}

declare const PDFSaveOptions: { new(): PDFSaveOptions };

interface ExportOptionsSaveForWeb {
    blur: number;
    colorReduction: ColorReductionType;
    colors: number;
    convertToSRGB: boolean;
    format: SaveDocumentType;
    includeProfile: boolean;
    interlaced: boolean;
    lossless: boolean;
    matteColor: RGBColor;
    optimized: boolean;
    quality: number;
    transparency: boolean;
    readonly typename: string;
}

declare const ExportOptionsSaveForWeb: { new(): ExportOptionsSaveForWeb };

interface ActionDescriptor {
    readonly count: number;
    readonly typename: string;

    clear(): void;
    erase(key: number): void;
    fromStream(value: string): void;
    getBoolean(key: number): boolean;
    getClass(key: number): number;
    getData(key: number): string;
    getDouble(key: number): number;
    getEnumerationType(key: number): number;
    getEnumerationValue(key: number): number;
    getInteger(key: number): number;
    getKey(index: number): number;
    getLargeInteger(key: number): number;
    getList(key: number): ActionList;
    getObjectType(key: number): number;
    getObjectValue(key: number): ActionDescriptor;
    getPath(key: number): File;
    getReference(key: number): ActionReference;
    getString(key: number): string;
    getType(key: number): DescValueType;
    getUnitDoubleType(key: number): number;
    getUnitDoubleValue(key: number): number;
    hasKey(key: number): boolean;
    isEqual(other: ActionDescriptor): boolean;
    putBoolean(key: number, value: boolean): void;
    putClass(key: number, value: number): void;
    putData(key: number, value: string): void;
    putDouble(key: number, value: number): void;
    putEnumerated(key: number, type: number, value: number): void;
    putInteger(key: number, value: number): void;
    putLargeInteger(key: number, value: number): void;
    putList(key: number, value: ActionList): void;
    putObject(key: number, classID: number, value: ActionDescriptor): void;
    putPath(key: number, value: File): void;
    putReference(key: number, value: ActionReference): void;
    putString(key: number, value: string): void;
    putUnitDouble(key: number, unitID: number, value: number): void;
    toStream(): string;
}

declare const ActionDescriptor: { new(): ActionDescriptor };

interface ActionList {
    readonly count: number;
    readonly typename: string;

    clear(): void;
    getBoolean(index: number): boolean;
    getClass(index: number): number;
    getData(index: number): string;
    getDouble(index: number): number;
    getEnumerationType(index: number): number;
    getEnumerationValue(index: number): number;
    getInteger(index: number): number;
    getLargeInteger(index: number): number;
    getList(index: number): ActionList;
    getObjectType(index: number): number;
    getObjectValue(index: number): ActionDescriptor;
    getPath(index: number): File;
    getReference(index: number): ActionReference;
    getString(index: number): string;
    getType(index: number): DescValueType;
    getUnitDoubleType(index: number): number;
    getUnitDoubleValue(index: number): number;
    putBoolean(value: boolean): void;
    putClass(value: number): void;
    putData(value: string): void;
    putDouble(value: number): void;
    putEnumerated(type: number, value: number): void;
    putInteger(value: number): void;
    putLargeInteger(value: number): void;
    putList(value: ActionList): void;
    putObject(classID: number, value: ActionDescriptor): void;
    putPath(value: File): void;
    putReference(value: ActionReference): void;
    putString(value: string): void;
    putUnitDouble(unitID: number, value: number): void;
}

declare const ActionList: { new(): ActionList };

interface ActionReference {
    readonly typename: string;

    getContainer(): ActionReference;
    getDesiredClass(): number;
    getEnumeratedType(): number;
    getEnumeratedValue(): number;
    getForm(): ReferenceFormType;
    getIdentifier(): number;
    getIndex(): number;
    getName(): string;
    getOffset(): number;
    getProperty(): number;
    putClass(desiredClass: number): void;
    putEnumerated(desiredClass: number, enumType: number, value: number): void;
    putIdentifier(desiredClass: number, value: number): void;
    putIndex(desiredClass: number, value: number): void;
    putName(desiredClass: number, value: string): void;
    putOffset(desiredClass: number, value: number): void;
    putProperty(desiredClass: number, value: number): void;
}

declare const ActionReference: { new(): ActionReference };

declare function charIDToTypeID(characterID: string): number;
declare function executeAction(
    eventID: number,
    descriptor?: ActionDescriptor,
    displayDialogs?: DialogModes,
): ActionDescriptor;
declare function executeActionGet(reference: ActionReference): ActionDescriptor;
declare function open(document: File): Document;
declare function stringIDToTypeID(stringID: string): number;
declare function typeIDToCharID(typeID: number): string;
declare function typeIDToStringID(typeID: number): string;
