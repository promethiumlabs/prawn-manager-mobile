import { describe, it, expect } from "vitest";
import { formatTime12h, formatTimingLabel } from "./dates";

describe("formatTime12h", () => {
  it("converts 24-hour times to 12-hour AM/PM format", () => {
    expect(formatTime12h("00:00")).toBe("12:00 AM");
    expect(formatTime12h("00:30")).toBe("12:30 AM");
    expect(formatTime12h("06:00")).toBe("6:00 AM");
    expect(formatTime12h("11:45")).toBe("11:45 AM");
    expect(formatTime12h("12:00")).toBe("12:00 PM");
    expect(formatTime12h("16:00")).toBe("4:00 PM");
    expect(formatTime12h("21:05:00")).toBe("9:05 PM");
  });

  it("handles empty, already formatted, or unrecognized values safely", () => {
    expect(formatTime12h(undefined)).toBe("");
    expect(formatTime12h(null)).toBe("");
    expect(formatTime12h("  ")).toBe("");
    expect(formatTime12h("6:00 AM")).toBe("6:00 AM");
    expect(formatTime12h("25:00")).toBe("25:00");
  });
});

describe("formatTimingLabel", () => {
  it("formats timing name with AM/PM time when present", () => {
    expect(formatTimingLabel("Morning", "06:00")).toBe("Morning (6:00 AM)");
    expect(formatTimingLabel("Afternoon", "16:00")).toBe("Afternoon (4:00 PM)");
    expect(formatTimingLabel("Evening", "21:00")).toBe("Evening (9:00 PM)");
  });

  it("returns only the timing name when time is missing", () => {
    expect(formatTimingLabel("Morning", undefined)).toBe("Morning");
    expect(formatTimingLabel("Morning", "")).toBe("Morning");
  });
});
