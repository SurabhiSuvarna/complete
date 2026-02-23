import { Injectable } from '@nestjs/common';
import axios from 'axios';

@Injectable()
export class SummaryAgentService {
  async generateSummary(certificates: any[]) {
    try {
      const base = process.env.SUMMARY_AGENT_URL;

      console.log('Calling Summary Agent:', base);

      if (!base) {
        return { summary: 'SUMMARY_AGENT_URL missing', total: 0 };
      }

      const response = await axios.post(
        `${base}/summary`,
        certificates,
        {
          timeout: 20000,
          headers: {
            'Content-Type': 'application/json',
          },
        }
      );

      return response.data;

    } catch (err: any) {
      console.error('SUMMARY AGENT FAILED:', err?.message || err);

      // Never crash backend
      return {
        summary: 'AI service unavailable',
        total: Array.isArray(certificates) ? certificates.length : 0,
      };
    }
  }
}