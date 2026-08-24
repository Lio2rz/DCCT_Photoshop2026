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

export interface RuleParameterDefinition {
    type: "select" | "number" | "integer";
    options?: string;
    default?: unknown;
    required?: boolean;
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
    assertion?: RuleAssertion;
}

export interface RuleCollectorResult {
    actual: unknown;
    evidence: unknown[];
}

export interface RuleResult {
    ruleId: string;
    checker: string;
    status: RuleStatus;
    severity: RuleSeverity;
    skipReason?: RuleSkipReason;
    actual: unknown;
    evidence: unknown[];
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
