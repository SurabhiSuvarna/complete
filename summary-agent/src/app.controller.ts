import 'dotenv/config';
import { Controller, Post, Body } from '@nestjs/common';
import Groq from 'groq-sdk';

@Controller()
export class AppController {

  @Post('summary')
  async generateSummary(@Body() certificates: any[]) {
    try {
      console.log("Summary Agent hit");

      if (!process.env.GROQ_API_KEY) {
        return { summary: "GROQ_API_KEY missing", total: 0 };
      }

      const groq = new Groq({
        apiKey: process.env.GROQ_API_KEY,
      });

      const items = Array.isArray(certificates) ? certificates : [];

      if (!items.length) {
        return {
          summary: "No certificates found to generate profile.",
          total: 0,
        };
      }

      // Normalize metadata from DB
      const normalized = items.map((c: any) => {
        const m = c?.metadata || {};
        return {
          title: m.title || '',
          description: m.description || '',
          recipient: m.recipient || '',
          issuer: m.issuerName || m.issuer || '',
          category: m.category || '',
          created_at: c?.created_at || '',
        };
      });

      const prompt = `
Generate an AI Profile strictly in this format:

${normalized[0]?.recipient || 'Candidate Name'}

Technical Skills
• Only programming / technical skills

Achievements
• Only competitive wins or ranks (1st, 2nd, winner, secured rank)

Extracurricular Activities
• Only sports or cultural participation

Certifications
• List ALL certificates with issuer in brackets

Summary
Write ONE strong professional sentence mentioning technical certification and sports achievement separately.

Rules:
- No markdown
- No bold
- No extra headings
- No duplication
- Do not hallucinate
- Use only provided data
- Keep bullet points short
- Always include issuer in brackets for certifications

Certificate Data:
${JSON.stringify(normalized, null, 2)}
`;

      const completion = await groq.chat.completions.create({
        model: 'llama-3.1-8b-instant',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.2,
      });

      const output =
        completion.choices?.[0]?.message?.content?.trim() ||
        'Unable to generate AI profile.';

      return {
        summary: output,
        total: normalized.length,
      };

    } catch (err: any) {
      console.error("SUMMARY AGENT ERROR:", err?.message || err);

      return {
        summary: "AI service unavailable.",
        total: 0,
      };
    }
  }
}