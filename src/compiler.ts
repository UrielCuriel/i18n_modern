/**
 * Turns a raw locale object into the compiled format of ./compiled.ts.
 *
 * It runs once per locale (when it is loaded, or ahead of time with the CLI
 * or the Bun macro), so `get()` never has to tokenize or parse anything.
 */
import { NodeType, Parser, TokenType, Tokenizer } from "./evaluator";
import type {
  ASTNode,
  BinaryOpNode,
  IdentifierNode,
  LiteralNode,
  LogicalOpNode,
} from "./evaluator";
import { compileText } from "./compiled";
import type {
  CExpr,
  CExprOperator,
  CNode,
  CObject,
  CompiledLocale,
} from "./compiled";
import type { ILocales } from "./types";

const COMPARISON = /[<>]|[=!]=/;
const NEVER: CExpr = ["l", false];

function toExpr(node: ASTNode): CExpr {
  switch (node.type) {
    case NodeType.LITERAL:
      return ["l", (node as LiteralNode).value];
    case NodeType.IDENTIFIER:
      return ["v", (node as IdentifierNode).name];
    case NodeType.BINARY_OP: {
      const binary = node as BinaryOpNode;
      return [
        binary.operatorValue as CExprOperator,
        toExpr(binary.left),
        toExpr(binary.right),
      ];
    }
    case NodeType.LOGICAL_OP: {
      const logical = node as LogicalOpNode;
      return [
        logical.operator === TokenType.AND ? "&&" : "||",
        toExpr(logical.left),
        toExpr(logical.right),
      ];
    }
    default:
      return NEVER;
  }
}

/** True when a key is a condition such as "[count] > 5". */
export function isConditionKey(key: string): boolean {
  return COMPARISON.test(key);
}

/**
 * Parses a conditional key. A key that cannot be parsed never matches,
 * which is what the runtime evaluator used to do with invalid expressions.
 */
export function compileExpression(key: string): CExpr {
  try {
    return toExpr(new Parser(new Tokenizer(key).tokenize()).parse());
  } catch {
    return NEVER;
  }
}

function compileNode(value: unknown): CNode | undefined {
  if (typeof value === "string") {
    return compileText(value);
  }
  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  if (value && typeof value === "object") {
    return compileObject(value as Record<string, unknown>);
  }
  return undefined;
}

function compileObject(raw: Record<string, unknown>): CObject {
  const k: Record<string, CNode> = {};
  let e: Record<string, CExpr> | undefined;
  for (const key of Object.keys(raw)) {
    const child = compileNode(raw[key]);
    if (child === undefined) continue;
    k[key] = child;
    if (key !== "default" && isConditionKey(key)) {
      (e ??= {})[key] = compileExpression(key);
    }
  }
  return e ? { k, e } : { k };
}

/** Compiles a whole locale. The result is plain JSON-serializable data. */
export function compileLocale(locale: ILocales): CompiledLocale {
  return { $i18n: 1, r: compileObject(locale as Record<string, unknown>) };
}
