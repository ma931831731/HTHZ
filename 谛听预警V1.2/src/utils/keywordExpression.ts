import { KeywordGroup } from "../types/scheme";
import { findKeywordPack } from "./keywordPacks";

export interface ParsedKeywordFields {
  groupPacks: string[];
  groupPacksRelation: "and" | "or";
  mainKeywords: string[];
  subKeywords: string[];
  secondaryKeywords: string[];
  ignoreKeywords: string[];
  excludeKeywords: string[];
}

export interface ExpressionParseResult {
  valid: boolean;
  error?: string;
  fields?: ParsedKeywordFields;
}

/**
 * Formats an individual keyword token for pure-symbol expression output.
 * Keyword pack tokens are always output as their pure ASCII code (e.g. @RGN_SHAANXI).
 * Regular keywords are wrapped in double quotes if they contain spaces or operator characters.
 */
function formatToken(token: string): string {
  const trimmed = token.trim();
  if (!trimmed) return "";
  const matchedPack = findKeywordPack(trimmed);
  if (matchedPack) {
    return matchedPack.code;
  }
  if (/[\s|+&~!\-()"'（）｜＋－～]/.test(trimmed)) {
    const escaped = trimmed.replace(/"/g, '\\"');
    return `"${escaped}"`;
  }
  return trimmed;
}

/**
 * Formats a list of keywords into a parenthesized OR group: (A | B | C)
 */
export function formatOrGroup(keywords: string[]): string {
  const valid = (keywords || []).map((k) => formatToken(k)).filter(Boolean);
  if (valid.length === 0) return "()";
  return `(${valid.join(" | ")})`;
}

/**
 * Serializes global ignore and global exclude keywords into a pure-symbol filter expression:
 * e.g. `~ (全局忽略1 | 全局忽略2) - (@EXC_AD_SPAM | 全局排除1)`
 */
export function serializeGlobalFilterExpression(
  globalIgnoreKeywords: string[],
  globalExcludeKeywords: string[]
): string {
  const ign = (globalIgnoreKeywords || []).map((k) => k.trim()).filter(Boolean);
  const exc = (globalExcludeKeywords || []).map((k) => k.trim()).filter(Boolean);
  const parts: string[] = [];
  if (ign.length > 0) {
    parts.push(`~ ${formatOrGroup(ign)}`);
  }
  if (exc.length > 0) {
    parts.push(`- ${formatOrGroup(exc)}`);
  }
  return parts.join(" ");
}

/**
 * Serializes a KeywordGroup into a pure-symbol boolean expression string (zero Chinese labels).
 *
 * Syntax rules:
 * - Independent group packs (方案一 / 方案三):
 *   - When `groupPacksRelation === "or"` and >=2 packs: `(@PACK_1 | @PACK_2)`
 *   - When `groupPacksRelation === "and"` (default): `(@PACK_1) + (@PACK_2)`
 * - Main keywords: `(Main1 | Main2)`
 * - Sub keywords (+): `+ (Sub1 | Sub2)`
 * - Secondary keywords (+): `+ (Sec1 | Sec2)`
 * - Ignore keywords (~): `~ (Ign1 | Ign2)`
 * - Exclude keywords (-): `- (Exc1 | Exc2)`
 */
export function serializeKeywordGroupExpression(
  group: Pick<
    KeywordGroup,
    | "groupPacks"
    | "groupPacksRelation"
    | "mainKeywords"
    | "subKeywords"
    | "secondaryKeywords"
    | "ignoreKeywords"
    | "excludeKeywords"
  >
): string {
  const packs = (group.groupPacks || []).map((k) => formatToken(k)).filter(Boolean);
  const packRel = group.groupPacksRelation ?? "and";
  const main = (group.mainKeywords || []).map((k) => k.trim()).filter(Boolean);
  const sub = (group.subKeywords || []).map((k) => k.trim()).filter(Boolean);
  const sec = (group.secondaryKeywords || []).map((k) => k.trim()).filter(Boolean);
  const ign = (group.ignoreKeywords || []).map((k) => k.trim()).filter(Boolean);
  const exc = (group.excludeKeywords || []).map((k) => k.trim()).filter(Boolean);

  if (
    packs.length === 0 &&
    main.length === 0 &&
    sub.length === 0 &&
    sec.length === 0 &&
    ign.length === 0 &&
    exc.length === 0
  ) {
    return "";
  }

  const positiveClauses: string[] = [];

  // 1. Independent group packs
  if (packs.length === 1) {
    positiveClauses.push(`(${packs[0]})`);
  } else if (packs.length >= 2) {
    if (packRel === "or") {
      positiveClauses.push(`(${packs.join(" | ")})`);
    } else {
      packs.forEach((packCode) => {
        positiveClauses.push(`(${packCode})`);
      });
    }
  }

  // 2. Manual keyword slots: Main, Sub, Secondary
  const hasAnyManualPositive = main.length > 0 || sub.length > 0 || sec.length > 0;
  if (hasAnyManualPositive) {
    if (main.length > 0) {
      positiveClauses.push(formatOrGroup(main));
    } else if (sub.length > 0 || sec.length > 0) {
      positiveClauses.push("()");
    }

    if (sub.length > 0 && sec.length > 0) {
      positiveClauses.push(formatOrGroup(sub));
      positiveClauses.push(formatOrGroup(sec));
    } else if (sub.length > 0) {
      positiveClauses.push(formatOrGroup(sub));
    } else if (sec.length > 0) {
      positiveClauses.push("()");
      positiveClauses.push(formatOrGroup(sec));
    }
  }

  const parts: string[] = [];
  if (positiveClauses.length > 0) {
    parts.push(positiveClauses.join(" + "));
  }

  // 3. Ignore keywords (~)
  if (ign.length > 0) {
    parts.push(`~ ${formatOrGroup(ign)}`);
  }

  // 4. Exclude keywords (-)
  if (exc.length > 0) {
    parts.push(`- ${formatOrGroup(exc)}`);
  }

  return parts.join(" ");
}

function normalizeParsedToken(raw: string): string {
  const cleaned = raw.trim().replace(/\\"/g, '"');
  if (!cleaned) return "";
  if (cleaned.startsWith("@") || cleaned.startsWith("＠") || cleaned.startsWith("#")) {
    const pack = findKeywordPack(cleaned);
    if (pack) return pack.code;
  }
  return cleaned;
}

/**
 * Splits inside-parentheses content by `|` (or comma/顿号 when outside quotes) into clean tokens.
 */
function parseGroupInnerTokens(inner: string, allowLatinSpaces: boolean = false): string[] {
  const tokens: string[] = [];
  let current = "";
  let inQuotes = false;
  let quoteChar = '"';

  for (let i = 0; i < inner.length; i++) {
    const ch = inner[i];
    if ((ch === '"' || ch === "'") && (i === 0 || inner[i - 1] !== "\\")) {
      if (!inQuotes) {
        inQuotes = true;
        quoteChar = ch;
      } else if (ch === quoteChar) {
        inQuotes = false;
      } else {
        current += ch;
      }
      continue;
    }

    if (
      !inQuotes &&
      (ch === "|" ||
        ch === "｜" ||
        ch === "," ||
        ch === "，" ||
        ch === "、" ||
        ch === ";" ||
        ch === "；" ||
        ch === "\n" ||
        ch === "\r")
    ) {
      const cleaned = normalizeParsedToken(current);
      if (cleaned) {
        if (!tokens.includes(cleaned)) tokens.push(cleaned);
      }
      current = "";
      continue;
    }

    current += ch;
  }

  const lastCleaned = normalizeParsedToken(current);
  if (lastCleaned) {
    if (!allowLatinSpaces && !inner.includes("|") && !inner.includes("｜") && !inner.includes('"')) {
      const spaceSplit = lastCleaned
        .split(/\s+/)
        .map((s) => normalizeParsedToken(s))
        .filter(Boolean);
      spaceSplit.forEach((tok) => {
        if (!tokens.includes(tok)) tokens.push(tok);
      });
    } else if (!tokens.includes(lastCleaned)) {
      tokens.push(lastCleaned);
    }
  }

  return tokens;
}

/**
 * Parses a pure-symbol boolean expression back into groupPacks, groupPacksRelation, and the 5 keyword arrays:
 * - When `(@PACK_1 | @PACK_2)` is encountered, sets `groupPacksRelation = "or"`.
 * - When `(@PACK_1) + (@PACK_2)` is encountered, sets `groupPacksRelation = "and"`.
 */
export function parseKeywordGroupExpression(
  rawExpression: string,
  allowLatinSpaces: boolean = false,
  separateIndependentPacks: boolean = true
): ExpressionParseResult {
  const normalizedInput = rawExpression
    .trim()
    .replace(/（/g, "(")
    .replace(/）/g, ")")
    .replace(/｜/g, "|")
    .replace(/＋/g, "+")
    .replace(/＆/g, "&")
    .replace(/～/g, "~")
    .replace(/－/g, "-")
    .replace(/—/g, "-")
    .replace(/！/g, "!")
    .replace(/[“”]/g, '"');

  if (!normalizedInput) {
    return {
      valid: true,
      fields: {
        groupPacks: [],
        groupPacksRelation: "and",
        mainKeywords: [],
        subKeywords: [],
        secondaryKeywords: [],
        ignoreKeywords: [],
        excludeKeywords: [],
      },
    };
  }

  // Check balanced parentheses outside quotes
  let depth = 0;
  let inQuote = false;
  let qChar = '"';
  for (let i = 0; i < normalizedInput.length; i++) {
    const c = normalizedInput[i];
    if ((c === '"' || c === "'") && (i === 0 || normalizedInput[i - 1] !== "\\")) {
      if (!inQuote) {
        inQuote = true;
        qChar = c;
      } else if (c === qChar) {
        inQuote = false;
      }
      continue;
    }
    if (!inQuote) {
      if (c === "(") depth++;
      else if (c === ")") {
        depth--;
        if (depth < 0) {
          return {
            valid: false,
            error: "语法错误：存在多余的右括号 `)`，请检查括号配对",
          };
        }
      }
    }
  }

  if (inQuote) {
    return {
      valid: false,
      error: '语法错误：双引号 `"` 未闭合，请检查引号配对',
    };
  }

  if (depth !== 0) {
    return {
      valid: false,
      error: "语法错误：括号 `(` 与 `)` 数量不匹配，请闭合所有括号",
    };
  }

  const positiveGroups: string[][] = [];
  const ignoreKeywords: string[] = [];
  const excludeKeywords: string[] = [];

  let i = 0;
  const n = normalizedInput.length;

  while (i < n) {
    while (i < n && /\s/.test(normalizedInput[i])) i++;
    if (i >= n) break;

    let op: "+" | "~" | "-" = "+";
    const ch = normalizedInput[i];

    if (ch === "+" || ch === "&") {
      op = "+";
      i++;
    } else if (ch === "~") {
      op = "~";
      i++;
    } else if (ch === "-" || ch === "!") {
      op = "-";
      i++;
    } else if (positiveGroups.length > 0 || ignoreKeywords.length > 0 || excludeKeywords.length > 0) {
      return {
        valid: false,
        error: `语法错误：位置 ${i + 1} 处「${normalizedInput.slice(i, i + 10)}」缺少逻辑算子（+、~ 或 -）`,
      };
    }

    while (i < n && /\s/.test(normalizedInput[i])) i++;
    if (i >= n) {
      return {
        valid: false,
        error: `语法错误：算子「${ch}」后缺少括号词组 (...)`,
      };
    }

    let groupTokens: string[] = [];

    if (normalizedInput[i] === "(") {
      const startInner = i + 1;
      let pDepth = 1;
      let qMode = false;
      let qc = '"';
      i++;
      while (i < n && pDepth > 0) {
        const c = normalizedInput[i];
        if ((c === '"' || c === "'") && normalizedInput[i - 1] !== "\\") {
          if (!qMode) {
            qMode = true;
            qc = c;
          } else if (c === qc) {
            qMode = false;
          }
        } else if (!qMode) {
          if (c === "(") pDepth++;
          else if (c === ")") pDepth--;
        }
        i++;
      }
      const innerContent = normalizedInput.slice(startInner, i - 1);
      groupTokens = parseGroupInnerTokens(innerContent, allowLatinSpaces);
    } else {
      const startBare = i;
      let qMode = false;
      let qc = '"';
      while (i < n) {
        const c = normalizedInput[i];
        if ((c === '"' || c === "'") && normalizedInput[i - 1] !== "\\") {
          if (!qMode) {
            qMode = true;
            qc = c;
          } else if (c === qc) {
            qMode = false;
          }
        } else if (!qMode) {
          if (c === "(" || c === ")" || c === "+" || c === "&" || c === "~" || c === "-" || c === "!") {
            break;
          }
        }
        i++;
      }
      const bareContent = normalizedInput.slice(startBare, i).trim();
      groupTokens = parseGroupInnerTokens(bareContent, allowLatinSpaces);
    }

    if (op === "+") {
      positiveGroups.push(groupTokens);
    } else if (op === "~") {
      groupTokens.forEach((t) => {
        if (!ignoreKeywords.includes(t)) ignoreKeywords.push(t);
      });
    } else if (op === "-") {
      groupTokens.forEach((t) => {
        if (!excludeKeywords.includes(t)) excludeKeywords.push(t);
      });
    }
  }

  const groupPacks: string[] = [];
  let groupPacksRelation: "and" | "or" = "and";
  const keywordGroupsList: string[][] = [];

  if (separateIndependentPacks) {
    let purePackGroupCount = 0;
    let hasMultiPackOrGroup = false;

    positiveGroups.forEach((grp) => {
      const isPurePackGroup =
        grp.length > 0 && grp.every((tok) => !!findKeywordPack(tok));
      if (isPurePackGroup) {
        purePackGroupCount++;
        if (grp.length >= 2) {
          hasMultiPackOrGroup = true;
        }
        grp.forEach((tok) => {
          const pack = findKeywordPack(tok);
          const code = pack ? pack.code : tok;
          if (!groupPacks.includes(code)) {
            groupPacks.push(code);
          }
        });
      } else {
        keywordGroupsList.push(grp);
      }
    });

    if (hasMultiPackOrGroup && purePackGroupCount === 1) {
      groupPacksRelation = "or";
    } else {
      groupPacksRelation = "and";
    }
  } else {
    keywordGroupsList.push(...positiveGroups);
  }

  const mainKeywords = keywordGroupsList[0] || [];
  const subKeywords = keywordGroupsList[1] || [];
  const secondaryKeywords = keywordGroupsList.slice(2).flat();

  const uniqueSecondary: string[] = [];
  secondaryKeywords.forEach((t) => {
    if (!uniqueSecondary.includes(t)) uniqueSecondary.push(t);
  });

  if (
    groupPacks.length === 0 &&
    mainKeywords.length === 0 &&
    (subKeywords.length > 0 ||
      uniqueSecondary.length > 0 ||
      ignoreKeywords.length > 0 ||
      excludeKeywords.length > 0)
  ) {
    return {
      valid: false,
      error: "语法错误：请至少配置一个词包或主词，例如：(@陕西省地域词包) + (大雁塔) + (打人)",
    };
  }

  return {
    valid: true,
    fields: {
      groupPacks,
      groupPacksRelation,
      mainKeywords,
      subKeywords,
      secondaryKeywords: uniqueSecondary,
      ignoreKeywords,
      excludeKeywords,
    },
  };
}
