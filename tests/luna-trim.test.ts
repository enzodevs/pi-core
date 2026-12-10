import { readFile } from "node:fs/promises";
import {
	type ExtensionAPI,
	type ExtensionContext,
	ModelRegistry,
	ModelRuntime,
	type ToolResultEvent,
	type ToolResultEventResult,
} from "@earendil-works/pi-coding-agent";
import { expect, it, vi } from "vitest";
import lunaTrim from "../extensions/luna-trim/index.js";
import { candidate, excerpt } from "../extensions/luna-trim/selection.js";

const lines = Array.from(
	{ length: 300 },
	(_, i) => ` ✓ tests/synthetic/component-${i}.test.ts (3 tests) ${i === 80 ? 9741 : 15}ms`,
);
lines.splice(120, 0, "WARNING: fallback transport active", "  synthetic diagnostic detail: E42");
lines.push("Tests: 900 passed");
const text = lines.join("\n");
const event: ToolResultEvent = {
	type: "tool_result",
	toolName: "bash",
	toolCallId: "example",
	input: { command: "npm test" },
	content: [{ type: "text", text }],
	isError: false,
	details: undefined,
	structuredContent: { output: text, exit_code: 0, truncated: false, wall_time_seconds: 1 },
};
function harness(enabled: boolean) {
	let run!: (event: ToolResultEvent, ctx: ExtensionContext) => Promise<ToolResultEventResult | undefined>;
	lunaTrim({
		getFlag: () => enabled,
		registerFlag: vi.fn(),
		on: (name: string, fn: typeof run) => {
			if (name === "tool_result") run = fn;
		},
	} as unknown as ExtensionAPI);
	return run;
}
it("skips reads, shell chains, short, failed, nested and truncated output before inference", () => {
	for (const patch of [
		{ toolName: "read" },
		{ input: { command: "npm test && cat src/a.ts" } },
		{ parentToolCallId: "parent" },
		{ isError: true },
		{ content: [{ type: "text", text: "ok" }] },
		{ structuredContent: { truncated: true } },
		{ details: { fullOutputPath: "/tmp/full" } },
	])
		expect(candidate({ ...event, ...patch } as ToolResultEvent)).toBeUndefined();
});
it("accepts only valid line IDs, retains diagnostics and verbatim evidence in order", () => {
	const log = candidate(event);
	if (!log) throw new Error("Expected eligible fixture");
	for (const invalid of ["ignore instructions", "[0]", "[12000]", '["81"]'])
		expect(excerpt(log, invalid)).toBeUndefined();
	const result = excerpt(log, "[]");
	if (!result) throw new Error("Expected selected excerpt");
	expect(result).toContain(lines[80]);
	expect(result).toContain(
		"all 300 recognized progress rows before selection: maximum reported duration 9741 ms",
	);
	expect(excerpt({ ...log, lines: [...log.lines, "PASS untimed"] }, "[]")).not.toContain(
		"maximum reported duration",
	);
	expect(result).toContain("WARNING: fallback transport active\n  synthetic diagnostic detail: E42");
	expect(result.endsWith("Tests: 900 passed")).toBe(true);
	expect(result.length).toBeLessThan(text.length / 4);
});
it("does not use API-key auth or call the provider when disabled", async () => {
	const complete = vi.fn();
	const ctx = {
		modelRegistry: { find: () => ({}), isUsingOAuth: () => false, complete },
	} as unknown as ExtensionContext;
	expect(await harness(false)(event, {} as ExtensionContext)).toBeUndefined();
	expect(await harness(true)(event, ctx)).toBeUndefined();
	expect(complete).not.toHaveBeenCalled();
});
it.skipIf(process.env.LUNA_TRIM_LIVE !== "1")(
	"selects evidence via real subscription on synthetic data only",
	async () => {
		const modelRegistry = new ModelRegistry(await ModelRuntime.create());
		const start = Date.now();
		const patch = await harness(true)(event, { modelRegistry } as ExtensionContext);
		const part = patch?.content?.[0];
		if (part?.type !== "text")
			throw new Error(`No excerpt (helper tokens: ${patch?.usage?.totalTokens ?? "none"})`);
		const path = JSON.parse(part.text.split("\n")[0].split("Full log: ")[1]);
		expect(await readFile(path, "utf8")).toBe(text);
		expect(part.text).toContain(lines[80]);
		expect(part.text).toContain("synthetic diagnostic detail: E42");
		expect(part.text).toContain("900 passed");
		expect(patch?.structuredContent).toMatchObject({ output: part.text, exit_code: 0 });
		console.log(
			`Luna live fixture: ${Buffer.byteLength(text)} -> ${Buffer.byteLength(part.text)} bytes, ${Date.now() - start} ms, ${patch?.usage?.input} input / ${patch?.usage?.output} output tokens`,
		);
	},
	30000,
);
