import { Injectable, BadRequestException, Logger } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
const sharp = require('sharp');
const pdfParse = require('pdf-parse');
const { createWorker } = require('tesseract.js');
const { execSync } = require('child_process');

@Injectable()
export class ExtractService {
  private readonly logger = new Logger('ExtractService');

  async extractCertificate(file: Express.Multer.File) {
    this.logger.log('📄 Extracting: ' + file.originalname);

    try {
      // Ensure storage directory exists
      const storageDir = path.join(process.cwd(), 'storage');
      if (!fs.existsSync(storageDir)) {
        fs.mkdirSync(storageDir, { recursive: true });
        this.logger.log('📁 Created storage directory');
      }

      // convert PDF to PNG buffer if needed
      let imageBuffer: Buffer = file.buffer;
      if (file.mimetype === 'application/pdf') {
        // Skip sharp conversion - use pdftoppm (Poppler) if available
        try {
          const tmpPdf = path.join(process.cwd(), `storage/tmp_${Date.now()}.pdf`);
          const imgPrefix = path.join(process.cwd(), `storage/tmp_page_${Date.now()}`);
          fs.writeFileSync(tmpPdf, file.buffer);
          this.logger.log('📄 Trying pdftoppm conversion');
          execSync(`pdftoppm -png "${tmpPdf}" "${imgPrefix}"`);
          const imagePath = `${imgPrefix}-1.png`;
          if (fs.existsSync(imagePath)) {
            imageBuffer = fs.readFileSync(imagePath);
            this.logger.log('📸 pdftoppm conversion succeeded, bytes=' + imageBuffer.length);
          } else {
            this.logger.warn('pdftoppm conversion produced no image');
          }
          try { fs.unlinkSync(tmpPdf); } catch {}
        } catch (popErr) {
          this.logger.warn('⚠️ pdftoppm conversion failed: ' + (popErr?.message || popErr));
        }
      }

      // If original is PDF, try pdf-parse first (fast, extracts embedded text)
      let text = '';
      if (file.mimetype === 'application/pdf') {
        try {
          let pdfData: any = null;
          if (typeof pdfParse === 'function') {
            pdfData = await pdfParse(file.buffer);
          } else if (pdfParse && typeof pdfParse.default === 'function') {
            pdfData = await pdfParse.default(file.buffer);
          }
          if (pdfData && pdfData.text && pdfData.text.trim().length > 50) {
            text = pdfData.text;
            this.logger.log('🔎 pdf-parse extracted text length=' + text.length);
          }
        } catch (e) {
          this.logger.debug('pdf-parse failed: ' + (e?.message || e));
        }
      }

      // Run OCR if no sufficient text found
      if (!text || text.trim().length < 50) {
        // Try a few OCR attempts with different preprocessing/PSM
        // Attempt 1: direct
        text = await this.runTesseract(imageBuffer).catch(err => {
          this.logger.debug('Tesseract direct failed: ' + (err?.message || err));
          return '';
        });

        // If still empty, prepare enhanced image and try multiple PSMs
        if (!text || text.trim().length < 50) {
          this.logger.log('🔧 Enhancing image for OCR and trying multiple PSMs');
          let enhanced: Buffer | null = null;
          try {
            enhanced = await sharp(imageBuffer)
              .resize({ width: 2500, withoutEnlargement: false })
              .grayscale()
              .normalize()
              .sharpen()
              .png()
              .toBuffer();
            if (enhanced) this.logger.log('🔧 Enhanced image size=' + enhanced.length);
          } catch (e) {
            this.logger.debug('Enhancement failed: ' + (e?.message || e));
          }

          const psmList = ['3', '1', '6', '11', '13'];
          for (const psm of psmList) {
            if (enhanced) {
              this.logger.log('🔁 OCR attempt with PSM=' + psm);
              text = await this.runTesseract(enhanced, psm).catch(e => { this.logger.debug('psm ' + psm + ' failed: ' + (e?.message || e)); return ''; });
              if (text && text.trim().length > 50) break;
            }
          }
        }
      }

      if (!text || !text.trim()) {
        this.logger.log('🔁 Trying CLI OCR fallback (tesseract + pdftoppm)');
        try {
          const cliText = await this.runTesseractCLI(file, imageBuffer);
          if (cliText && cliText.trim().length > 0) {
            text = cliText;
            this.logger.log('CLI OCR produced text length=' + text.length);
          }
        } catch (cliErr) {
          this.logger.debug('CLI OCR fallback failed: ' + (cliErr?.message || cliErr));
        }

        if (!text || !text.trim()) {
          this.logger.warn('No text extracted from file: ' + file.originalname);
          throw new BadRequestException('No text extracted from file');
        }
      }

      this.logger.log('========== EXTRACTED TEXT (first 800 chars) ==========' + '\n' + text.substring(0, 800));

      // Clean OCR artifacts and border junk
      const cleanedText = this.cleanOCRText(text);
      this.logger.log('========== CLEANED TEXT (first 800 chars) ==========' + '\n' + cleanedText.substring(0, 800));

      const outDir = path.join(process.cwd(), 'storage/extracted');
      if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

      const rawFile = `raw_${Date.now()}.txt`;
      try {
        fs.writeFileSync(path.join(outDir, rawFile), cleanedText);
      } catch (e) {
        this.logger.warn('Could not write extracted file: ' + (e?.message || e));
      }

      return {
        success: true,
        rawFile,
        extractedText: cleanedText,
      };
    } catch (err: any) {
      this.logger.error('Extraction error: ' + (err?.stack || err));
      throw err;
    }
  }

  // Run Tesseract on an image buffer and return extracted text
  private async runTesseract(imageBuffer: Buffer, psm?: string): Promise<string> {
    // tesseract.js has varied APIs across versions. Try worker API first,
    // then fall back to direct recognize if available.
    try {
      if (typeof createWorker === 'function') {
        const maybeWorker = createWorker();
        // If worker has load(), use standard worker lifecycle
        if (maybeWorker && typeof maybeWorker.load === 'function') {
          const worker = maybeWorker;
          try {
            await worker.load();
            await worker.loadLanguage('eng');
            await worker.initialize('eng');
            if (psm) {
              try { await worker.setParameters({ tessedit_pagesegmode: psm }); } catch (e) { this.logger.debug('setParameters failed: ' + (e?.message || e)); }
            }
            
            // Validate imageBuffer before passing to worker
            if (!imageBuffer || imageBuffer.length === 0) {
              throw new Error('Invalid image buffer');
            }
            
            const { data } = await worker.recognize(imageBuffer);
            return data?.text || '';
          } catch (workerErr) {
            this.logger.warn('Worker recognition failed: ' + (workerErr?.message || workerErr));
            return '';
          } finally {
            try { await worker.terminate(); } catch (e) {
              this.logger.debug('Worker terminate error: ' + (e?.message || e));
            }
          }
        }
        // If createWorker returned an object with recognize directly, try that
        if (maybeWorker && typeof maybeWorker.recognize === 'function') {
          try {
            const res = await maybeWorker.recognize(imageBuffer, 'eng');
            return (res?.data?.text) || res?.text || '';
          } catch (e) {
            this.logger.warn('Direct recognize failed: ' + (e?.message || e));
            return '';
          }
        }
      }

      // As a last resort, try the top-level recognize export (some versions)
      const tesseractModule: any = require('tesseract.js');
      if (tesseractModule && typeof tesseractModule.recognize === 'function') {
        try {
          const r = await tesseractModule.recognize(imageBuffer, 'eng');
          return (r?.data?.text) || r?.text || '';
        } catch (e) {
          this.logger.warn('Module recognize failed: ' + (e?.message || e));
          return '';
        }
      }

      throw new Error('No usable tesseract.js API found');
    } catch (e) {
      this.logger.warn('Tesseract runtime error: ' + (e?.message || e));
      return '';
    }
  }

  // Final fallback: use system pdftoppm (if needed) + tesseract CLI
  private async runTesseractCLI(file: Express.Multer.File, imageBuffer?: Buffer): Promise<string> {
    const tmpDir = path.join(process.cwd(), 'storage', 'tmp');
    if (!fs.existsSync(tmpDir)) fs.mkdirSync(tmpDir, { recursive: true });
    const ts = Date.now();
    const tmpImage = path.join(tmpDir, `ocr_${ts}.png`);
    const tmpPdf = path.join(tmpDir, `ocr_${ts}.pdf`);
    const outTxt = path.join(tmpDir, `ocr_${ts}_out.txt`);

    try {
      // If we have an imageBuffer, write it; if we have a PDF, try pdftoppm
      if (file.mimetype === 'application/pdf') {
        // prefer pdftoppm to convert PDF->PNG
        try {
          fs.writeFileSync(tmpPdf, file.buffer);
          // produce first page as png
          execSync(`pdftoppm -png "${tmpPdf}" "${tmpImage.replace(/\\.png$/, '')}"`, { stdio: 'ignore' });
          const first = tmpImage;
          if (!fs.existsSync(first)) {
            // sometimes pdftoppm outputs with -1 suffix
            const alt = tmpImage.replace(/\\.png$/, '-1.png');
            if (fs.existsSync(alt)) fs.copyFileSync(alt, tmpImage);
          }
        } catch (e) {
          this.logger.debug('pdftoppm not available or failed: ' + (e?.message || e));
          // fallback: if we have an imageBuffer, write it below
        }
      }

      if (!fs.existsSync(tmpImage) && imageBuffer) {
        fs.writeFileSync(tmpImage, imageBuffer);
      }

      if (!fs.existsSync(tmpImage)) {
        throw new Error('No image available for CLI OCR');
      }

      // Run tesseract CLI, output to stdout captured in file
      // Use PSM 1 (automatic page segmentation with OSD)
      try {
        execSync(`tesseract "${tmpImage}" "${tmpImage}.out" -l eng --psm 1`, { stdio: 'ignore' });
        // tesseract creates file <tmpImage>.out.txt or <tmpImage>.out depending on platform
        const possible = [`${tmpImage}.out.txt`, `${tmpImage}.out`];
        for (const p of possible) {
          if (fs.existsSync(p)) {
            const txt = fs.readFileSync(p, 'utf8');
            return txt;
          }
        }
        // As another fallback, tesseract supports outputting to stdout directly; try that
        try {
          const stdout = execSync(`tesseract "${tmpImage}" stdout -l eng --psm 1`, { encoding: 'utf8' });
          if (stdout && stdout.trim().length) return stdout;
        } catch (e) {
          this.logger.debug('tesseract stdout attempt failed: ' + (e?.message || e));
        }
      } catch (tErr) {
        this.logger.debug('tesseract CLI failed: ' + (tErr?.message || tErr));
        throw tErr;
      }

      return '';
    } finally {
      // cleanup
      try { if (fs.existsSync(tmpImage)) fs.unlinkSync(tmpImage); } catch {}
      try { if (fs.existsSync(`${tmpImage}.out`)) fs.unlinkSync(`${tmpImage}.out`); } catch {}
      try { if (fs.existsSync(`${tmpImage}.out.txt`)) fs.unlinkSync(`${tmpImage}.out.txt`); } catch {}
      try { if (fs.existsSync(tmpPdf)) fs.unlinkSync(tmpPdf); } catch {}
    }
  }

  mapFields(text: string) {
    // More robust, layout-aware extraction using line heuristics.
    const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);

    const title = this.findTitle(lines, text);
    const date = this.findDate(text, lines);
    const recipient = this.findRecipient(text, lines);
    const issuer = this.findIssuer(lines);
    const description = this.findDescription(lines, recipient, date, issuer);

    return { title, recipient, issuer, date, description };
  }

  async mapFieldsAdvanced(text: string) {
    const useLLM = String(process.env.EXTRACT_MODE || '').toLowerCase() === 'llm';
    if (useLLM && text && text.trim().length > 0) {
      const llm = await this.llmTextStructure(text);
      if (llm && (llm.title || llm.recipient || llm.issuer || llm.date || llm.description)) {
        return {
          title: String(llm.title || '').trim(),
          recipient: String(llm.recipient || '').trim(),
          issuer: String(llm.issuer || '').trim(),
          date: String(llm.date || '').trim(),
          description: String(llm.description || '').trim(),
        };
      }
    }
    return this.mapFields(text);
  }

  private async llmTextStructure(text: string): Promise<Record<string, any> | null> {
    const url = process.env.TEXT_LLM_URL || 'http://localhost:11434/api/generate';
    const model = process.env.TEXT_LLM_MODEL || 'mistral';
    const prompt = [
      'Extract certificate metadata from the following text.',
      'Return a compact JSON object with keys: title, recipient, issuer, date, description.',
      'Use only facts present. Keep values short and clean.',
      'Text:',
      text.substring(0, 8000),
      'JSON:',
    ].join('\n');
    try {
      const resp = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model,
          prompt,
          stream: false,
          options: { temperature: 0.1 },
        }),
      });
      if (!resp.ok) return null;
      const data = await resp.json().catch(() => ({}));
      const raw = (data && (data.response || data.text || data.output)) ? (data.response || data.text || data.output) : '';
      const s = typeof raw === 'string' ? raw.trim() : '';
      if (!s) return null;
      let json: any = null;
      try {
        json = JSON.parse(s);
      } catch {
        const m = s.match(/\{[\s\S]*\}/);
        if (m) {
          try { json = JSON.parse(m[0]); } catch {}
        }
      }
      if (!json || typeof json !== 'object') return null;
      return json;
    } catch {
      return null;
    }
  }

  private findTitle(lines: string[], text: string) {
    // Look for common org names in top portion (first 8 lines)
    const orgNames = ['HackerRank', 'Coursera', 'Udacity', 'Edx', 'Udemy', 'LinkedIn', 'Google', 'IBM', 'Microsoft'];
    const topText = lines.slice(0, 8).join(' ').toLowerCase();
    for (const org of orgNames) {
      if (topText.includes(org.toLowerCase())) return org;
    }

    // Look for 'Certificate' or 'Diploma' and return that line
    for (let i = 0; i < Math.min(8, lines.length); i++) {
      if (/certificate|diploma/i.test(lines[i])) return lines[i];
    }

    // Fallback: top line with most letters
    const candidates = lines.slice(0, 4);
    if (candidates.length) {
      let best = candidates[0];
      let bestScore = 0;
      for (const c of candidates) {
        const letters = (c.match(/[A-Za-z]/g) || []).length;
        const score = letters / Math.max(1, c.length);
        if (score > bestScore) { best = c; bestScore = score; }
      }
      return best;
    }
    return '';
  }

  private findDate(text: string, lines: string[]) {
    // common date patterns
    const dateRegexes = [ /\d{1,2}\s[A-Za-z]{3},?\s\d{4}/i, /\d{1,2}\/\d{1,2}\/\d{2,4}/, /[A-Za-z]+\s\d{1,2},\s\d{4}/i ];
    for (const r of dateRegexes) {
      const m = text.match(r);
      if (m) return m[0];
    }
    // fallback: search lines for something that looks like a date (near bottom)
    for (let i = Math.max(0, lines.length - 8); i < lines.length; i++) {
      for (const r of dateRegexes) {
        const m = lines[i].match(r);
        if (m) return m[0];
      }
    }
    return '';
  }

  private findRecipient(text: string, lines: string[]) {
    // Primary: find 'This is to certify that' and capture the next line with a person's name
    const phraseRegex = /this\s+is\s+to\s+certify\s+that/i;
    
    // Search in lines array (more reliable for line-by-line extraction)
    for (let i = 0; i < lines.length - 1; i++) {
      if (phraseRegex.test(lines[i])) {
        // Next non-empty line should be the recipient
        for (let j = i + 1; j < lines.length; j++) {
          const candidate = lines[j].replace(/[\|\)\(\u00A2"`]/g, ' ').trim();
          if (!candidate) continue;
          
          // Skip lines that are clearly skills/descriptions (all caps, too short, etc)
          if (/^(Problem|Basic|Advanced|Intermediate|Certificate|Diploma)\s*/i.test(candidate)) continue;
          
          // Recipient name pattern: starts with capital letter, has at least 2 parts
          if (/^[A-Z][a-z]+\s+[A-Z]/.test(candidate) && candidate.length > 5) {
            return candidate;
          }
        }
      }
    }

    return '';
  }

  private findIssuer(lines: string[]) {
    // Look in bottom 6 lines for a person's name (issuer/signer)
    const bottom = lines.slice(Math.max(0, lines.length - 6));
    const dateRegex = /\d{1,2}\s[A-Za-z]{3}|\d{1,2}\/\d{1,2}\/\d{2,4}/;

    // Find a line with 'Name' pattern (no titles like CTO, CEO, Date, etc.)
    for (let i = bottom.length - 1; i >= 0; i--) {
      let line = bottom[i].trim();
      if (!line || dateRegex.test(line)) continue;
      
      // Remove common OCR junk and titles
      line = line.replace(/[\|\)\(\u00A2"`]/g, ' ').trim();
      
      // Skip lines with common titles/org names attached
      if (/CTO|CEO|Founder|Director|Manager|HackerRank|Coursera|Date|iid/i.test(line)) {
        // Extract just the name part (before the title)
        const nameMatch = line.match(/^([A-Z][a-z]+\s+[A-Z][a-z]+(?:\s+[A-Z])?)/);  // e.g., "Harishankaran K"
        if (nameMatch) return nameMatch[1].trim();
      }
      
      // Accept clean name pattern
      if (/^[A-Z][a-z]+\s+[A-Z]/.test(line) && line.length < 50) {
        return line;
      }
    }

    return '';
  }

  private findDescription(lines: string[], recipient: string, date: string, issuer: string) {
    // Extract from 'has successfully cleared' phrase, including the skill
    const joined = lines.join('\n');
    // Capture: "has successfully cleared ... [skill name]" but stop before date
    const descRegex = /(has\s+successfully\s+cleared[^\n]*(?:\n(?!.*\d{1,2}\s[A-Za-z]{3})[^\n]*)*)/i;
    const m = joined.match(descRegex);
    if (m) {
      let desc = m[1].replace(/[\|\)\(\u00A2\u201C\u201D\u2018\u2019\u2013\u2014&`]/g, ' ').trim();
      // Clean up extra whitespace
      desc = desc.replace(/\s+/g, ' ');
      // Remove date if present
      if (date) desc = desc.replace(new RegExp(date + '.*$', 'i'), '').trim();
      return desc;
    }

    return '';
  }

  find(regex: RegExp, text: string) {
    const m = text.match(regex);
    return m ? (m[1] || m[0]).trim() : '';
  }

  private cleanOCRText(text: string): string {
    // Step 1: Remove ALL special characters except: letters, numbers, spaces, basic punctuation
    // Keep only: A-Za-z0-9 and . , ' - / (basic punctuation)
    let lines = text.split(/\r?\n/).map(line => {
      // Remove ALL special chars except the allowed set
      return line.replace(/[^A-Za-z0-9\s\.,\'\-\/]/g, '');
    });

    // Step 2: Trim and normalize spaces first, THEN remove leading junk
    lines = lines
      .map(l => l.trim())
      .map(line => {
        // Remove leading digit(s) (e.g., "4 ", "4" or "17 ")
        line = line.replace(/^\d+\s*/, '');
        // Remove leading single letter followed by space (e.g., "a ", "h ")
        line = line.replace(/^[a-z]\s+/i, '');
        return line.trim();
      })
      .map(l => l.replace(/\s+/g, ' ')) // normalize internal spaces
      .filter(l => l.length > 0);

    // Step 3: Remove junk patterns
    const junkPatterns = [
      /^ID[\s:]+/i,
      /^Date/i,
      /^(CTO|CEO|Founder|Director|Manager|CFO)$/i,
      /^(HackerRank|Coursera|Udacity)$/i,
      /^(HackerRanki|HackerRanka|HackerRankm)$/i,
      /^Certificate$/i,
      /^Gertnimoaie/i,
      /^[a-z]{15,}$/i,
      /^[A-Z]{10,}$/,
      /^Vif/,
      /^O[a-z]{2,}$/,
      /\biid\b/i,
      /\sVif\b/,
      /^[a-z]{1,2}$/,
      /^[A-Z]{1,2}$/,
      /^fb\s/,
      /^fb$/,
      /^be$/,
      /^[a-z] [a-z]+/,  // lines starting with single letter + space
      /^Me\s+ol$/i,     // OCR junk "Me ol"
      /^Le\s+Of$/i,     // OCR junk "Le Of"
      /^c\s+this/i,     // OCR junk "c this"
    ];

    lines = lines.filter(line => {
      for (const pattern of junkPatterns) {
        if (pattern.test(line)) return false;
      }
      
      // STRICT: Must have at least one word-like pattern (3+ letters together)
      // This removes fragments like "Me ol" which have no real words
      if (!/[A-Za-z]{3,}/.test(line)) return false;
      
      return true;
    });

    // Step 4: Filter very short lines (less than 4 chars) but keep dates
    lines = lines.filter(l => {
      if (l.length >= 4) return true;
      // Keep dates even if short
      if (/^\d{1,2}[\/-]\d{1,2}[\/-]\d{2,4}/.test(l)) return true;
      return false;
    });

    // Final: merge and clean
    let result = lines.join('\n').replace(/  +/g, ' ').trim();
    return result;
  }
}
