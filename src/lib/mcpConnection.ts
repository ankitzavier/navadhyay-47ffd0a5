/** Public MCP endpoint for this deployment (not a secret). */
export function mcpServerUrl(configuredSupabaseUrl: string, projectId: string): string {
  const supabaseUrl = new URL(configuredSupabaseUrl);
  const authority = configuredSupabaseUrl.match(/^https?:\/\/([^/?#]*)/i)?.[1];
  const loopbackAuthority = /^(?:localhost|127(?:\.\d{1,3}){3}|\[::1\])(?::\d+)?$/i.test(authority ?? "");
  if (!authority || authority.includes("@") || configuredSupabaseUrl.includes("?") || configuredSupabaseUrl.includes("#") || (supabaseUrl.protocol === "http:" && !loopbackAuthority)) {
    throw new Error("VITE_SUPABASE_URL must use HTTPS unless it targets localhost or a loopback IP, and must not contain credentials, query, or fragment");
  }
  const legacyLovableCloud = supabaseUrl.hostname.endsWith(".lovable.cloud") && !supabaseUrl.hostname.startsWith("c--");
  const dataPlaneUrl = legacyLovableCloud ? `https://${projectId}.supabase.co` : supabaseUrl.toString().replace(/\/+$/, "");
  return `${dataPlaneUrl}/functions/v1/mcp`;
}

const RESERVED = ["workspace", "computer-use", "claude-in-chrome", "claude-preview", "claude-browser"];

export function claudeCodeServerName(appName: string): string {
  const slug = appName.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 63).replace(/-+$/g, "") || "lovable-app";
  return RESERVED.includes(slug) ? `${slug}-app` : slug;
}

export function claudeCodeInstallCommand(appName: string, url: string): string {
  return `claude mcp add --scope user --transport http ${claudeCodeServerName(appName)} '${url.replace(/'/g, `'\\''`)}'`;
}

export function claudeConnectorLink(appName: string, url: string): string {
  return `https://claude.ai/customize/connectors?modal=add-custom-connector&connectorName=${encodeURIComponent(appName)}&connectorUrl=${encodeURIComponent(url)}`;
}

export const CHATGPT_DEVELOPER_MODE_LINK = "https://chatgpt.com/#settings/Connectors/Advanced";
export const CHATGPT_NEW_CONNECTOR_LINK = "https://chatgpt.com/plugins#settings/Connectors?create-connector=true&redirectAfter=%2Fplugins";
