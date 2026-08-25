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

const CHECKERS: Record<string, Checker> = {
    "host.version": evaluateHostVersion,
    "photoshop.qa.extIsLowercase": evaluateExtension,
    "photoshop.qa.psVersion": evaluatePhotoshopVersion,
    "photoshop.qa.resolutionCheck": evaluateResolution,
    "photoshop.qa.colorModeCheck": evaluateColorMode,
    "photoshop.qa.alphaBitCount": evaluateAlphaBits,
    "photoshop.qa.backgroundExist": evaluateBackground,
    "photoshop.qa.totalLayers": evaluateTotalLayers,
    "photoshop.qa.layerNamingCheck": evaluateLayerNaming,
    "photoshop.qa.layerNamingMeaningCheck": evaluateLayerNamingMeaning,
    "photoshop.qa.layerNameingCopyCheck": evaluateLayerNameCopies,
    "photoshop.qa.hasEmptyLayer": evaluateEmptyLayers,
    "photoshop.qa.hasHiddenLayer": evaluateHiddenLayers,
    "photoshop.qa.hasOverSizeLayer": evaluateOversizeLayers,
    "photoshop.qa.zeroFillOpacityLayer": evaluateTransparentLayers,
    "photoshop.qa.colorThresholdValue": evaluateColorThreshold,
    "photoshop.qa.isTgaRLE": evaluateTgaRle,
    "photoshop.qa.isGray": evaluateGray,
    "photoshop.qa.hasTransparencyPixel": evaluateTransparencyPixels,
    "photoshop.qa.namingWithSpace": evaluateNamingWithSpace,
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
    const checker = CHECKERS[input.manifest.checker];
    if (checker === undefined) {
        return result(input, "error", "error", `Unknown checker: ${input.manifest.checker}`, {
            error: { code: "CHECKER_NOT_FOUND", message: `Unknown checker: ${input.manifest.checker}` },
        });
    }
    const unavailable = createCapabilityUnavailableResult(input.manifest, input.hostServices);
    if (unavailable !== undefined) {
        return unavailable;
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
    return checker(input, resolved.parameters);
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
    const index = parameters.psVersion_option;
    const names = input.manifest.parameters?.psVersion_option?.options?.split("|") ?? [];
    const versions: Record<string, number> = {
        CC2026: 27,
        CC2025: 26,
        CC2024: 25,
        CC2023: 24,
        CC2022: 23,
        CC2021: 22,
        CC2020: 21,
        CS6: 13,
    };
    const expectedName = typeof index === "number" ? names[index] ?? "" : "";
    const expectedVersion = versions[expectedName];
    const passed = expectedVersion !== undefined && major === expectedVersion;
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
    const expected = numberValue(parameters.resolutionCheck_int);
    const passed = width === expected && height === expected;
    return result(input, passed ? "pass" : "fail", passed ? "right" : "error", passed
        ? "The dimensions are correct."
        : `The dimensions ${width}x${height} are incorrect.`);
}

function evaluateColorMode(input: RuleEvaluationInput, parameters: Record<string, unknown>): RuleResult {
    const actual = record(input.collector.actual);
    const modeOptions = [1, 2, 3, 4, 5, 6, 7, 8];
    const bitOptions = [8, 16, 32, 1];
    const expectedMode = modeOptions[numberValue(parameters.colorModeCheck_mode_option)];
    const expectedBits = bitOptions[numberValue(parameters.colorModeCheck_channel_option)];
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

function evaluateAlphaBits(input: RuleEvaluationInput): RuleResult {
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
    message += ` ${bitsPerPixel} bits/pixel.`;
    return result(input, "pass", "info", message);
}

function evaluateBackground(input: RuleEvaluationInput): RuleResult {
    const actual = record(input.collector.actual);
    if (actual.exists !== true) {
        return result(input, "fail", "error", "The background layer does not exist.");
    }
    const name = stringValue(actual.name);
    return result(input, "pass", "right", name.length > 0
        ? `The background layer exists; name: "${name}".`
        : "The background layer exists.");
}

function evaluateTotalLayers(input: RuleEvaluationInput): RuleResult {
    return result(input, "pass", "info", `Top-level layers and groups: ${numberValue(
        record(input.collector.actual).topLevelCount,
    )}.`);
}

function evaluateLayerNaming(input: RuleEvaluationInput): RuleResult {
    const invalid = arrayValue(input.collector.actual).filter((item) => (
        !/^[a-zA-Z0-9_/\s]+$/.test(stringValue(record(item).name))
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
                    source: "lexicon",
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
    if (actual.readState === "noReadableLayer") {
        return histogramError(input);
    }
    if (actual.readState === "hsbUnavailable") {
        return result(input, "error", "error", "Install the plugin to check saturation or brightness before CC.", {
            error: { code: "HSB_UNAVAILABLE", message: "The HSB conversion action is unavailable." },
        });
    }
    const minimum = numberValue(parameters.colorThresholdValue_min);
    const maximum = numberValue(parameters.colorThresholdValue_max);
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
    if (!/^[T|t][G|g][A|a]$/.test(extension)) {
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
    const passed = [9, 10, 32, 33].includes(numberValue(actual.typeCode));
    return result(input, passed ? "pass" : "fail", passed ? "right" : "error", passed
        ? "RLE compression is enabled."
        : "RLE compression is not enabled.");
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
        if (value !== undefined && definition !== undefined && !validParameter(definition, value)) {
            return {
                parameters,
                error: { code: "RULE_PARAMETER_TYPE", message: `Invalid rule parameter: ${key}.` },
            };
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
    return { parameters };
}

function validParameter(definition: NonNullable<RuleManifest["parameters"]>[string], value: unknown): boolean {
    if (definition.type === "select") {
        const options = definition.options?.split("|") ?? [];
        return Number.isInteger(value) && typeof value === "number" && value >= 0 && value < options.length;
    }
    return typeof value === "number" && Number.isFinite(value)
        && (definition.type !== "integer" || Number.isInteger(value));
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
