app.displayDialogs = DialogModes.NO;
app.preferences.rulerUnits = Units.PIXELS;

const photoshopDocument = app.documents.add(
    1024,
    1024,
    72,
    "Typings Fixture",
    NewDocumentMode.RGB,
    DocumentFill.TRANSPARENT,
    1,
    BitsPerChannelType.EIGHT,
    "sRGB IEC61966-2.1",
);

const photoshopLayer = photoshopDocument.artLayers.add();
photoshopLayer.name = "Artwork";
photoshopLayer.opacity = 75;
photoshopLayer.blendMode = BlendMode.MULTIPLY;
photoshopLayer.translate(UnitValue(10, "px"), 20);

const photoshopChannel = photoshopDocument.channels[0];
const photoshopChannelKind: ChannelType = photoshopChannel.kind;
photoshopChannel.kind = photoshopChannelKind;

const photoshopGroup = photoshopDocument.layerSets.add();
photoshopGroup.name = "Group";
photoshopLayer.move(photoshopGroup, ElementPlacement.INSIDE);

const photoshopColor = new SolidColor();
photoshopColor.rgb.red = 255;
photoshopColor.rgb.green = 128;
photoshopColor.rgb.blue = 0;

photoshopDocument.selection.select([
    [0, 0],
    [100, 0],
    [100, 100],
    [0, 100],
], SelectionType.REPLACE, 0, false);
photoshopDocument.selection.fill(photoshopColor, ColorBlendMode.NORMAL, 100, false);
photoshopDocument.selection.stroke(photoshopColor, 1, StrokeLocation.INSIDE);
photoshopDocument.selection.deselect();

const photoshopSaveFile = File("~/Desktop/typings-fixture.psd");
const photoshopSaveOptions = new PhotoshopSaveOptions();
photoshopSaveOptions.layers = true;
photoshopDocument.saveAs(photoshopSaveFile, photoshopSaveOptions, true, Extension.LOWERCASE);

const photoshopJpegOptions = new JPEGSaveOptions();
photoshopJpegOptions.quality = 10;
photoshopJpegOptions.formatOptions = FormatOptions.STANDARDBASELINE;
photoshopDocument.saveAs(File("~/Desktop/typings-fixture.jpg"), photoshopJpegOptions, true);

const photoshopExportOptions = new ExportOptionsSaveForWeb();
photoshopExportOptions.format = SaveDocumentType.PNG;
photoshopExportOptions.transparency = true;
photoshopDocument.exportDocument(
    File("~/Desktop/typings-fixture.png"),
    ExportType.SAVEFORWEB,
    photoshopExportOptions,
);

const photoshopEvent = charIDToTypeID("Mk  ");
const photoshopClass = stringIDToTypeID("layer");
const photoshopDescriptor = new ActionDescriptor();
const photoshopReference = new ActionReference();
const photoshopList = new ActionList();
photoshopReference.putClass(photoshopClass);
photoshopDescriptor.putReference(charIDToTypeID("null"), photoshopReference);
photoshopList.putString("fixture");
photoshopDescriptor.putList(stringIDToTypeID("items"), photoshopList);
executeAction(photoshopEvent, photoshopDescriptor, DialogModes.NO);

// @ts-expect-error Enum families are intentionally not interchangeable.
photoshopDocument.close(DialogModes.NO);

// @ts-expect-error Photoshop documents can only be opened from an ExtendScript File.
app.open("~/Desktop/typings-fixture.psd");

// @ts-expect-error Layer names are strings.
photoshopLayer.name = 42;
