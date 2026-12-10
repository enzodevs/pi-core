import type { ToolResultEvent } from "@earendil-works/pi-coding-agent";

// Whole command match: do not mistake `npm test && cat file` for a test log.
const runner =
	/^(?:make (?:test|check|build)|(?:npm|pnpm|yarn) (?:test|run (?:test|build|check))|go test (?:-v )?\.\/\.\.\.|cargo (?:test|build)|vitest run|pytest(?: -v)?)$/;
const routine =
	/^\s*(?:[✓✔]|PASS\s|ok\s+\S|test \S.* \.\.\. ok$|\[\s*\d+%\]\s+(?:Building|Linking)|Compiling\s+\S)/;
const important = /warn|error|fail|panic|skip|retry|flaky|deprecat|timeout|exception|todo/i;

export function candidate(event: ToolResultEvent) {
	if (
		event.toolName !== "bash" ||
		event.parentToolCallId ||
		event.isError ||
		event.usage ||
		event.content.length !== 1 ||
		typeof event.input.command !== "string" ||
		!runner.test(event.input.command.trim())
	)
		return;
	const part = event.content[0];
	if (part.type !== "text" || (event.details && Object.values(event.details).some(Boolean))) return;
	const text = part.text;
	const bytes = Buffer.byteLength(text);
	if (bytes < 8192 || bytes > 48 * 1024) return;
	const structured = event.structuredContent;
	if (
		structured !== undefined &&
		(!structured ||
			typeof structured !== "object" ||
			!("output" in structured) ||
			structured.truncated !== false ||
			structured.exit_code !== 0 ||
			structured.output !== text)
	)
		return;
	const lines = text.split("\n");
	const rows = lines.flatMap((line, i) =>
		i > 1 && i < lines.length - 3 && routine.test(line) && !important.test(line)
			? [[i + 1, line] as const]
			: [],
	);
	if (rows.length < 32 || rows.reduce((sum, [, line]) => sum + Buffer.byteLength(line), 0) < bytes * 0.5)
		return;
	return { text, bytes, lines, rows, structured };
}

export function excerpt(log: NonNullable<ReturnType<typeof candidate>>, answer: string) {
	let picks: unknown;
	try {
		picks = JSON.parse(answer);
	} catch {
		return;
	}
	const removable = new Set(log.rows.map(([n]) => n));
	if (
		!Array.isArray(picks) ||
		picks.length > 24 ||
		picks.some((n) => !Number.isInteger(n) || !removable.has(n))
	)
		return;
	for (const n of picks) removable.delete(n);
	// A selected slow line alone is not proof of a maximum. Certify it only
	// when every recognized progress row ends in a comparable elapsed time.
	const timed = log.lines.flatMap((line, i) => {
		if (!routine.test(line)) return [];
		const match = /\s(\d+(?:\.\d+)?)(ms|s)\s*$/.exec(line);
		return [{ n: i + 1, ms: match ? Number(match[1]) * (match[2] === "s" ? 1000 : 1) : Number.NaN }];
	});
	const kept: string[] = [];
	if (timed.length && timed.every((row) => Number.isFinite(row.ms))) {
		const slowest = timed.reduce((best, row) => (row.ms > best.ms ? row : best));
		removable.delete(slowest.n);
		kept.push(
			`Verified across all ${timed.length} recognized progress rows before selection: maximum reported duration ${slowest.ms} ms (original line ${slowest.n}: ${log.lines[slowest.n - 1]}).`,
		);
	}
	let omitted = 0;
	for (const [i, line] of log.lines.entries()) {
		if (removable.has(i + 1)) {
			omitted++;
			continue;
		}
		if (omitted) kept.push(`… ${omitted} progress lines omitted …`);
		omitted = 0;
		kept.push(line);
	}
	const text = kept.join("\n");
	if (Buffer.byteLength(text) + 512 <= log.bytes * 0.75) return text;
}
