// Curated, public list of AI providers and app-hosting domains.
// Every entry is a publicly documented product domain. Matching is by domain suffix
// (so "api.openai.com" also matches "eu.api.openai.com"), most specific suffix wins.

export type Category =
  | "assistant"
  | "model-api"
  | "coding"
  | "builder"
  | "agents"
  | "meetings"
  | "media"
  | "vector-db"
  | "hosting";

export const CATEGORY_LABEL: Record<Category, string> = {
  assistant: "Chat assistant",
  "model-api": "Model API",
  coding: "Coding assistant",
  builder: "AI app builder",
  agents: "Agents & automation",
  meetings: "Meeting notes",
  media: "Writing & media",
  "vector-db": "Vector database",
  hosting: "App hosting",
};

export interface Service {
  id: string;
  name: string;
  vendor: string;
  category: Category;
  domains: string[];
  /** Hosting platforms whose subdomains are individual apps someone deployed. */
  appHost?: "ai-builder" | "generic" | "tunnel";
  /** Domains that are the platform itself, not a deployed app. */
  platformHosts?: string[];
}

export const SERVICES: Service[] = [
  // Chat assistants
  { id: "chatgpt", name: "ChatGPT", vendor: "OpenAI", category: "assistant", domains: ["chatgpt.com", "chat.openai.com"] },
  { id: "claude", name: "Claude", vendor: "Anthropic", category: "assistant", domains: ["claude.ai"] },
  { id: "gemini", name: "Gemini", vendor: "Google", category: "assistant", domains: ["gemini.google.com", "bard.google.com"] },
  { id: "ms-copilot", name: "Microsoft Copilot", vendor: "Microsoft", category: "assistant", domains: ["copilot.microsoft.com"] },
  { id: "perplexity", name: "Perplexity", vendor: "Perplexity", category: "assistant", domains: ["perplexity.ai"] },
  { id: "deepseek-chat", name: "DeepSeek Chat", vendor: "DeepSeek", category: "assistant", domains: ["chat.deepseek.com", "deepseek.com"] },
  { id: "grok", name: "Grok", vendor: "xAI", category: "assistant", domains: ["grok.com"] },
  { id: "le-chat", name: "Le Chat", vendor: "Mistral AI", category: "assistant", domains: ["chat.mistral.ai"] },
  { id: "meta-ai", name: "Meta AI", vendor: "Meta", category: "assistant", domains: ["meta.ai"] },
  { id: "poe", name: "Poe", vendor: "Quora", category: "assistant", domains: ["poe.com"] },
  { id: "character", name: "Character.AI", vendor: "Character.AI", category: "assistant", domains: ["character.ai"] },

  // Model APIs
  { id: "openai-api", name: "OpenAI API", vendor: "OpenAI", category: "model-api", domains: ["api.openai.com"] },
  { id: "anthropic-api", name: "Anthropic API", vendor: "Anthropic", category: "model-api", domains: ["api.anthropic.com"] },
  { id: "gemini-api", name: "Gemini API", vendor: "Google", category: "model-api", domains: ["generativelanguage.googleapis.com"] },
  { id: "vertex-ai", name: "Vertex AI", vendor: "Google Cloud", category: "model-api", domains: ["aiplatform.googleapis.com"] },
  { id: "azure-openai", name: "Azure OpenAI", vendor: "Microsoft", category: "model-api", domains: ["openai.azure.com"] },
  { id: "bedrock", name: "Amazon Bedrock", vendor: "AWS", category: "model-api", domains: [] }, // regex below
  { id: "mistral-api", name: "Mistral API", vendor: "Mistral AI", category: "model-api", domains: ["api.mistral.ai"] },
  { id: "cohere-api", name: "Cohere API", vendor: "Cohere", category: "model-api", domains: ["api.cohere.com", "api.cohere.ai"] },
  { id: "groq-api", name: "Groq API", vendor: "Groq", category: "model-api", domains: ["api.groq.com"] },
  { id: "together-api", name: "Together AI", vendor: "Together AI", category: "model-api", domains: ["api.together.xyz", "api.together.ai"] },
  { id: "openrouter", name: "OpenRouter", vendor: "OpenRouter", category: "model-api", domains: ["openrouter.ai"] },
  { id: "deepseek-api", name: "DeepSeek API", vendor: "DeepSeek", category: "model-api", domains: ["api.deepseek.com"] },
  { id: "replicate", name: "Replicate", vendor: "Replicate", category: "model-api", domains: ["api.replicate.com", "replicate.com"] },
  { id: "hf-inference", name: "Hugging Face Inference", vendor: "Hugging Face", category: "model-api", domains: ["api-inference.huggingface.co", "router.huggingface.co"] },

  // Coding assistants
  { id: "gh-copilot", name: "GitHub Copilot", vendor: "GitHub", category: "coding", domains: ["api.githubcopilot.com", "copilot-proxy.githubusercontent.com"] },
  { id: "cursor", name: "Cursor", vendor: "Anysphere", category: "coding", domains: ["cursor.sh", "cursor.com"] },
  { id: "windsurf", name: "Windsurf / Codeium", vendor: "Windsurf", category: "coding", domains: ["codeium.com", "windsurf.com"] },
  { id: "tabnine", name: "Tabnine", vendor: "Tabnine", category: "coding", domains: ["tabnine.com"] },

  // AI app builders (the editors themselves)
  { id: "lovable", name: "Lovable", vendor: "Lovable", category: "builder", domains: ["lovable.dev"] },
  { id: "bolt", name: "Bolt.new", vendor: "StackBlitz", category: "builder", domains: ["bolt.new"] },
  { id: "v0", name: "v0", vendor: "Vercel", category: "builder", domains: ["v0.dev", "v0.app"] },
  { id: "replit", name: "Replit", vendor: "Replit", category: "builder", domains: ["replit.com"] },
  { id: "base44", name: "Base44", vendor: "Base44", category: "builder", domains: ["base44.com"] },

  // Agents & automation
  { id: "n8n", name: "n8n Cloud", vendor: "n8n", category: "agents", domains: ["n8n.cloud"] },
  { id: "zapier", name: "Zapier", vendor: "Zapier", category: "agents", domains: ["zapier.com"] },
  { id: "make", name: "Make", vendor: "Make", category: "agents", domains: ["make.com"] },
  { id: "langsmith", name: "LangSmith", vendor: "LangChain", category: "agents", domains: ["smith.langchain.com", "api.smith.langchain.com"] },

  // Meeting notes
  { id: "otter", name: "Otter.ai", vendor: "Otter", category: "meetings", domains: ["otter.ai"] },
  { id: "fireflies", name: "Fireflies.ai", vendor: "Fireflies", category: "meetings", domains: ["fireflies.ai"] },
  { id: "fathom", name: "Fathom", vendor: "Fathom", category: "meetings", domains: ["fathom.video"] },
  { id: "readai", name: "Read AI", vendor: "Read AI", category: "meetings", domains: ["read.ai"] },
  { id: "tldv", name: "tl;dv", vendor: "tl;dv", category: "meetings", domains: ["tldv.io"] },

  // Writing & media
  { id: "jasper", name: "Jasper", vendor: "Jasper", category: "media", domains: ["jasper.ai"] },
  { id: "midjourney", name: "Midjourney", vendor: "Midjourney", category: "media", domains: ["midjourney.com"] },
  { id: "elevenlabs", name: "ElevenLabs", vendor: "ElevenLabs", category: "media", domains: ["elevenlabs.io"] },
  { id: "runway", name: "Runway", vendor: "Runway", category: "media", domains: ["runwayml.com"] },
  { id: "gamma", name: "Gamma", vendor: "Gamma", category: "media", domains: ["gamma.app"] },
  { id: "heygen", name: "HeyGen", vendor: "HeyGen", category: "media", domains: ["heygen.com"] },
  { id: "suno", name: "Suno", vendor: "Suno", category: "media", domains: ["suno.com"] },

  // Vector databases
  { id: "pinecone", name: "Pinecone", vendor: "Pinecone", category: "vector-db", domains: ["pinecone.io"] },
  { id: "qdrant", name: "Qdrant Cloud", vendor: "Qdrant", category: "vector-db", domains: ["cloud.qdrant.io"] },

  // Where employee-built apps live. Subdomains are individual deployed apps.
  { id: "lovable-app", name: "Lovable apps", vendor: "Lovable", category: "hosting", domains: ["lovable.app"], appHost: "ai-builder" },
  { id: "replit-app", name: "Replit apps", vendor: "Replit", category: "hosting", domains: ["replit.app", "repl.co"], appHost: "ai-builder" },
  { id: "base44-app", name: "Base44 apps", vendor: "Base44", category: "hosting", domains: ["base44.app"], appHost: "ai-builder" },
  { id: "streamlit", name: "Streamlit Community Cloud", vendor: "Snowflake", category: "hosting", domains: ["streamlit.app"], appHost: "ai-builder" },
  { id: "hf-spaces", name: "Hugging Face Spaces", vendor: "Hugging Face", category: "hosting", domains: ["hf.space"], appHost: "ai-builder" },
  { id: "gradio", name: "Gradio share links", vendor: "Hugging Face", category: "hosting", domains: ["gradio.live"], appHost: "ai-builder" },
  { id: "vercel-app", name: "Vercel deployments", vendor: "Vercel", category: "hosting", domains: ["vercel.app"], appHost: "generic" },
  { id: "netlify-app", name: "Netlify sites", vendor: "Netlify", category: "hosting", domains: ["netlify.app"], appHost: "generic" },
  { id: "cf-pages", name: "Cloudflare Pages / Workers", vendor: "Cloudflare", category: "hosting", domains: ["pages.dev", "workers.dev"], appHost: "generic" },
  { id: "render", name: "Render", vendor: "Render", category: "hosting", domains: ["onrender.com"], appHost: "generic" },
  { id: "fly", name: "Fly.io", vendor: "Fly.io", category: "hosting", domains: ["fly.dev"], appHost: "generic" },
  { id: "railway", name: "Railway", vendor: "Railway", category: "hosting", domains: ["up.railway.app"], appHost: "generic" },
  { id: "ngrok", name: "ngrok tunnels", vendor: "ngrok", category: "hosting", domains: ["ngrok-free.app", "ngrok.app", "ngrok.io"], appHost: "tunnel" },
  { id: "cf-tunnel", name: "Cloudflare quick tunnels", vendor: "Cloudflare", category: "hosting", domains: ["trycloudflare.com"], appHost: "tunnel" },
  { id: "localtunnel", name: "localtunnel", vendor: "localtunnel", category: "hosting", domains: ["loca.lt"], appHost: "tunnel" },
];

const BY_SUFFIX = new Map<string, Service>();
for (const s of SERVICES) for (const d of s.domains) BY_SUFFIX.set(d, s);
const BEDROCK = /^bedrock(-runtime|-agent-runtime)?(-fips)?\.[a-z0-9-]+\.amazonaws\.com$/;
const BEDROCK_SVC = SERVICES.find((s) => s.id === "bedrock")!;

export interface Match {
  service: Service;
  suffix: string;
}

/** Normalise a host: lowercase, strip scheme/port/path/trailing dot. */
export function normHost(raw: string): string {
  let h = raw.trim().toLowerCase();
  const scheme = h.indexOf("://");
  if (scheme >= 0) h = h.slice(scheme + 3);
  const slash = h.search(/[/?#]/);
  if (slash >= 0) h = h.slice(0, slash);
  const at = h.lastIndexOf("@");
  if (at >= 0) h = h.slice(at + 1);
  const colon = h.lastIndexOf(":");
  if (colon > 0 && /^\d+$/.test(h.slice(colon + 1))) h = h.slice(0, colon);
  if (h.endsWith(".")) h = h.slice(0, -1);
  return h;
}

export function matchHost(host: string): Match | null {
  if (BEDROCK.test(host)) return { service: BEDROCK_SVC, suffix: "amazonaws.com" };
  let h = host;
  for (;;) {
    const s = BY_SUFFIX.get(h);
    if (s) return { service: s, suffix: h };
    const dot = h.indexOf(".");
    if (dot < 0) return null;
    h = h.slice(dot + 1);
  }
}

export const DOMAIN_COUNT = SERVICES.reduce((n, s) => n + s.domains.length, 0) + 1;

export const AI_NAME_HINT = /(^|[-.])(ai|gpt|llm|bot|agent|agents|chat|copilot|assistant|rag|genai|claude|gemini|openai|prompt)s?([-.0-9]|$)/;
