import { describe, expect, it } from "vitest";
import { courseProgress, courseVideoPath, formatDuration } from "./courses";

describe("course progress", () => {
  it("uses completed and total lesson counts without inventing progress for an empty course", () => {
    expect(courseProgress(3, 8)).toBe(38);
    expect(courseProgress(0, 0)).toBe(0);
    expect(courseProgress(12, 8)).toBe(100);
  });
});

describe("course video paths", () => {
  it("scopes each MP4 to its uploader, course and lesson", () => {
    expect(courseVideoPath("user-1", "course-2", "lesson-3")).toBe("user-1/course-2/lesson-3.mp4");
  });
});

describe("course durations", () => {
  it("formats real seconds in the selected interface language", () => {
    expect(formatDuration(23_400)).toBe("6s 30dk");
    expect(formatDuration(23_400, true)).toBe("6h 30min");
    expect(formatDuration(480)).toBe("8dk");
  });
});
