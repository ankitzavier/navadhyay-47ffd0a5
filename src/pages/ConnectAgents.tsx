import { useMemo, useState } from "react";
import { Link } from "@/lib/router-compat";
import { ArrowLeft, Check, Copy, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  CHATGPT_DEVELOPER_MODE_LINK,
  CHATGPT_NEW_CONNECTOR_LINK,
  claudeCodeInstallCommand,
  claudeCodeServerName,
  claudeConnectorLink,
  mcpServerUrl,
} from "@/lib/mcpConnection";

const APP_NAME = "Navadhyay";

function CopyField({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };
  return (
    <div className="flex items-stretch gap-2">
      <code className="min-w-0 flex-1 overflow-x-auto whitespace-nowrap rounded-xl border border-border bg-muted px-3 py-2.5 text-sm text-foreground">{value}</code>
      <Button type="button" variant="outline" onClick={copy} aria-label={label} className="shrink-0">
        {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
        <span className="ml-2 hidden sm:inline">{copied ? "Copied" : "Copy"}</span>
      </Button>
    </div>
  );
}

function OutLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-primary underline underline-offset-2">
      {children}<ExternalLink className="h-3.5 w-3.5" />
    </a>
  );
}

function Steps({ children }: { children: React.ReactNode }) {
  return <ol className="list-decimal space-y-2.5 pl-5 text-sm leading-relaxed text-muted-foreground marker:font-semibold marker:text-foreground">{children}</ol>;
}

const CLIENTS = [
  { id: "chatgpt", label: "ChatGPT" },
  { id: "claude", label: "Claude" },
  { id: "claude-code", label: "Claude Code" },
  { id: "other", label: "Other" },
];

export default function ConnectAgents() {
  const url = useMemo(() => {
    try {
      return mcpServerUrl(import.meta.env["VITE_SUPABASE_URL"], import.meta.env["VITE_SUPABASE_PROJECT_ID"]);
    } catch {
      return null;
    }
  }, []);

  if (!url) {
    return <main className="min-h-screen bg-background p-6 text-sm text-muted-foreground">The connection address is not available right now. Please try again later.</main>;
  }

  const installCommand = claudeCodeInstallCommand(APP_NAME, url);
  const serverName = claudeCodeServerName(APP_NAME);

  return (
    <main className="min-h-screen bg-background">
      <div className="mx-auto max-w-2xl space-y-8 px-4 py-8 sm:py-12">
        <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> Back to Navadhyay
        </Link>

        <header className="space-y-2">
          <h1 className="font-display text-3xl font-bold text-foreground">Connect your AI assistant</h1>
          <p className="text-muted-foreground">
            Use Navadhyay from ChatGPT, Claude or another AI assistant. It can search libraries, hostels, PGs and books, and read your own profile and listings after you sign in.
          </p>
        </header>

        <section className="space-y-3 rounded-3xl border border-border bg-card p-5">
          <h2 className="font-display text-lg font-semibold text-foreground">Server URL</h2>
          <CopyField value={url} label="Copy server URL" />
          <p className="text-xs text-muted-foreground">Paste this address when your assistant asks for a server or connector URL.</p>
        </section>

        <section className="space-y-4 rounded-3xl border border-border bg-card p-5">
          <h2 className="font-display text-lg font-semibold text-foreground">Connect</h2>
          <Tabs defaultValue="chatgpt">
            <TabsList className="grid w-full grid-cols-4">
              {CLIENTS.map((c) => <TabsTrigger key={c.id} value={c.id} className="text-xs sm:text-sm">{c.label}</TabsTrigger>)}
            </TabsList>
            <TabsContent value="chatgpt" className="pt-4">
              <Steps>
                <li>Open <OutLink href={CHATGPT_DEVELOPER_MODE_LINK}>ChatGPT Apps settings</OutLink> and turn on Developer mode. Read the risk notice shown there. If the option is missing, ask your ChatGPT admin to enable it.</li>
                <li>Open the <OutLink href={CHATGPT_NEW_CONNECTOR_LINK}>New plugin dialog</OutLink>.</li>
                <li>Enter <span className="font-medium text-foreground">{APP_NAME}</span> as the name and paste the server URL from above.</li>
                <li>Review the details, tick "I understand and want to continue" (ChatGPT shows this for every custom server), then click "Create".</li>
                <li>Sign in to Navadhyay when asked and approve the connection.</li>
                <li>Enable Navadhyay from the chat composer, then ask ChatGPT to use it.</li>
              </Steps>
            </TabsContent>
            <TabsContent value="claude" className="pt-4">
              <Steps>
                <li>Open <OutLink href={claudeConnectorLink(APP_NAME, url)}>Claude's add connector dialog</OutLink>. The name and URL are already filled in.</li>
                <li>Review the details and click "Add".</li>
                <li>If the filled form does not open, go to Claude's Connectors page, choose "Add custom connector", name it {APP_NAME} and paste the server URL.</li>
                <li>Sign in to Navadhyay when asked and approve the connection.</li>
                <li>Enable the connector from the chat composer, then ask Claude to use Navadhyay.</li>
              </Steps>
            </TabsContent>
            <TabsContent value="claude-code" className="space-y-4 pt-4">
              <CopyField value={installCommand} label="Copy install command" />
              <Steps>
                <li>Run the command above in a terminal.</li>
                <li>Start Claude Code and run <code className="rounded bg-muted px-1.5 py-0.5 text-foreground">/mcp</code> to confirm Navadhyay is connected. Sign in from that menu when asked.</li>
                <li>Ask Claude Code to use Navadhyay.</li>
              </Steps>
            </TabsContent>
            <TabsContent value="other" className="pt-4">
              <Steps>
                <li>Open your assistant's MCP server or custom connector settings.</li>
                <li>Create a remote MCP server connection.</li>
                <li>Name it {APP_NAME} and paste the server URL.</li>
                <li>Finish the sign-in and approval prompts.</li>
                <li>Enable the connection, then ask the assistant to use Navadhyay.</li>
              </Steps>
            </TabsContent>
          </Tabs>
        </section>

        <section className="space-y-4 rounded-3xl border border-border bg-card p-5">
          <div className="space-y-1">
            <h2 className="font-display text-lg font-semibold text-foreground">Refresh after Navadhyay changes</h2>
            <p className="text-xs text-muted-foreground">Assistants remember the list of actions. Refresh to get the newest ones.</p>
          </div>
          <Tabs defaultValue="chatgpt">
            <TabsList className="grid w-full grid-cols-4">
              {CLIENTS.map((c) => <TabsTrigger key={c.id} value={c.id} className="text-xs sm:text-sm">{c.label}</TabsTrigger>)}
            </TabsList>
            <TabsContent value="chatgpt" className="pt-4">
              <Steps>
                <li>Open ChatGPT's Plugins page and select Navadhyay.</li>
                <li>Scroll to "Information" and click "Refresh".</li>
                <li>ChatGPT cannot change an existing app's URL. If the URL changed, delete the app from Plugins and connect again with the latest URL.</li>
                <li>Start a new chat and ask ChatGPT to use Navadhyay.</li>
              </Steps>
            </TabsContent>
            <TabsContent value="claude" className="pt-4">
              <Steps>
                <li>Open the Connectors page and select Navadhyay.</li>
                <li>Refresh or update the connector's tools.</li>
                <li>Claude cannot change an existing connector's URL. If the URL changed, remove the connector and connect again with the latest URL.</li>
                <li>Ask Claude to use Navadhyay.</li>
              </Steps>
            </TabsContent>
            <TabsContent value="claude-code" className="pt-4">
              <Steps>
                <li>Start a new Claude Code session. It loads the latest tools when it connects.</li>
                <li>If the URL changed, run <code className="rounded bg-muted px-1.5 py-0.5 text-foreground">claude mcp remove {serverName}</code>, then run the install command again.</li>
                <li>Ask Claude Code to use Navadhyay.</li>
              </Steps>
            </TabsContent>
            <TabsContent value="other" className="pt-4">
              <Steps>
                <li>Open your assistant's MCP server or connector settings.</li>
                <li>Select the Navadhyay connection.</li>
                <li>Refresh the tool list, reload the server, or reconnect it.</li>
                <li>If the URL changed, paste the latest URL from above.</li>
                <li>Start a new chat or session and ask the assistant to use Navadhyay.</li>
              </Steps>
            </TabsContent>
          </Tabs>
        </section>
      </div>
    </main>
  );
}
