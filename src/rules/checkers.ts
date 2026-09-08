import { compareHostVersions } from "../extendscript/metadata.ts";
import type {
    LexiconCheckResponse,
    LexiconLanguageTag,
    LexiconService,
    RuleAssertion,
    RuleCondition,
    RuleCollectorResult,
    RuleHostServices,
    RuleIcon,
    RuleManifest,
    RuleResult,
    RuleStatus,
} from "./types.ts";

export interface RuleEvaluationInput {
    manifest: RuleManifest;
    collector: RuleCollectorResult;
    parameterOverrides?: Record<string, unknown>;
    hostServices?: RuleHostServices;
}

type Checker = (
    input: RuleEvaluationInput,
    parameters: Record<string, unknown>,
) => RuleResult | Promise<RuleResult>;

type ActualValidator = (actual: unknown) => string | undefined;

interface CheckerDefinition {
    validateActual: ActualValidator;
    evaluate: Checker;
}

interface ResolvedLexiconCapability {
    service: LexiconService;
    requestedLanguageTag: LexiconLanguageTag;
    languageTag: LexiconLanguageTag;
    fallbackUsed: boolean;
}

interface NormalizedLexiconResponse {
    version: string;
    results: Map<string, boolean>;
    unknownTerms: string[];
}

const DEFAULT_LEXICON_LANGUAGE: LexiconLanguageTag = "en-US";
const COPY_NAME_SUFFIX = / (?:copy|\u526f\u672c|\u62f7\u8d1d)(?: [1-9][0-9]*)?$/;

const CHECKERS: Record<string, CheckerDefinition> = {
    "host.version": checker(validateHostVersionActual, evaluateHostVersion),
    "photoshop.qa.extIsLowercase": checker(validateFilePartsActual, evaluateExtension),
    "photoshop.qa.psVersion": checker(validatePhotoshopVersionActual, evaluatePhotoshopVersion),
    "photoshop.qa.resolutionCheck": checker(validateResolutionActual, evaluateResolution),
    "photoshop.qa.colorModeCheck": checker(validateColorModeActual, evaluateColorMode),
    "photoshop.qa.alphaBitCount": checker(validateAlphaBitsActual, evaluateAlphaBits),
    "photoshop.qa.backgroundExist": checker(validateBackgroundActual, evaluateBackground),
    "photoshop.qa.totalLayers": checker(validateTotalLayersActual, evaluateTotalLayers),
    "photoshop.qa.layerNamingCheck": checker(validateNamedNodeArrayActual, evaluateLayerNaming),
    "photoshop.qa.layerNamingMeaningCheck": checker(validateNamedNodeArrayActual, evaluateLayerNamingMeaning),
    "photoshop.qa.layerNameingCopyCheck": checker(validateCopyNamesActual, evaluateLayerNameCopies),
    "photoshop.qa.hasEmptyLayer": checker(validateBoundedLayersActual, evaluateEmptyLayers),
    "photoshop.qa.hasHiddenLayer": checker(validateHiddenLayersActual, evaluateHiddenLayers),
    "photoshop.qa.hasOverSizeLayer": checker(validateOversizeLayersActual, evaluateOversizeLayers),
    "photoshop.qa.zeroFillOpacityLayer": checker(validateOpacityLayersActual, evaluateTransparentLayers),
    "photoshop.qa.colorThresholdValue": checker(validateColorThresholdActual, evaluateColorThreshold),
    "photoshop.qa.isTgaRLE": checker(validateTgaActual, evaluateTgaRle),
    "photoshop.qa.isGray": checker(validateGrayActual, evaluateGray),
    "photoshop.qa.hasTransparencyPixel": checker(validateTransparencyActual, evaluateTransparencyPixels),
    "photoshop.qa.namingWithSpace": checker(validateFilePartsActual, evaluateNamingWithSpace),
};

export function hasChecker(key: string): boolean {
    return key in CHECKERS;
}

export async function evaluateRule(input: RuleEvaluationInput): Promise<RuleResult> {
    const resolved = resolveRuleParameters(input.manifest, input.parameterOverrides ?? {});
    if (resolved.error !== undefined) {
        return result(input, "error", "error", resolved.error.message, {
            error: resolved.error,
        });
    }
    const definition = CHECKERS[input.manifest.checker];
    if (definition === undefined) {
        return result(input, "error", "error", `Unknown checker: ${input.manifest.checker}`, {
            error: { code: "CHECKER_NOT_FOUND", message: `Unknown checker: ${input.manifest.checker}` },
        });
    }
    const unavailable = createCapabilityUnavailableResult(input.manifest, input.hostServices);
    if (unavailable !== undefined) {
        return unavailable;
    }
    const contractError = definition.validateActual(input.collector.actual);
    if (contractError !== undefined) {
        return result(input, "error", "error", "The collector returned data that does not match its Checker contract.", {
            error: { code: "COLLECTOR_CONTRACT_INVALID", message: contractError },
        });
    }
    if (input.manifest.appliesWhen !== undefined
        && !evaluateCondition(input.collector.actual, input.manifest.appliesWhen)) {
        return result(input, "skip", "info", "This rule does not apply to the current target.", {
            skipReason: "notApplicable",
        });
    }
    if (input.manifest.target?.where !== undefined
        && !evaluateCondition(input.collector.actual, input.manifest.target.where)) {
        return result(input, "skip", "info", "No targets matched this rule.", {
            skipReason: "noTarget",
        });
    }
    return definition.evaluate(input, resolved.parameters);
}

export function createCollectorErrorResult(
    manifest: RuleManifest,
    message: string,
): RuleResult {
    const specialized = manifest.checker === "photoshop.qa.extIsLowercase"
        ? "The file is unsaved or no document is open, so the extension cannot be determined."
        : "The file is unsaved or no document is open.";
    return result(
        { manifest, collector: { actual: null, evidence: [] } },
        "error",
        "error",
        specialized,
        { error: { code: "COLLECTOR_EXECUTION", message } },
    );
}

export function createIncompatibleResult(
    manifest: RuleManifest,
    hostVersion: string,
): RuleResult | undefined {
    const compatibility = manifest.compatibility;
    if (compatibility === undefined) {
        return undefined;
    }
    const platform = process.platform === "win32" ? "windows" : process.platform === "darwin" ? "macos" : undefined;
    const platformMismatch = compatibility.platforms !== undefined
        && (platform === undefined || !compatibility.platforms.includes(platform));
    const versionMismatch = compatibility.minHostVersion !== undefined
        && compareHostVersions(hostVersion, compatibility.minHostVersion) < 0
        || compatibility.maxHostVersion !== undefined
        && compareHostVersions(hostVersion, compatibility.maxHostVersion) > 0;
    if (!platformMismatch && !versionMismatch) {
        return undefined;
    }
    return result(
        { manifest, collector: { actual: null, evidence: [] } },
        "skip",
        "info",
        "The current host is incompatible with this rule.",
        { skipReason: "incompatible" },
    );
}

export function createCapabilityUnavailableResult(
    manifest: RuleManifest,
    hostServices?: RuleHostServices,
): RuleResult | undefined {
    const requirement = lexiconRequirement(manifest);
    if (requirement === undefined || resolveLexiconCapability(manifest, hostServices) !== undefined) {
        return undefined;
    }
    return result(
        { manifest, collector: { actual: null, evidence: [] }, hostServices },
        "skip",
        "info",
        "The required lexicon capability is unavailable.",
        { skipReason: "capabilityUnavailable" },
    );
}

export function evaluateAssertion(actual: unknown, assertion: RuleAssertion): boolean {
    const count = Array.isArray(actual) || typeof actual === "string" ? actual.length : undefined;
    switch (assertion.op) {
        case "eq": return actual === assertion.value;
        case "neq": return actual !== assertion.value;
        case "gt": return comparable(actual, assertion.value, (left, right) => left > right);
        case "gte": return comparable(actual, assertion.value, (left, right) => left >= right);
        case "lt": return comparable(actual, assertion.value, (left, right) => left < right);
        case "lte": return comparable(actual, assertion.value, (left, right) => left <= right);
        case "in": return Array.isArray(assertion.value) && assertion.value.includes(actual);
        case "notIn": return Array.isArray(assertion.value) && !assertion.value.includes(actual);
        case "exists": return actual !== undefined && actual !== null;
        case "notExists": return actual === undefined || actual === null;
        case "matches": return typeof actual === "string" && typeof assertion.value === "string"
            && new RegExp(assertion.value).test(actual);
        case "empty": return count === 0;
        case "notEmpty": return count !== undefined && count > 0;
        case "countEq": return count === assertion.value;
        case "countLte": return typeof count === "number" && typeof assertion.value === "number"
            && count <= assertion.value;
        case "countGte": return typeof count === "number" && typeof assertion.value === "number"
            && count >= assertion.value;
        default: return false;
    }
}

export function evaluateCondition(actual: unknown, condition: RuleCondition): boolean {
    if ("all" in condition) {
        return condition.all.every((item) => evaluateCondition(actual, item));
    }
    if ("any" in condition) {
        return condition.any.some((item) => evaluateCondition(actual, item));
    }
    if ("not" in condition) {
        return !evaluateCondition(actual, condition.not);
    }
    return evaluateAssertion(fieldValue(actual, condition.field), condition);
}

function evaluateHostVersion(input: RuleEvaluationInput): RuleResult {
    const actual = stringValue(input.collector.actual);
    const assertion = input.manifest.assertion;
    const passed = assertion !== undefined && (assertion.op === "gte" || assertion.op === "gt")
        && typeof assertion.value === "string"
        ? compareHostVersions(actual, assertion.value) >= (assertion.op === "gte" ? 0 : 1)
        : assertion !== undefined && evaluateAssertion(actual, assertion);
    return result(input, passed ? "pass" : "fail", passed ? "right" : "error", passed
        ? "Photoshop version satisfies the rule."
        : "Photoshop version does not satisfy the rule.");
}

function evaluateExtension(input: RuleEvaluationInput): RuleResult {
    const extension = stringValue(record(input.collector.actual).extension);
    const passed = extension === extension.toLocaleLowerCase("en-US");
    return result(input, passed ? "pass" : "fail", passed ? "right" : "warn", passed
        ? "The file extension is lowercase."
        : "The file extension contains uppercase letters.");
}

function evaluatePhotoshopVersion(input: RuleEvaluationInput, parameters: Record<string, unknown>): RuleResult {
    const actual = record(input.collector.actual);
    const version = stringValue(actual.version);
    const major = numberValue(actual.majorVersion);
    const expectedVersion = numberValue(parameters.targetMajorVersion);
    const option = input.manifest.parameters?.targetMajorVersion?.options
        ?.find((item) => item.value === expectedVersion);
    const expectedName = option?.label ?? String(expectedVersion);
    const passed = major === expectedVersion;
    return result(input, passed ? "pass" : "fail", passed ? "right" : "warn", passed
        ? "The Photoshop version is correct."
        : `Expected Photoshop version: ${expectedName}; current version: ${version}.`, passed ? {} : {
        edit_des: "Use the required Photoshop version.",
    });
}

function evaluateResolution(input: RuleEvaluationInput, parameters: Record<string, unknown>): RuleResult {
    const actual = record(input.collector.actual);
    const width = numberValue(actual.width);
    const height = numberValue(actual.height);
    const expectedWidth = numberValue(parameters.w);
    const expectedHeight = numberValue(parameters.h);
    const passed = width === expectedWidth && height === expectedHeight;
    return result(input, passed ? "pass" : "fail", passed ? "right" : "error",
        `Dimensions: ${width}x${height} px; expected: ${expectedWidth}x${expectedHeight} px.`);
}

function evaluateColorMode(input: RuleEvaluationInput, parameters: Record<string, unknown>): RuleResult {
    const actual = record(input.collector.actual);
    const expectedMode = numberValue(parameters.mode);
    const expectedBits = numberValue(parameters.bitsPerChannel);
    const modeMatches = numberValue(actual.mode) === expectedMode;
    const bitsMatch = numberValue(actual.bitsPerChannel) === expectedBits;
    if (modeMatches && bitsMatch) {
        return result(input, "pass", "right", "The color mode and bit depth are correct.");
    }
    return result(input, "fail", "error", modeMatches
        ? "The color mode is correct, but the bit depth is incorrect."
        : bitsMatch
            ? "The color mode is incorrect, but the bit depth is correct."
            : "The color mode and bit depth are incorrect.");
}

function evaluateAlphaBits(input: RuleEvaluationInput, parameters: Record<string, unknown>): RuleResult {
    const actual = record(input.collector.actual);
    const bits = numberValue(actual.bitsPerChannel);
    const channels = numberValue(actual.channelCount);
    const alphaChannels = numberValue(actual.alphaChannelCount);
    const spotChannels = numberValue(actual.spotChannelCount);
    const unknownChannels = numberValue(actual.unknownChannelCount);
    const bitsPerPixel = bits * channels;
    let message = alphaChannels > 0 ? `Alpha channels: ${alphaChannels};` : "No alpha channels;";
    if (spotChannels > 0) {
        message += ` spot channels: ${spotChannels};`;
    }
    if (unknownChannels > 0) {
        message += ` unclassified channels: ${unknownChannels};`;
    }
    const expected = numberValue(parameters.bitsPerChannel);
    const passed = bits === expected;
    message += ` ${bitsPerPixel} bits/pixel. Bit depth: ${bits} bits/channel; expected: ${expected} bits/channel.`;
    return result(input, passed ? "pass" : "fail", passed ? "right" : "error", message);
}

function evaluateBackground(input: RuleEvaluationInput, parameters: Record<string, unknown>): RuleResult {
    const actual = record(input.collector.actual);
    const exists = actual.exists === true;
    const expected = stringValue(parameters.expected);
    const passed = exists === (expected === "yes");
    const name = stringValue(actual.name);
    const message = `Background layer exists: ${exists ? "yes" : "no"}; expected: ${expected}.`;
    return result(input, passed ? "pass" : "fail", passed ? "right" : "error",
        exists && name.length > 0 ? `${message} Name: "${name}".` : message);
}

function evaluateTotalLayers(input: RuleEvaluationInput, parameters: Record<string, unknown>): RuleResult {
    const count = numberValue(record(input.collector.actual).topLevelCount);
    const expected = numberValue(parameters.count);
    const op = stringValue(parameters.op);
    const passed = evaluateAssertion(count, { op, value: expected });
    return result(input, passed ? "pass" : "fail", passed ? "right" : "error",
        `Top-level layers and groups: ${count}; expected: ${op} ${expected}.`);
}

function evaluateLayerNaming(input: RuleEvaluationInput): RuleResult {
    const invalid = arrayValue(input.collector.actual).filter((item) => (
        !/^[A-Za-z0-9_/ ]+$/.test(stringValue(record(item).name))
    ));
    return invalid.length === 0
        ? result(input, "pass", "right", "Layer and group names use only permitted ASCII characters.")
        : result(input, "fail", "error", "Layer or group names contain non-ASCII or invalid characters.", {
            edit_des: `Names: ${names(invalid)}`,
            node: nodeList(invalid),
        });
}

async function evaluateLayerNamingMeaning(input: RuleEvaluationInput): Promise<RuleResult> {
    const capability = resolveLexiconCapability(input.manifest, input.hostServices);
    if (capability === undefined) {
        return result(input, "error", "error", "The lexicon requirement is invalid.", {
            error: {
                code: "RULE_CAPABILITY_REQUIRED",
                message: "The layer naming meaning Checker requires one lexicon capability.",
            },
        });
    }

    const items = arrayValue(input.collector.actual);
    const requestedNames = Array.from(new Set(items.map((item) => stringValue(record(item).name)))).sort();
    let response: LexiconCheckResponse;
    try {
        response = await capability.service.checkNames({
            languageTag: capability.languageTag,
            names: requestedNames,
        });
    } catch (error) {
        return lexiconFailureResult(input, error instanceof Error ? error.message : String(error));
    }

    const normalized = normalizeLexiconResponse(response, requestedNames, capability.languageTag);
    if (typeof normalized === "string") {
        return lexiconFailureResult(input, normalized);
    }
    const invalid = items.filter((item) => {
        const name = stringValue(record(item).name);
        return normalized.results.get(name) !== true;
    });
    const evaluatedInput: RuleEvaluationInput = {
        ...input,
        collector: {
            actual: input.collector.actual,
            evidence: [
                ...input.collector.evidence,
                {
                    kind: "lexicon",
                    source: "provider",
                    requestedLanguageTag: capability.requestedLanguageTag,
                    languageTag: capability.languageTag,
                    fallbackUsed: capability.fallbackUsed,
                    version: normalized.version,
                    checkedNameCount: requestedNames.length,
                    unknownTerms: normalized.unknownTerms,
                },
            ],
        },
    };
    return invalid.length === 0
        ? result(
            evaluatedInput,
            "pass",
            "right",
            `Layer and group names are meaningful for ${capability.languageTag}.`,
        )
        : result(
            evaluatedInput,
            "fail",
            "warn",
            `Layer or group names may be meaningless for ${capability.languageTag}.`,
            {
                edit_des: `Names: ${names(invalid)}`,
                node: nodeList(invalid),
            },
        );
}

function lexiconRequirement(manifest: RuleManifest) {
    return manifest.compatibility?.requiredCapabilities?.find((requirement) => requirement.type === "lexicon");
}

function resolveLexiconCapability(
    manifest: RuleManifest,
    hostServices?: RuleHostServices,
): ResolvedLexiconCapability | undefined {
    const requirement = lexiconRequirement(manifest);
    const service = hostServices?.lexicon;
    if (requirement === undefined || service === undefined || !Array.isArray(service.supportedLanguageTags)) {
        return undefined;
    }
    const requestedLanguageTag = requirement.languageTag ?? DEFAULT_LEXICON_LANGUAGE;
    const languageTag = service.supportedLanguageTags.includes(requestedLanguageTag)
        ? requestedLanguageTag
        : service.supportedLanguageTags.includes(DEFAULT_LEXICON_LANGUAGE)
            ? DEFAULT_LEXICON_LANGUAGE
            : undefined;
    return languageTag === undefined
        ? undefined
        : {
            service,
            requestedLanguageTag,
            languageTag,
            fallbackUsed: languageTag !== requestedLanguageTag,
        };
}

function normalizeLexiconResponse(
    response: unknown,
    requestedNames: string[],
    languageTag: LexiconLanguageTag,
): NormalizedLexiconResponse | string {
    const responseRecord = record(response);
    if (responseRecord.languageTag !== languageTag) {
        return "The lexicon response language does not match the requested language.";
    }
    if (typeof responseRecord.version !== "string" || responseRecord.version.trim().length === 0) {
        return "The lexicon response version must be a non-empty string.";
    }
    if (!Array.isArray(responseRecord.results) || responseRecord.results.length !== requestedNames.length) {
        return "The lexicon response must contain exactly one result for each requested name.";
    }

    const requested = new Set(requestedNames);
    const results = new Map<string, boolean>();
    const allUnknownTerms = new Set<string>();
    for (const value of responseRecord.results) {
        const item = record(value);
        if (typeof item.name !== "string" || !requested.has(item.name) || results.has(item.name)) {
            return "The lexicon response contains an unknown or duplicate name.";
        }
        if (typeof item.meaningful !== "boolean") {
            return "Each lexicon result must contain a boolean meaningful value.";
        }
        if (item.unknownTerms !== undefined
            && (!Array.isArray(item.unknownTerms)
                || item.unknownTerms.some((term) => typeof term !== "string" || term.trim().length === 0))) {
            return "Lexicon unknown terms must be non-empty strings.";
        }
        const unknownTerms = Array.from(new Set(
            (item.unknownTerms as string[] | undefined)?.map((term) => term.trim()) ?? [],
        )).sort();
        for (const term of unknownTerms) {
            allUnknownTerms.add(term);
        }
        results.set(item.name, item.meaningful);
    }
    for (const name of requestedNames) {
        if (!results.has(name)) {
            return "The lexicon response is missing a requested name.";
        }
    }
    return {
        version: responseRecord.version.trim(),
        results,
        unknownTerms: Array.from(allUnknownTerms).sort(),
    };
}

function lexiconFailureResult(input: RuleEvaluationInput, message: string): RuleResult {
    return result(input, "error", "error", "The lexicon lookup failed, so this rule cannot run.", {
        error: { code: "LEXICON_LOOKUP_FAILED", message },
    });
}

function evaluateLayerNameCopies(input: RuleEvaluationInput): RuleResult {
    const containers = arrayValue(record(input.collector.actual).containers);
    const invalid: unknown[] = [];
    for (const containerValue of containers) {
        const container = record(containerValue);
        collectDuplicateNames(arrayValue(container.artLayers), invalid);
        collectDuplicateNames(arrayValue(container.layerSets), invalid);
    }
    return invalid.length === 0
        ? result(input, "pass", "right", "Layer names contain no duplicates or copy suffixes.")
        : result(input, "fail", "warn", "Layer names contain duplicates or copy suffixes.", {
            edit_des: `Names: ${names(invalid)}`,
            node: nodeList(invalid),
        });
}

function evaluateEmptyLayers(input: RuleEvaluationInput): RuleResult {
    const invalid = arrayValue(record(input.collector.actual).layers).filter((item) => {
        const bounds = arrayValue(record(item).bounds);
        const width = numberValue(bounds[2]) - numberValue(bounds[0]);
        const height = numberValue(bounds[3]) - numberValue(bounds[1]);
        return width <= 0 || height <= 0;
    });
    return layerListResult(input, invalid, "No empty layers were found.", "Empty layers were found.");
}

function evaluateHiddenLayers(input: RuleEvaluationInput): RuleResult {
    const invalid = arrayValue(record(input.collector.actual).layers)
        .filter((item) => record(item).visible !== true);
    return layerListResult(input, invalid, "No hidden layers were found.", "Hidden layers were found.");
}

function evaluateOversizeLayers(input: RuleEvaluationInput): RuleResult {
    const actual = record(input.collector.actual);
    const width = numberValue(actual.width);
    const height = numberValue(actual.height);
    const invalid = arrayValue(actual.layers).filter((item) => {
        const bounds = arrayValue(record(item).bounds);
        return numberValue(bounds[2]) - numberValue(bounds[0]) > width
            || numberValue(bounds[3]) - numberValue(bounds[1]) > height;
    });
    return layerListResult(
        input,
        invalid,
        "No layers exceed the canvas dimensions.",
        "Layers exceeding the canvas dimensions were found.",
    );
}

function evaluateTransparentLayers(input: RuleEvaluationInput): RuleResult {
    const invalid = arrayValue(record(input.collector.actual).layers).filter((item) => {
        const entry = record(item);
        return entry.objectType === "artLayer"
            ? numberValue(entry.fillOpacity) === 0 || numberValue(entry.opacity) === 0
            : numberValue(entry.opacity) === 0;
    });
    return invalid.length === 0
        ? result(input, "pass", "right", "No fully transparent layers or groups were found.")
        : result(input, "fail", "error", "Fully transparent layers or groups were found.", {
            edit_des: `Names: ${names(invalid)}`,
            node: nodeList(invalid),
        });
}

function evaluateColorThreshold(input: RuleEvaluationInput, parameters: Record<string, unknown>): RuleResult {
    const actual = record(input.collector.actual);
    if (numberValue(actual.mode) !== 2) {
        return result(input, "error", "error", "The document is not in RGB mode, so this rule cannot run.", {
            error: { code: "DOCUMENT_NOT_RGB", message: "The active document is not RGB." },
        });
    }
    if (actual.readState === "parameterMissing") {
        return result(input, "error", "error", "The collector did not receive a supported color channel.", {
            error: {
                code: "COLLECTOR_PARAMETER_INVALID",
                message: "Expected channel RGB, R, G, B, Saturation, or Brightness.",
            },
        });
    }
    if (actual.readState === "noReadableLayer") {
        return histogramError(input);
    }
    if (actual.readState === "hsbUnavailable") {
        return result(input, "error", "error", "Saturation or brightness conversion is unavailable.", {
            error: { code: "HSB_UNAVAILABLE", message: "The HSBHSL conversion action is unavailable." },
        });
    }
    const minimum = numberValue(parameters.minimum);
    const maximum = numberValue(parameters.maximum);
    const histograms = arrayValue(actual.histograms).map(arrayValue).map((histogram) => histogram.map(numberValue));
    const outside = histograms.some((histogram) => hasOutsideThreshold(histogram, minimum, maximum));
    return outside
        ? result(input, "fail", "error", "Color values fall outside the safe threshold range.", {
            edit_des: "Show results (CS5 or later; blue is too low and red is too high).",
        })
        : result(input, "pass", "right", "Color values are within the safe threshold range.");
}

function evaluateTgaRle(input: RuleEvaluationInput): RuleResult {
    const actual = record(input.collector.actual);
    const extension = stringValue(actual.extension);
    if (!/^tga$/i.test(extension)) {
        return result(input, "skip", "info", "The active file is not TGA; this rule does not apply.", {
            skipReason: "notApplicable",
        });
    }
    if (actual.readState === "openError") {
        return result(input, "error", "info", "The active document file could not be opened.", {
            error: { code: "FILE_OPEN", message: "Unable to open the active document file." },
        });
    }
    if (actual.readState !== "ok") {
        return result(input, "error", "info", "The active document file could not be read.", {
            error: { code: "FILE_READ", message: "Unable to read the active document file." },
        });
    }
    const typeCode = numberValue(actual.typeCode);
    const passed = [9, 10, 32, 33].includes(typeCode);
    return result(input, passed ? "pass" : "fail", passed ? "right" : "error",
        `TGA header image type: ${typeCode}; required RLE types: 9, 10, 32, 33.`);
}

function evaluateGray(input: RuleEvaluationInput): RuleResult {
    const actual = record(input.collector.actual);
    if (actual.readState !== "ok") {
        return histogramError(input);
    }
    const gray = !hasNonZero(arrayValue(actual.histogram).map(numberValue), 1);
    return result(input, gray ? "pass" : "fail", gray ? "right" : "error", gray
        ? "The image is grayscale."
        : "The image is not grayscale.");
}

function evaluateTransparencyPixels(input: RuleEvaluationInput): RuleResult {
    const actual = record(input.collector.actual);
    if (actual.readState !== "ok") {
        return histogramError(input);
    }
    const transparent = arrayValue(actual.histograms)
        .map(arrayValue)
        .some((histogram) => hasNonZero(histogram.map(numberValue), 1));
    return result(input, transparent ? "fail" : "pass", transparent ? "warn" : "right", transparent
        ? "The document contains transparent pixels."
        : "The document is opaque.");
}

function evaluateNamingWithSpace(input: RuleEvaluationInput): RuleResult {
    const hasSpace = stringValue(record(input.collector.actual).stem).indexOf(" ") !== -1;
    return result(input, hasSpace ? "fail" : "pass", hasSpace ? "error" : "right", hasSpace
        ? "The file name contains an ASCII space."
        : "The file name does not contain an ASCII space.");
}

export function resolveRuleParameters(
    manifest: RuleManifest,
    overrides: Record<string, unknown>,
): { parameters: Record<string, unknown>; error?: { code: string; message: string } } {
    const definitions = manifest.parameters ?? {};
    const parameters: Record<string, unknown> = {};
    for (const key of Object.keys(definitions)) {
        const definition = definitions[key];
        const value = key in overrides ? overrides[key] : definition?.default;
        if (value === undefined && definition?.required) {
            return {
                parameters,
                error: { code: "RULE_PARAMETER_REQUIRED", message: `Missing required rule parameter: ${key}.` },
            };
        }
        if (value !== undefined && definition !== undefined) {
            const invalid = invalidParameter(definition, value);
            if (invalid !== undefined) {
                return {
                    parameters,
                    error: invalid === "range"
                        ? { code: "RULE_PARAMETER_RANGE", message: `Rule parameter is outside its range: ${key}.` }
                        : { code: "RULE_PARAMETER_TYPE", message: `Invalid rule parameter: ${key}.` },
                };
            }
        }
        if (value !== undefined) {
            parameters[key] = value;
        }
    }
    const unknown = Object.keys(overrides).find((key) => !(key in definitions));
    if (unknown !== undefined) {
        return {
            parameters,
            error: { code: "RULE_PARAMETER_UNKNOWN", message: `Unknown rule parameter: ${unknown}.` },
        };
    }
    for (const relation of manifest.parameterRelations ?? []) {
        const left = parameters[relation.left];
        const right = parameters[relation.right];
        if (left === undefined || right === undefined) {
            continue;
        }
        if (relation.op === "lte" && typeof left === "number" && typeof right === "number" && left > right) {
            return {
                parameters,
                error: {
                    code: "RULE_PARAMETER_RELATION",
                    message: `Rule parameter ${relation.left} must be less than or equal to ${relation.right}.`,
                },
            };
        }
    }
    return { parameters };
}

function invalidParameter(
    definition: NonNullable<RuleManifest["parameters"]>[string],
    value: unknown,
): "type" | "range" | undefined {
    if (definition.type === "select") {
        return definition.options?.some((option) => option.value === value) ? undefined : "type";
    }
    if (typeof value !== "number" || !Number.isFinite(value)
        || definition.type === "integer" && !Number.isInteger(value)) {
        return "type";
    }
    return definition.minimum !== undefined && value < definition.minimum
        || definition.maximum !== undefined && value > definition.maximum
        ? "range"
        : undefined;
}

function result(
    input: RuleEvaluationInput,
    status: RuleStatus,
    icon: RuleIcon,
    description: string,
    additions: Partial<RuleResult> = {},
): RuleResult {
    return {
        ruleId: input.manifest.id,
        checker: input.manifest.checker,
        status,
        severity: input.manifest.severity,
        actual: input.collector.actual,
        evidence: input.collector.evidence,
        icon,
        res_des: description,
        ...additions,
    };
}

function layerListResult(
    input: RuleEvaluationInput,
    invalid: unknown[],
    passedMessage: string,
    failedMessage: string,
): RuleResult {
    return invalid.length === 0
        ? result(input, "pass", "right", passedMessage)
        : result(input, "fail", "error", failedMessage, {
            edit_des: `Names: ${names(invalid)}`,
            node: nodeList(invalid),
        });
}

function histogramError(input: RuleEvaluationInput): RuleResult {
    return result(input, "error", "error", "No visible layer has a readable histogram.", {
        error: { code: "HISTOGRAM_UNAVAILABLE", message: "No readable layer histogram was found." },
    });
}

function collectDuplicateNames(items: unknown[], invalid: unknown[]): void {
    const registered = new Set<string>();
    for (const item of items) {
        const name = stringValue(record(item).name);
        const stripped = stripCopySuffixes(name);
        if (registered.has(name) || registered.has(stripped)) {
            invalid.push(item);
        } else {
            registered.add(stripped);
        }
    }
}

function stripCopySuffixes(value: string): string {
    let stripped = value;
    let next = stripped.replace(COPY_NAME_SUFFIX, "");
    while (next !== stripped) {
        stripped = next;
        next = stripped.replace(COPY_NAME_SUFFIX, "");
    }
    return stripped;
}

function hasOutsideThreshold(histogram: number[], minimum: number, maximum: number): boolean {
    const lowEnd = Math.min(256, Math.max(0, minimum));
    const highStart = Math.max(0, Math.min(256, maximum + 1));
    for (let index = 0; index < lowEnd; index += 1) {
        if ((histogram[index] ?? 0) > 0) {
            return true;
        }
    }
    for (let index = highStart; index < 256; index += 1) {
        if ((histogram[index] ?? 0) > 0) {
            return true;
        }
    }
    return false;
}

function hasNonZero(histogram: number[], start: number): boolean {
    for (let index = start; index < 256; index += 1) {
        if ((histogram[index] ?? 0) > 0) {
            return true;
        }
    }
    return false;
}

function nodeList(items: unknown[]): unknown[] {
    return items.map((item) => record(item).node ?? item);
}

function names(items: unknown[]): string {
    return items.map((item) => stringValue(record(item).name)).join(",");
}

function checker(validateActual: ActualValidator, evaluate: Checker): CheckerDefinition {
    return { validateActual, evaluate };
}

function validateHostVersionActual(actual: unknown): string | undefined {
    return contract(actual, typeof actual === "string" && actual.length > 0, "a non-empty Host version string");
}

function validateFilePartsActual(actual: unknown): string | undefined {
    return contract(actual, objectWith(actual, {
        extension: isString,
        fileName: isString,
        stem: isString,
    }), "an object containing string extension, fileName, and stem fields");
}

function validatePhotoshopVersionActual(actual: unknown): string | undefined {
    return contract(actual, objectWith(actual, {
        majorVersion: isInteger,
        version: isNonEmptyString,
    }), "an object containing version and integer majorVersion fields");
}

function validateResolutionActual(actual: unknown): string | undefined {
    return contract(actual, objectWith(actual, { height: isFiniteNumber, width: isFiniteNumber }),
        "an object containing finite width and height fields");
}

function validateColorModeActual(actual: unknown): string | undefined {
    return contract(actual, objectWith(actual, { bitsPerChannel: isFiniteNumber, mode: isFiniteNumber }),
        "an object containing finite mode and bitsPerChannel fields");
}

function validateAlphaBitsActual(actual: unknown): string | undefined {
    if (!objectWith(actual, {
        alphaChannelCount: isNonNegativeInteger,
        bitsPerChannel: isFiniteNumber,
        channelCount: isNonNegativeInteger,
        channelKinds: (value) => isArrayOf(value, isString),
        componentChannelCount: isNonNegativeInteger,
        mode: isFiniteNumber,
        spotChannelCount: isNonNegativeInteger,
        unknownChannelCount: isNonNegativeInteger,
    })) {
        return "Expected channel counts, channel kinds, mode, and bit depth from the alpha-bit collector.";
    }
    const value = actual as Record<string, unknown>;
    return contract(actual, (value.channelKinds as unknown[]).length === value.channelCount,
        "channelKinds length to equal channelCount");
}

function validateBackgroundActual(actual: unknown): string | undefined {
    if (!objectWith(actual, { exists: isBoolean })) {
        return "Expected an object containing a boolean exists field.";
    }
    const value = actual as Record<string, unknown>;
    const matches = value.exists === true
        ? isString(value.name) && isLayerNode(value.node)
        : value.name === null && value.node === null;
    return contract(actual, matches, "name and node fields consistent with background-layer existence");
}

function validateTotalLayersActual(actual: unknown): string | undefined {
    return contract(actual, objectWith(actual, { topLevelCount: isNonNegativeInteger }),
        "an object containing a non-negative integer topLevelCount");
}

function validateNamedNodeArrayActual(actual: unknown): string | undefined {
    return contract(actual, isArrayOf(actual, isNamedNode), "an array of named layer nodes");
}

function validateCopyNamesActual(actual: unknown): string | undefined {
    const valid = objectWith(actual, {
        containers: (value) => isArrayOf(value, (item) => objectWith(item, {
            artLayers: (items) => isArrayOf(items, isNamedNode),
            containerPath: isLayerPath,
            layerSets: (items) => isArrayOf(items, isNamedNode),
        })),
    });
    return contract(actual, valid, "an object containing valid per-container layer and group name records");
}

function validateBoundedLayersActual(actual: unknown): string | undefined {
    return contract(actual, objectWith(actual, {
        layers: (value) => isArrayOf(value, isBoundedLayer),
    }), "an object containing bounded layer records");
}

function validateHiddenLayersActual(actual: unknown): string | undefined {
    const valid = objectWith(actual, {
        layers: (value) => isArrayOf(value, (item) => objectWith(item, {
            name: isString,
            node: isLayerNode,
            visible: isBoolean,
        })),
    });
    return contract(actual, valid, "an object containing layer name, node, and visibility records");
}

function validateOversizeLayersActual(actual: unknown): string | undefined {
    const valid = objectWith(actual, {
        height: isFiniteNumber,
        layers: (value) => isArrayOf(value, isBoundedLayer),
        width: isFiniteNumber,
    });
    return contract(actual, valid, "canvas dimensions and bounded layer records");
}

function validateOpacityLayersActual(actual: unknown): string | undefined {
    const valid = objectWith(actual, {
        layers: (value) => isArrayOf(value, (item) => {
            if (!objectWith(item, {
                name: isString,
                node: isLayerNode,
                objectType: (entry) => entry === "artLayer" || entry === "layerSet",
                opacity: isFiniteNumber,
            })) {
                return false;
            }
            const layer = item as Record<string, unknown>;
            return layer.objectType === "artLayer" ? isFiniteNumber(layer.fillOpacity) : layer.fillOpacity === null;
        }),
    });
    return contract(actual, valid, "an object containing valid layer opacity records");
}

function validateColorThresholdActual(actual: unknown): string | undefined {
    const valid = objectWith(actual, {
        channel: (value) => value === null || isInteger(value),
        histograms: (value) => isArrayOf(value, isHistogram),
        mode: isFiniteNumber,
        readState: (value) => ["ok", "notRgb", "parameterMissing", "noReadableLayer", "hsbUnavailable"]
            .includes(value as string),
    });
    return contract(actual, valid, "mode, channel, readState, and 256-bin histogram arrays");
}

function validateTgaActual(actual: unknown): string | undefined {
    const valid = objectWith(actual, {
        extension: isString,
        readState: (value) => ["notApplicable", "openError", "readError", "ok"].includes(value as string),
        typeCode: (value) => value === null || isNonNegativeInteger(value),
    });
    return contract(actual, valid, "TGA extension, readState, and nullable typeCode fields");
}

function validateGrayActual(actual: unknown): string | undefined {
    const valid = objectWith(actual, {
        histogram: (value) => isArrayOf(value, isFiniteNumber) && (value as unknown[]).length === 256,
        readState: (value) => value === "ok" || value === "noReadableLayer",
    });
    return contract(actual, valid, "a grayscale readState and 256-bin histogram");
}

function validateTransparencyActual(actual: unknown): string | undefined {
    const valid = objectWith(actual, {
        histograms: (value) => isArrayOf(value, isHistogram),
        readState: (value) => value === "ok" || value === "noReadableLayer",
    });
    return contract(actual, valid, "a transparency readState and 256-bin histogram arrays");
}

function contract(actual: unknown, valid: boolean, expected: string): string | undefined {
    return valid ? undefined : `Expected ${expected}; received ${describeValue(actual)}.`;
}

function objectWith(value: unknown, fields: Record<string, (item: unknown) => boolean>): boolean {
    if (!isRecord(value)) {
        return false;
    }
    return Object.entries(fields).every(([key, guard]) => key in value && guard(value[key]));
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isArrayOf(value: unknown, guard: (item: unknown) => boolean): boolean {
    return Array.isArray(value) && value.every(guard);
}

function isString(value: unknown): value is string {
    return typeof value === "string";
}

function isNonEmptyString(value: unknown): value is string {
    return typeof value === "string" && value.length > 0;
}

function isBoolean(value: unknown): value is boolean {
    return typeof value === "boolean";
}

function isFiniteNumber(value: unknown): value is number {
    return typeof value === "number" && Number.isFinite(value);
}

function isInteger(value: unknown): value is number {
    return isFiniteNumber(value) && Number.isInteger(value);
}

function isNonNegativeInteger(value: unknown): value is number {
    return isInteger(value) && value >= 0;
}

function isLayerPath(value: unknown): boolean {
    return isArrayOf(value, isNonNegativeInteger);
}

function isLayerNode(value: unknown): boolean {
    return objectWith(value, {
        containerPath: isLayerPath,
        index: isNonNegativeInteger,
        name: isString,
        objectType: (item) => item === "artLayer" || item === "layerSet",
    });
}

function isNamedNode(value: unknown): boolean {
    return objectWith(value, { name: isString, node: isLayerNode });
}

function isBounds(value: unknown): boolean {
    return isArrayOf(value, isFiniteNumber) && (value as unknown[]).length === 4;
}

function isBoundedLayer(value: unknown): boolean {
    return objectWith(value, { bounds: isBounds, name: isString, node: isLayerNode });
}

function isHistogram(value: unknown): boolean {
    return isArrayOf(value, isNonNegativeInteger) && (value as unknown[]).length === 256;
}

function describeValue(value: unknown): string {
    if (Array.isArray(value)) {
        return `array(length=${value.length})`;
    }
    if (value === null) {
        return "null";
    }
    return typeof value;
}

function record(value: unknown): Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value)
        ? value as Record<string, unknown>
        : {};
}

function arrayValue(value: unknown): unknown[] {
    return Array.isArray(value) ? value : [];
}

function stringValue(value: unknown): string {
    return typeof value === "string" ? value : "";
}

function numberValue(value: unknown): number {
    return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

function comparable(
    left: unknown,
    right: unknown,
    compare: (left: number, right: number) => boolean,
): boolean {
    return typeof left === "number" && typeof right === "number" && compare(left, right);
}

function fieldValue(actual: unknown, field: string): unknown {
    let current = actual;
    for (const segment of field.split(".")) {
        if (typeof current !== "object" || current === null || !(segment in current)) {
            return undefined;
        }
        current = (current as Record<string, unknown>)[segment];
    }
    return current;
}
