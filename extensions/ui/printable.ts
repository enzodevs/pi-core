import * as tui from "@earendil-works/pi-tui";

/** Decode terminal text without accepting control sequences as typed or pasted text. */
export function printableInput(data: string): string | undefined {
	if (!/[\p{Cc}]/u.test(data)) return data;
	// decodePrintableKey was added in 1.8; older peers can still decode Kitty input.
	return (tui.decodePrintableKey ?? tui.decodeKittyPrintable)?.(data);
}
