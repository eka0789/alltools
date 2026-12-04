import { describe, expect, it } from "vitest";
import { parseChatCompletion } from "@/lib/ai-review";

// Some OpenAI-compatible relays (e.g. openagentic.id) return
// Content-Type: application/json with an SSE terminator appended, which used
// to make res.json() throw and silently downgrade AI review to heuristics.
describe("parseChatCompletion", () => {
  const completion = {
    id: "chatcmpl-relay",
    choices: [{ message: { role: "assistant", content: "pong" } }],
  };

  it("parses a plain JSON body", () => {
    const parsed = parseChatCompletion(JSON.stringify(completion)) as typeof completion;
    expect(parsed.choices[0].message.content).toBe("pong");
  });

  it("parses JSON followed by an SSE [DONE] terminator", () => {
    const raw = `${JSON.stringify(completion)}data: [DONE]\n\n`;
    const parsed = parseChatCompletion(raw) as typeof completion;
    expect(parsed.choices[0].message.content).toBe("pong");
  });

  it("parses SSE-framed payloads, ignoring the terminator", () => {
    const raw = `data: ${JSON.stringify(completion)}\n\ndata: [DONE]\n\n`;
    const parsed = parseChatCompletion(raw) as typeof completion;
    expect(parsed.choices[0].message.content).toBe("pong");
  });

  it("still throws on a body without JSON", () => {
    expect(() => parseChatCompletion("data: [DONE]\n\n")).toThrow();
  });
});
