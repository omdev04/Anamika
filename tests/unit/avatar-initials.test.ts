import { describe, expect, it } from "vitest";
import { getAvatarInitials } from "@/lib/avatar-initials";

describe("getAvatarInitials", () => {
    it("uses the first and last initials from a customer name", () => {
        expect(getAvatarInitials("Ananya Sharma")).toBe("AS");
        expect(getAvatarInitials("Ananya Priya Sharma")).toBe("AS");
    });

    it("uses one initial for a single-word name", () => {
        expect(getAvatarInitials("Ananya")).toBe("A");
    });

    it("ignores extra whitespace and returns a fallback for an empty name", () => {
        expect(getAvatarInitials("  ananya   sharma  ")).toBe("AS");
        expect(getAvatarInitials("  ")).toBe("?");
    });
});
