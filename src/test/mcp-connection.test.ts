import { describe, expect, it } from "vitest";
import { claudeCodeInstallCommand, claudeCodeServerName, mcpServerUrl } from "@/lib/mcpConnection";

describe("MCP connection details", () => {
  it("builds the server URL from the backend URL", () => {
    expect(mcpServerUrl("https://abc.supabase.co/", "abc")).toBe("https://abc.supabase.co/functions/v1/mcp");
    expect(mcpServerUrl("https://abc.lovable.cloud", "abc")).toBe("https://abc.supabase.co/functions/v1/mcp");
  });

  it("refuses insecure or credentialed backend URLs", () => {
    expect(() => mcpServerUrl("http://abc.supabase.co", "abc")).toThrow();
    expect(() => mcpServerUrl("https://user@abc.supabase.co", "abc")).toThrow();
  });

  it("makes a safe Claude Code command", () => {
    expect(claudeCodeServerName("Navadhyay App!")).toBe("navadhyay-app");
    expect(claudeCodeServerName("Workspace")).toBe("workspace-app");
    expect(claudeCodeServerName("***")).toBe("lovable-app");
    expect(claudeCodeInstallCommand("Navadhyay", "https://x.co/a'b")).toBe("claude mcp add --scope user --transport http navadhyay 'https://x.co/a'\\''b'");
  });
});
