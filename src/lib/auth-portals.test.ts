import { describe, expect, it } from "vitest";
import { portalDestination } from "./auth-portals";

describe("role-specific login destinations", () => {
  it("opens learning for ordinary members", () => { expect(portalDestination("student", [])).toBe("/dashboard"); });
  it("requires instructor approval", () => { expect(portalDestination("instructor", [])).toBeNull(); expect(portalDestination("instructor", ["sirket"])).toBeNull(); expect(portalDestination("instructor", ["egitmen"])).toBe("/egitim-yonetimi"); });
  it("requires company approval for HR", () => { expect(portalDestination("hr", [])).toBeNull(); expect(portalDestination("hr", ["egitmen"])).toBeNull(); expect(portalDestination("hr", ["sirket"])).toBe("/sirket"); });
  it("allows admins into both workspaces", () => { expect(portalDestination("instructor", ["admin"])).toBe("/egitim-yonetimi"); expect(portalDestination("hr", ["admin"])).toBe("/sirket"); });
});