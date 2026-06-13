import axios from 'axios';
import { AIReviewRequest, ParsedReviewIssue } from '../types';
import dotenv from 'dotenv';
dotenv.config();

type AIProvider = 'tokenrouter' | 'ollama' | 'anthropic';
const AI_PROVIDER = (process.env.AI_PROVIDER || 'tokenrouter') as AIProvider;
interface AIMessage { role: 'system' | 'user' | 'assistant'; content: string; }
interface AIResponse { content: string; model: string; provider: AIProvider; }

class AIService {
  private provider: AIProvider = AI_PROVIDER;

  async complete(messages: AIMessage[], systemPrompt?: string): Promise<AIResponse> {
    switch (this.provider) {
      case 'tokenrouter': return this.callTokenRouter(messages, systemPrompt);
      case 'ollama':      return this.callOllama(messages, systemPrompt);
      case 'anthropic':   return this.callAnthropic(messages, systemPrompt);
      default:            return this.callTokenRouter(messages, systemPrompt);
    }
  }

  private async callTokenRouter(messages: AIMessage[], systemPrompt?: string): Promise<AIResponse> {
    const apiKey  = process.env.TOKENROUTER_API_KEY!;
    const model   = process.env.TOKENROUTER_MODEL || 'minimax/minimax-m1';
    const baseUrl = process.env.TOKENROUTER_BASE_URL || 'https://api.tokenrouter.com/v1';
    if (!apiKey) throw new Error('TOKENROUTER_API_KEY not set');
    const allMessages = systemPrompt ? [{ role: 'system', content: systemPrompt } as AIMessage, ...messages] : messages;
    const response = await axios.post(`${baseUrl}/chat/completions`,
      { model, messages: allMessages, max_tokens: 4096, temperature: 0.1 },
      { headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json', 'HTTP-Referer': process.env.APP_URL || 'https://forge.local', 'X-Title': 'FORGE AI Reviewer' } }
    );
    return { content: response.data.choices[0].message.content, model, provider: 'tokenrouter' };
  }

  private async callOllama(messages: AIMessage[], systemPrompt?: string): Promise<AIResponse> {
    const baseUrl = process.env.OLLAMA_BASE_URL || 'http://localhost:11434';
    const model   = process.env.OLLAMA_MODEL || 'qwen2.5-coder:14b';
    const allMessages = systemPrompt ? [{ role: 'system', content: systemPrompt } as AIMessage, ...messages] : messages;
    const response = await axios.post(`${baseUrl}/api/chat`, { model, messages: allMessages, stream: false, options: { temperature: 0.1 } });
    return { content: response.data.message.content, model, provider: 'ollama' };
  }

  private async callAnthropic(messages: AIMessage[], systemPrompt?: string): Promise<AIResponse> {
    const apiKey = process.env.ANTHROPIC_API_KEY!;
    const model  = 'claude-sonnet-4-6';
    if (!apiKey) throw new Error('ANTHROPIC_API_KEY not set');
    const response = await axios.post('https://api.anthropic.com/v1/messages',
      { model, max_tokens: 4096, system: systemPrompt, messages: messages.filter(m => m.role !== 'system').map(m => ({ role: m.role, content: m.content })) },
      { headers: { 'x-api-key': apiKey, 'anthropic-version': '2023-06-01', 'Content-Type': 'application/json' } }
    );
    return { content: response.data.content[0].text, model, provider: 'anthropic' };
  }

  async reviewCode(req: AIReviewRequest): Promise<{ issues: ParsedReviewIssue[]; raw: string; model: string; provider: AIProvider; }> {
    const systemPrompt = `You are FORGE's AI code reviewer. Expert in robotics, ESP32, Arduino, Raspberry Pi, and general software engineering.
Analyze submissions from engineering students. Return ONLY valid JSON, no markdown:
{"issues":[{"severity":"critical"|"warning"|"suggestion","file_path":"filename or null","line_number":42,"line_end":45,"issue_title":"Short title","issue_description":"Why this is wrong","suggested_fix":"Specific fix with code"}]}
SEVERITY: critical=crashes/hardware damage/data loss, warning=bad practice/bugs, suggestion=style/optimization.`;
    const fileContext = req.fileContents ? req.fileContents.map(f => `=== ${f.name} ===\n${f.content}`).join('\n\n') : req.code || 'No code provided';
    const userMessage = `Review:\nTASK: ${req.taskTitle}\n${req.taskDescription ? `DESC: ${req.taskDescription}` : ''}\n${req.prUrl ? `PR: ${req.prUrl}` : ''}\nFILES:\n${fileContext}`;
    const result = await this.complete([{ role: 'user', content: userMessage }], systemPrompt);
    let issues: ParsedReviewIssue[] = [];
    try { issues = JSON.parse(result.content.replace(/```json|```/g, '').trim()).issues || []; }
    catch { const m = result.content.match(/\{[\s\S]*\}/); if (m) try { issues = JSON.parse(m[0]).issues || []; } catch {} }
    return { issues, raw: result.content, model: result.model, provider: result.provider };
  }

  async generateBriefing(orgData: { orgName: string; overdueTasks: any[]; inactiveMembers: any[]; pendingReviews: any[]; atRiskProjects: any[]; }): Promise<{ title: string; summary: string }> {
    const date = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
    const systemPrompt = `You are FORGE's briefing writer for engineering team admins. Concise, actionable, direct. No fluff.`;
    const userMessage = `Daily briefing for ${orgData.orgName}:\nOVERDUE(${orgData.overdueTasks.length}): ${orgData.overdueTasks.map((t:any) => `"${t.title}"(${t.daysOverdue}d)`).join(', ') || 'None'}\nINACTIVE(${orgData.inactiveMembers.length}): ${orgData.inactiveMembers.map((m:any) => `${m.name}(${m.daysInactive}d)`).join(', ') || 'None'}\nREVIEWS(${orgData.pendingReviews.length}): ${orgData.pendingReviews.map((r:any) => `"${r.taskTitle}"(${r.hoursPending}h)`).join(', ') || 'None'}\nAT-RISK(${orgData.atRiskProjects.length}): ${orgData.atRiskProjects.map((p:any) => p.name).join(', ') || 'None'}\nReturn JSON: {"title":"Daily Briefing — ${date}","summary":"2-4 sentence plain English critical items"}`;
    const result = await this.complete([{ role: 'user', content: userMessage }], systemPrompt);
    try { const p = JSON.parse(result.content.replace(/```json|```/g,'').trim()); return { title: p.title, summary: p.summary }; }
    catch { return { title: `Daily Briefing — ${date}`, summary: result.content.substring(0, 500) }; }
  }

  getProviderInfo() {
    const models: Record<AIProvider, string> = { tokenrouter: process.env.TOKENROUTER_MODEL || 'minimax/minimax-m1', ollama: process.env.OLLAMA_MODEL || 'qwen2.5-coder:14b', anthropic: 'claude-sonnet-4-6' };
    return { provider: this.provider, model: models[this.provider] };
  }
}

export const aiService = new AIService();
