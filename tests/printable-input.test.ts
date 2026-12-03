import { expect, it } from "vitest";
import { printableInput } from "../extensions/ui/printable.js";

it("preserves pasted text and decodes shifted xterm and Kitty text, but ignores control input", () => {
	expect(printableInput("Hello:世界")).toBe("Hello:世界");
	expect(printableInput("\x1b[27;2;58~")).toBe(":");
	expect(printableInput("\x1b[100:68;2u")).toBe("D");
	for (const input of ["\x1b[27;5;100~", "\x1b[A", "a\nb"]) expect(printableInput(input)).toBeUndefined();
});
