import axios from 'axios';
import crypto from 'crypto';
import { GitHubCommit, GitHubPR } from '../types';

class GitHubService {
  private pat: string;
  private baseUrl = 'https://api.github.com';

  constructor() {
    this.pat = process.env.GITHUB_PAT || '';
  }

  private get headers() {
    return {
      Authorization: `Bearer ${this.pat}`,
      Accept: 'application/vnd.github.v3+json',
      'X-GitHub-Api-Version': '2022-11-28',
    };
  }

  // ============================================================
  // COMMITS
  // ============================================================

  async getCommits(owner: string, repo: string, branch = 'main', perPage = 30): Promise<GitHubCommit[]> {
    const response = await axios.get(
      `${this.baseUrl}/repos/${owner}/${repo}/commits`,
      {
        headers: this.headers,
        params: { sha: branch, per_page: perPage },
      }
    );
    return response.data;
  }

  async getBranches(owner: string, repo: string): Promise<string[]> {
    const response = await axios.get(
      `${this.baseUrl}/repos/${owner}/${repo}/branches`,
      { headers: this.headers }
    );
    return response.data.map((b: { name: string }) => b.name);
  }

  async getReleases(owner: string, repo: string): Promise<Array<{
    tag_name: string; name: string; html_url: string;
    published_at: string; prerelease: boolean;
  }>> {
    const response = await axios.get(
      `${this.baseUrl}/repos/${owner}/${repo}/releases`,
      { headers: this.headers, params: { per_page: 20 } }
    );
    return response.data;
  }

  // ============================================================
  // PULL REQUESTS
  // ============================================================

  async getPR(owner: string, repo: string, prNumber: number): Promise<GitHubPR> {
    const response = await axios.get(
      `${this.baseUrl}/repos/${owner}/${repo}/pulls/${prNumber}`,
      { headers: this.headers }
    );
    return response.data;
  }

  async getPRFiles(owner: string, repo: string, prNumber: number): Promise<Array<{
    filename: string; status: string; patch?: string;
  }>> {
    const response = await axios.get(
      `${this.baseUrl}/repos/${owner}/${repo}/pulls/${prNumber}/files`,
      { headers: this.headers }
    );
    return response.data;
  }

  async getPRFileContents(owner: string, repo: string, prNumber: number): Promise<Array<{
    name: string; content: string;
  }>> {
    const files = await this.getPRFiles(owner, repo, prNumber);
    const results: Array<{ name: string; content: string }> = [];

    for (const file of files.slice(0, 10)) { // Limit to 10 files
      if (file.patch) {
        results.push({ name: file.filename, content: file.patch });
      } else {
        try {
          const content = await this.getFileContent(owner, repo, file.filename);
          if (content) results.push({ name: file.filename, content });
        } catch {
          // Skip files that can't be fetched
        }
      }
    }
    return results;
  }

  async getFileContent(owner: string, repo: string, path: string, ref?: string): Promise<string | null> {
    try {
      const response = await axios.get(
        `${this.baseUrl}/repos/${owner}/${repo}/contents/${path}`,
        { headers: this.headers, params: ref ? { ref } : {} }
      );
      if (response.data.encoding === 'base64') {
        return Buffer.from(response.data.content, 'base64').toString('utf-8');
      }
      return null;
    } catch {
      return null;
    }
  }

  // ============================================================
  // WEBHOOK
  // ============================================================

  verifyWebhookSignature(payload: string, signature: string, secret: string): boolean {
    const expectedSig = `sha256=${crypto
      .createHmac('sha256', secret)
      .update(payload)
      .digest('hex')}`;
    return crypto.timingSafeEqual(
      Buffer.from(signature),
      Buffer.from(expectedSig)
    );
  }

  // ============================================================
  // REPO UTILS
  // ============================================================

  parseRepoUrl(url: string): { owner: string; repo: string } | null {
    const match = url.match(/github\.com\/([^/]+)\/([^/]+?)(?:\.git)?(?:\/|$)/);
    if (!match) return null;
    return { owner: match[1], repo: match[2] };
  }

  async validateRepo(owner: string, repo: string): Promise<boolean> {
    try {
      await axios.get(`${this.baseUrl}/repos/${owner}/${repo}`, { headers: this.headers });
      return true;
    } catch {
      return false;
    }
  }
}

export const githubService = new GitHubService();
