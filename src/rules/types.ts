export type RuleSeverity = "Info" | "Warning" | "Error";
export type RuleStatus = "pass" | "fail" | "skip" | "error";
export type RuleIcon = "right" | "info" | "warn" | "error";
export type RuleSkipReason = "incompatible" | "notApplicable" | "noTarget" | "capabilityUnavailable";

export type LexiconLanguageTag = "en-US" | "zh-CN" | "zh-TW" | "ja-JP";

export interface LexiconCapabilityRequirement {
    type: "lexicon";
    languageTag?: LexiconLanguageTag;
}

export type RuleCapabilityRequirement = LexiconCapabilityRequirement;

export interface LexiconCheckRequest {
    languageTag: LexiconLanguageTag;
    names: readonly string[];
}

export interface LexiconCheckResult {
    name: string;
    meaningful: boolean;
    unknownTerms?: string[];
}

export interface LexiconCheckResponse {
    languageTag: LexiconLanguageTag;
    version: string;
    results: LexiconCheckResult[];
}

export interface LexiconService {
    readonly supportedLanguageTags: readonly LexiconLanguageTag[];
    checkNames(request: LexiconCheckRequest): Promise<LexiconCheckResponse>;
}

export interface RuleHostServices {
    lexicon?: LexiconService;
}

export type RuleParameterValue = string | number;

export interface RuleSelectOption {
    label: string;
    value: RuleParameterValue;
}

export interface RuleParameterDefinition {
    type: "select" | "number" | "integer";
    options?: readonly RuleSelectOption[];
    default?: RuleParameterValue;
    required?: boolean;
    minimum?: number;
    maximum?: number;
}

export interface RuleParameterRelation {
    left: string;
    op: "lte";
    right: string;
}

export interface RuleAssertion {
    op: string;
    value?: unknown;
}

export interface RulePredicate {
    field: string;
    op: string;
    value?: unknown;
}

export type RuleCondition = RulePredicate
    | { all: RuleCondition[] }
    | { any: RuleCondition[] }
    | { not: RuleCondition };

export interface RuleManifest {
    schemaVersion: 1;
    id: string;
    severity: RuleSeverity;
    checker: string;
    compatibility?: {
        platforms?: Array<"windows" | "macos">;
        minHostVersion?: string;
        maxHostVersion?: string;
        requiredCapabilities?: RuleCapabilityRequirement[];
    };
    appliesWhen?: RuleCondition;
    target?: {
        type: "application" | "document" | "file" | "layers" | "channels";
        where?: RuleCondition;
    };
    parameters?: Record<string, RuleParameterDefinition>;
    parameterRelations?: RuleParameterRelation[];
    assertion?: RuleAssertion;
}

export interface RuleEvidence {
    kind: "fact" | "lexicon";
    source: string;
    value?: unknown;
    unit?: string;
    details?: Record<string, unknown>;
    [key: string]: unknown;
}

export interface RuleCollectorResult {
    actual: unknown;
    evidence: RuleEvidence[];
}

export interface RuleResult {
    ruleId: string;
    checker: string;
    status: RuleStatus;
    severity: RuleSeverity;
    skipReason?: RuleSkipReason;
    actual: unknown;
    evidence: RuleEvidence[];
    icon: RuleIcon;
    res_des: string;
    edit_des?: string;
    node?: unknown[];
    error?: {
        code: string;
        message: string;
    };
}

export interface RuleCheckRequest {
    schemaVersion: 1;
    parameters?: Record<string, Record<string, unknown>>;
}

export interface RuleCheckBatchResult {
    schemaVersion: 1;
    results: RuleResult[];
    summary: Record<RuleStatus, number>;
}
