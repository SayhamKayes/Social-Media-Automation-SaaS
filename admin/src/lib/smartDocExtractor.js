/* Admin Shared Smart Rule-Based Document Extractor & Standard Template Generator */

export async function extractTextFromDocument(file) {
  if (!file) return '';
  const fileName = (file.name || '').toLowerCase();

  if (
    fileName.endsWith('.txt') ||
    fileName.endsWith('.md') ||
    fileName.endsWith('.csv') ||
    fileName.endsWith('.json')
  ) {
    return (await file.text()).trim();
  }

  /* Excel (.xlsx / .xls) extraction via SheetJS */
  if (fileName.endsWith('.xlsx') || fileName.endsWith('.xls')) {
    const XLSX = await import('xlsx');
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: 'array' });
    const sheetsOut = [];
    workbook.SheetNames.forEach((sheetName) => {
      const ws = workbook.Sheets[sheetName];
      const rows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
      const cleanRows = rows
        .map((r) => r.map((c) => String(c ?? '').trim()).filter(Boolean).join(' | '))
        .filter(Boolean);
      if (cleanRows.length > 0) {
        sheetsOut.push(`[Sheet: ${sheetName}]\n${cleanRows.join('\n')}`);
      }
    });
    return sheetsOut.join('\n\n').trim();
  }

  /* Text-based PDF (.pdf) extraction via pdfjs-dist */
  if (fileName.endsWith('.pdf')) {
    const pdfjsLib = await import('pdfjs-dist');
    const pdfWorkerMod = await import('pdfjs-dist/build/pdf.worker.mjs?url');
    pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerMod.default;
    const buffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(buffer) }).promise;
    const pageTexts = [];
    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum += 1) {
      const page = await pdf.getPage(pageNum);
      const textContent = await page.getTextContent();
      const linesMap = [];
      let currentLine = [];
      let lastY = null;
      (textContent.items || []).forEach((item) => {
        const str = String(item.str || '').trim();
        if (!str) return;
        const y = Array.isArray(item.transform) ? Math.round(item.transform[5]) : null;
        if (lastY !== null && y !== null && Math.abs(y - lastY) > 4) {
          if (currentLine.length > 0) linesMap.push(currentLine.join(' '));
          currentLine = [str];
        } else {
          currentLine.push(str);
        }
        if (y !== null) lastY = y;
      });
      if (currentLine.length > 0) linesMap.push(currentLine.join(' '));
      const joined = linesMap.join('\n').trim();
      if (joined) pageTexts.push(joined);
    }
    return pageTexts.join('\n\n').trim();
  }

  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);

  let offset = 0;
  while (offset + 30 < bytes.length) {
    const signature = view.getUint32(offset, true);
    if (signature !== 0x04034b50) {
      offset += 1;
      continue;
    }

    const compressionMethod = view.getUint16(offset + 8, true);
    const compressedSize = view.getUint32(offset + 18, true);
    const fileNameLength = view.getUint16(offset + 26, true);
    const extraFieldLength = view.getUint16(offset + 28, true);

    const nameBytes = bytes.subarray(offset + 30, offset + 30 + fileNameLength);
    const entryName = new TextDecoder('utf-8').decode(nameBytes);
    const dataStart = offset + 30 + fileNameLength + extraFieldLength;

    if (entryName === 'word/document.xml') {
      let actualEnd = dataStart + compressedSize;
      if (compressedSize === 0) {
        let scan = dataStart;
        while (scan + 4 < bytes.length) {
          const sig = view.getUint32(scan, true);
          if (sig === 0x04034b50 || sig === 0x02014b50) break;
          scan += 1;
        }
        actualEnd = scan;
      }

      const entryData = bytes.subarray(dataStart, actualEnd);
      let xmlString = '';

      if (compressionMethod === 0) {
        xmlString = new TextDecoder('utf-8').decode(entryData);
      } else if (compressionMethod === 8 && typeof DecompressionStream !== 'undefined') {
        const ds = new DecompressionStream('deflate-raw');
        const writer = ds.writable.getWriter();
        writer.write(entryData).catch(() => {});
        writer.close().catch(() => {});
        const response = new Response(ds.readable);
        const decompressedBuffer = await response.arrayBuffer();
        xmlString = new TextDecoder('utf-8').decode(decompressedBuffer);
      }

      if (xmlString) {
        return xmlString
          .replace(/<\/w:tc>/g, ' | ')
          .replace(/<\/w:tr>/g, '\n')
          .replace(/<\/w:p>/g, '\n')
          .replace(/<w:br[^>]*\/>/g, '\n')
          .replace(/<w:tab[^>]*\/>/g, '\t')
          .replace(/<[^>]+>/g, '')
          .replace(/&amp;/g, '&')
          .replace(/&lt;/g, '<')
          .replace(/&gt;/g, '>')
          .replace(/&quot;/g, '"')
          .replace(/&apos;/g, "'")
          .replace(/\|\s*\n/g, '\n')
          .replace(/\n{3,}/g, '\n\n')
          .trim();
      }
      break;
    }

    offset = dataStart + (compressedSize > 0 ? compressedSize : 1);
  }

  const rawText = await file.text();
  return rawText.replace(/[^\x09\x0A\x0D\x20-\x7E\u0980-\u09FF]/g, ' ').replace(/\s{2,}/g, ' ').trim();
}

export function generateStandardBusinessDocTemplate(brandName = '') {
  const safeBrand = (brandName || 'Your Business Name').trim();
  return [
    '============================================================',
    'STANDARD BUSINESS & CHATBOT FLOW TEMPLATE',
    'Fill in your details below (.txt or .docx) and upload it.',
    'All fields, Menu Buttons, FAQs & Keyword Rules auto-extract!',
    '============================================================',
    '',
    '[BUSINESS IDENTITY]',
    `Brand Name: ${safeBrand}`,
    'Category: Digital Agency / E-Commerce / Retail Brand',
    'Tagline: Fast, Trusted & Quality Service in Bangladesh',
    'Preferred Language: Auto (Bengali / Banglish / English)',
    'Core Services & Products: Website Design, Chatbot Automation, Social Media Packages',
    'Support Phone: +880 1700-000000',
    'Support Email: support@yourbrand.com',
    'Website: https://yourbrand.com',
    'Office Address: House 12, Road 5, Dhanmondi, Dhaka',
    'Working Hours: 10:00 AM - 10:00 PM (Everyday)',
    'Payment Methods: bKash, Nagad, Rocket, Bank Transfer, Cash on Delivery',
    'Delivery Policy: 3 to 5 business days delivery / onboarding',
    '',
    '[WELCOME MESSAGE]',
    'আসসালামু আলাইকুম! {{business_name}}-এ স্বাগতম। নিচের যেকোনো বাটন বেছে নিন অথবা আপনার প্রশ্ন লিখুন:',
    '',
    '[INTERACTIVE MENU BUTTONS]',
    'প্যাকেজ ও দাম | SHOW_PRODUCTS',
    'সাধারণ প্রশ্ন | SHOW_FAQ',
    'অর্ডার করুন | START_ORDER',
    'অর্ডার স্ট্যাটাস | TRACK_ORDER',
    'অফিস ঠিকানা | CUSTOM_REPLY | আমাদের অফিস ঠিকানা: ধানমন্ডি রোড ৫, ঢাকা। সরাসরি কল করুন +880 1700-000000 নম্বরে।',
    '',
    '[PRODUCTS & PACKAGES]',
    '- Starter Package: 2,500 BDT | 1 Page Setup + Automated Flow Bot + Support',
    '- Business Package: 5,000 BDT | 5 Pages + Full Flow & Google Sheets Sync',
    '- Enterprise Package: 12,000 BDT | Unlimited Pages + Dedicated Onboarding',
    '',
    '[FREQUENTLY ASKED QUESTIONS (FAQ)]',
    'Q: পেমেন্ট কীভাবে করবো? (payment, bkash, nagad) | বিকাশ, নগদ, রকেট, ব্যাংক ট্রান্সফার এবং ক্যাশ অন ডেলিভারিতে পেমেন্ট করতে পারবেন।',
    'Q: ডেলিভারি বা সেটআপ কত দিন লাগে? (delivery, time) | অর্ডার কনফার্ম করার ৩ থেকে ৫ কর্মদিবসের মধ্যে ডেলিভারি ও সেটআপ সম্পন্ন করা হয়।',
    'Q: সাপোর্ট কখন পাওয়া যাবে? (support, hours, time) | প্রতিদিন সকাল ১০টা থেকে রাত ১০টা পর্যন্ত আমাদের সাপোর্ট টিম অ্যাক্টিভ থাকে।',
    '',
    '[DO NOT ANSWER]',
    'রাজনীতি, মামলা, ফ্রি দিন, অভিযোগ, ক্যানসেল, জরুরি কথা, representative, human',
    '',
    '[HUMAN HANDOFF]',
    'দুঃখিত! এই বিষয়ে আমি স্বয়ংক্রিয়ভাবে উত্তর দিতে পারছি না। আমাদের একজন প্রতিনিধি শীঘ্রই আপনার সাথে যুক্ত হবেন।',
    '',
    '[CUSTOM KEYWORD AUTO-REPLIES]',
    'Keywords: discount, offer, ডিসকাউন্ট, অফার',
    'Reply: বর্তমানে আমাদের সকল প্যাকেজে স্পেশাল ডিসকাউন্ট চলছে! অর্ডার করতে "অর্ডার করুন" বাটনে ক্লিক করুন।',
    '',
    'Keywords: warranty, guarantee, refund, রিফান্ড, ওয়ারেন্টি',
    'Reply: প্রতিটি প্যাকেজের সাথে ৩০ দিনের টেকনিক্যাল সাপোর্ট ও রিভিশন সুবিধা রয়েছে।',
    '',
    '[FALLBACK MESSAGE]',
    'ধন্যবাদ মেসেজ করার জন্য! অনুগ্রহ করে নিচের অপশনগুলো থেকে একটি বেছে নিন অথবা আপনার প্রশ্নটি বিস্তারিত লিখুন:'
  ].join('\n');
}

export function downloadStandardBusinessTemplate(brandName = '') {
  const content = generateStandardBusinessDocTemplate(brandName);
  const blob = new Blob(['\uFEFF' + content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'Standard_Business_Bot_Template.txt';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function extractSmartBusinessAndFlowFromDoc(rawText = '', currentProfile = {}, currentFlow = null) {
  const text = String(rawText || '').replace(/\r\n/g, '\n').trim();
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);

  const matchField = (labels = []) => {
    for (const line of lines) {
      const cleanLine = line.replace(/^[-•*]\s*/, '');
      for (const lbl of labels) {
        const re = new RegExp(`^${lbl}\\s*[:=-]\\s*(.+)$`, 'i');
        const m = cleanLine.match(re);
        if (m && m[1] && !m[1].toLowerCase().includes('example')) {
          return m[1].trim();
        }
      }
    }
    return '';
  };

  const getSectionLines = (sectionTitleRe) => {
    const out = [];
    let active = false;
    for (const line of lines) {
      if (/^\[[^\]]+\]$/.test(line) || /^#{1,3}\s+/.test(line)) {
        active = sectionTitleRe.test(line);
        continue;
      }
      if (/^={5,}$/.test(line)) continue;
      if (active) out.push(line);
    }
    return out;
  };

  const emailMatch = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const urlMatch = text.match(/https?:\/\/[^\s|)]+/i);
  const phoneMatch = text.match(/(?:\+?880[-\s]?1\d{3}[-\s]?\d{6}|01\d{2}[-\s]?\d{3}[-\s]?\d{4})/);

  const detectedPayments = [];
  const lowerAll = text.toLowerCase();
  if (lowerAll.includes('bkash') || text.includes('বিকাশ')) detectedPayments.push('bKash');
  if (lowerAll.includes('nagad') || text.includes('নগদ')) detectedPayments.push('Nagad');
  if (lowerAll.includes('rocket') || text.includes('রকেট')) detectedPayments.push('Rocket');
  if (lowerAll.includes('bank') || text.includes('ব্যাংক')) detectedPayments.push('Bank Transfer');
  if (lowerAll.includes('cash on delivery') || /\bcod\b/i.test(text)) detectedPayments.push('Cash on Delivery');

  const prodSection = getSectionLines(/products|packages|services|pricing|catalog|প্রোডাক্ট|প্যাকেজ/i);
  const extractedServicesList = prodSection
    .map(l => l.replace(/^[-•*]\s*/, '').split('|')[0].trim())
    .filter(Boolean)
    .slice(0, 6)
    .join(', ');

  const extractedFields = {
    brandName: matchField(['brand\\s*name', 'company\\s*name', 'page\\s*name', 'business\\s*name', 'প্রতিষ্ঠানের\\s*নাম']),
    businessCategory: matchField(['category', 'business\\s*category', 'niche', 'industry', 'business\\s*type', 'ক্যাটাগরি']),
    tagline: matchField(['tagline', 'slogan', 'short\\s*intro']),
    preferredLanguage: matchField(['preferred\\s*language', 'reply\\s*language', 'language']),
    servicesOffered: matchField(['core\\s*services(?:\\s*&\\s*products)?', 'products(?:\\s*&\\s*services)?', 'services\\s*offered', 'services']) || extractedServicesList,
    supportPhone: matchField(['support\\s*phone(?:\\s*\\/\\s*whatsapp)?', 'phone', 'whatsapp', 'hotline', 'mobile', 'contact\\s*number', 'ফোন']) || (phoneMatch ? phoneMatch[0].trim() : ''),
    supportEmail: matchField(['support\\s*email', 'email', 'mail', 'ইমেইল']) || (emailMatch ? emailMatch[0].trim() : ''),
    websiteUrl: matchField(['website(?:\\s*\\/\\s*store\\s*link)?', 'website\\s*url', 'store\\s*link', 'url', 'ওয়েবসাইট']) || (urlMatch ? urlMatch[0].trim() : ''),
    address: matchField(['office\\s*address', 'address', 'location', 'ঠিকানা']),
    workingHours: matchField(['working\\s*hours', 'open\\s*hours', 'office\\s*hours', 'timing', 'সময়']),
    paymentMethods: matchField(['payment\\s*methods', 'accepted\\s*payment(?:s)?', 'payment', 'পেমেন্ট']) || (detectedPayments.length > 0 ? detectedPayments.join(', ') : ''),
    deliveryPolicy: matchField(['delivery\\s*policy', 'delivery(?:\\s*\\/\\s*onboarding)?', 'shipping', 'ডেলিভারি'])
  };

  let fieldsCount = 0;
  const mergedProfile = { ...currentProfile };
  Object.entries(extractedFields).forEach(([k, val]) => {
    if (val && String(val).trim()) {
      mergedProfile[k] = String(val).trim();
      fieldsCount += 1;
    }
  });

  const welcomeSec = getSectionLines(/welcome\s*message/i);
  const fallbackSec = getSectionLines(/fallback\s*message/i);
  const buttonsSec = getSectionLines(/interactive\s*menu\s*buttons|menu\s*buttons/i);
  const customRulesSec = getSectionLines(/custom\s*keyword\s*auto[-\s]*replies|keyword\s*rules/i);
  const faqSec = getSectionLines(/frequently\s*asked\s*questions|\bfaq\b/i);
  const doNotAnswerSec = getSectionLines(/do\s*not\s*answer|restricted|blocked|উত্তর\s*দেবে\s*না/i);
  const handoffSec = getSectionLines(/human\s*handoff|প্রতিনিধি/i);

  const extractedButtons = [];
  buttonsSec.forEach((bLine, idx) => {
    const cleanB = bLine.replace(/^[-•*]\s*/, '');
    const parts = cleanB.split('|').map(s => s.trim()).filter(Boolean);
    if (parts.length >= 1) {
      const rawAct = (parts[1] || 'CUSTOM_REPLY').toUpperCase();
      const validAct = ['SHOW_PRODUCTS', 'SHOW_FAQ', 'START_ORDER', 'TRACK_ORDER', 'CUSTOM_REPLY'].includes(rawAct)
        ? rawAct
        : 'CUSTOM_REPLY';
      extractedButtons.push({
        id: `BTN_${validAct}_${idx + 1}`,
        title: parts[0].slice(0, 24),
        action: validAct,
        replyText: parts[2] || ''
      });
    }
  });

  const extractedRules = [];
  let pendingKw = '';
  customRulesSec.forEach((rLine) => {
    const kwMatch = rLine.match(/^keywords?\s*:\s*(.+)$/i);
    const repMatch = rLine.match(/^(?:reply|answer|response)\s*:\s*(.+)$/i);
    if (kwMatch) {
      pendingKw = kwMatch[1].trim();
    } else if (repMatch && pendingKw) {
      extractedRules.push({
        id: `doc_rule_${Date.now()}_${extractedRules.length}`,
        keywords: pendingKw,
        action: 'CUSTOM_REPLY',
        replyText: repMatch[1].trim()
      });
      pendingKw = '';
    }
  });

  let faqCount = 0;
  let pendingQ = '';
  faqSec.forEach((fLine) => {
    const cleanF = fLine.replace(/^[-•*\d.)]+\s*/, '');
    if (cleanF.includes('|')) {
      const [qPart, ...aParts] = cleanF.split('|');
      const ans = aParts.join(' | ').trim();
      const parenKw = qPart.match(/\(([^)]+)\)/);
      const qClean = qPart.replace(/^Q\s*:\s*/i, '').replace(/\([^)]*\)/g, '').replace(/[?？]/g, '').trim();
      const autoKws = parenKw
        ? parenKw[1].trim()
        : qClean.split(/\s+/).filter(w => w.length > 2).slice(0, 4).join(', ');
      if (autoKws && ans) {
        extractedRules.push({
          id: `doc_faq_${Date.now()}_${faqCount}`,
          keywords: autoKws,
          action: 'CUSTOM_REPLY',
          replyText: ans
        });
        faqCount += 1;
      }
    } else if (/^Q\s*:/i.test(cleanF)) {
      pendingQ = cleanF.replace(/^Q\s*:\s*/i, '').replace(/[?？]/g, '').trim();
    } else if (/^A\s*:/i.test(cleanF) && pendingQ) {
      const ans = cleanF.replace(/^A\s*:\s*/i, '').trim();
      const autoKws = pendingQ.split(/\s+/).filter(w => w.length > 2).slice(0, 4).join(', ');
      if (autoKws && ans) {
        extractedRules.push({
          id: `doc_faq_${Date.now()}_${faqCount}`,
          keywords: autoKws,
          action: 'CUSTOM_REPLY',
          replyText: ans
        });
        faqCount += 1;
      }
      pendingQ = '';
    }
  });

  const prodLinesClean = prodSection.map(l => l.replace(/^[-•*]\s*/, '')).filter(Boolean);
  if (prodLinesClean.length > 0) {
    extractedRules.unshift({
      id: `doc_prod_${Date.now()}`,
      keywords: 'price, package, packages, rate, catalog, product, দাম, প্যাকেজ, প্রাইস',
      action: 'CUSTOM_REPLY',
      replyText: `আমাদের প্যাকেজ ও প্রোডাক্টসমূহ:\n${prodLinesClean.slice(0, 6).map(p => `• ${p}`).join('\n')}\n\nঅর্ডার করতে চাইলে "অর্ডার করুন" বাটনে ক্লিক করুন।`
    });
  }

  if (mergedProfile.supportPhone || mergedProfile.address || mergedProfile.websiteUrl) {
    const contactParts = [];
    if (mergedProfile.supportPhone) contactParts.push(`ফোন/WhatsApp: ${mergedProfile.supportPhone}`);
    if (mergedProfile.supportEmail) contactParts.push(`ইমেইল: ${mergedProfile.supportEmail}`);
    if (mergedProfile.address) contactParts.push(`ঠিকানা: ${mergedProfile.address}`);
    if (mergedProfile.websiteUrl) contactParts.push(`ওয়েবসাইট: ${mergedProfile.websiteUrl}`);
    extractedRules.push({
      id: `doc_contact_${Date.now()}`,
      keywords: 'contact, phone, call, address, location, email, ঠিকানা, নাম্বার, ফোন, যোগাযোগ',
      action: 'CUSTOM_REPLY',
      replyText: contactParts.join('\n')
    });
  }

  const baseFlow = currentFlow || {};
  const existingRules = Array.isArray(baseFlow.keywordRules) ? baseFlow.keywordRules : [];
  const mergedRules = extractedRules.length > 0
    ? [
        ...extractedRules,
        ...existingRules.filter(er =>
          !extractedRules.some(nr => nr.action === er.action && nr.keywords.toLowerCase() === String(er.keywords || '').toLowerCase())
        )
      ]
    : existingRules;

  const blockedJoined = doNotAnswerSec
    .map(l => l.replace(/^[-•*]\s*/, ''))
    .join(', ')
    .trim();

  const flowUpdates = {
    ...(welcomeSec.length > 0 ? { welcomeMessage: welcomeSec.join(' ') } : {}),
    ...(fallbackSec.length > 0 ? { fallbackMessage: fallbackSec.join(' ') } : {}),
    ...(blockedJoined ? { blockedKeywords: blockedJoined } : {}),
    ...(handoffSec.length > 0 ? { handoffMessage: handoffSec.join(' ') } : {}),
    ...(extractedButtons.length > 0 ? { menuButtons: extractedButtons } : {}),
    ...(extractedRules.length > 0 ? { keywordRules: mergedRules } : {})
  };

  return {
    extractedProfile: mergedProfile,
    flowUpdates,
    summary: {
      fieldsCount,
      productsCount: prodLinesClean.length,
      faqCount,
      rulesCount: extractedRules.length,
      buttonsCount: extractedButtons.length
    }
  };
}

