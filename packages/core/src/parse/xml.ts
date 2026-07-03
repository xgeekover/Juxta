import type { CompareOptions, ParseResult } from "@juxta/shared";
import { XMLParser, XMLValidator } from "fast-xml-parser";
import { xmlToCanon } from "../canonical/model";

export function parseXml(text: string, options: CompareOptions): ParseResult {
  const validation = XMLValidator.validate(text, { allowBooleanAttributes: true });
  if (validation !== true) {
    const e = validation.err;
    return {
      ok: false,
      format: "xml",
      error: { message: `${e.code}: ${e.msg}`, line: e.line, column: e.col },
    };
  }

  const parser = new XMLParser({
    ignoreAttributes: false,
    attributeNamePrefix: "@",
    textNodeName: "#text",
    trimValues: options.trimWhitespace,
    // XML 스칼라는 문자열로 유지한다 — 타입/느슨한 비교는 diff 옵션이 담당.
    parseTagValue: false,
    parseAttributeValue: false,
    removeNSPrefix: options.ignoreXmlNamespace,
    ignoreDeclaration: true,
    ignorePiTags: true,
    processEntities: true,
  });

  const raw = parser.parse(text);
  return { ok: true, format: "xml", node: xmlToCanon(raw, options.collapseTextNodes) };
}
