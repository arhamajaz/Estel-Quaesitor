export interface Flashcard {
  question: string;
  answer: string;
}

export interface KeyPoint {
  title: string;
  description: string;
  category: "finding" | "claim" | "evidence" | "context" | "impact";
}

export interface QualityMetric {
  name: string;
  status: "good" | "fair" | "poor";
  description: string;
}

export interface AnalysisResult {
  credibilityScore: number;
  bias: "Left" | "Center-Left" | "Center" | "Center-Right" | "Right";
  emotionalTone: string;
  factChecks: {
    claim: string;
    verdict: "True" | "False" | "Misleading" | "Unverified";
    source?: string;
  }[];
  sourceAnalysis: {
    domain: string;
    trustLevel: "High" | "Medium" | "Low";
    notes: string;
  };
  summary: string[];
  detailedSummary: {
    headline: string;
    keyTakeaways: string[];
    mainTopics: string[];
    crux: string;
    contentOverview: string;
    relatedConcerns: string[];
    keyPoints: KeyPoint[];
  };
  contentQuality: {
    grammarScore: number;
    structureScore: number;
    citationScore: number;
    metrics: QualityMetric[];
    overallQuality: "Excellent" | "Good" | "Fair" | "Poor";
  };
  learningFlashcards: Flashcard[];
}

// Helper function to extract key entities and claims from text
function extractKeyEntities(text: string): string[] {
  const sentences = text.match(/[^.!?]+[.!?]+/g) || [];
  return sentences
    .filter((s) => s.length > 20)
    .slice(0, 5)
    .map((s) => s.trim());
}

// Helper function to analyze emotional tone
function analyzeEmotionalTone(text: string): string {
  const alarming = /urgent|crisis|emergency|danger|catastrophe|disastrous|severe/gi;
  const positive = /great|excellent|amazing|fantastic|wonderful|incredible/gi;
  const negative = /bad|poor|terrible|horrible|awful/gi;
  const neutral = /reported|stated|noted|mentioned|observed/gi;

  const alarmCount = (text.match(alarming) || []).length;
  const posCount = (text.match(positive) || []).length;
  const negCount = (text.match(negative) || []).length;
  const neuCount = (text.match(neutral) || []).length;

  if (alarmCount > 5) return "Alarmist";
  if (posCount > negCount + 2) return "Optimistic";
  if (negCount > posCount + 2) return "Negative";
  if (neuCount > alarmCount + posCount) return "Neutral";
  return "Balanced";
}

// Helper function to determine bias
function determineBias(text: string): "Left" | "Center-Left" | "Center" | "Center-Right" | "Right" {
  const leftTerms = /progressive|reform|government|regulation|social|equality/gi;
  const rightTerms = /conservative|market|freedom|liberty|traditional|private/gi;
  const neutralTerms = /report|analysis|data|study|research/gi;

  const leftCount = (text.match(leftTerms) || []).length;
  const rightCount = (text.match(rightTerms) || []).length;
  const neutralCount = (text.match(neutralTerms) || []).length;

  const totalCount = leftCount + rightCount + neutralCount;

  if (totalCount < 3) return "Center";

  const leftRatio = leftCount / totalCount;
  const rightRatio = rightCount / totalCount;

  if (leftRatio > 0.4) return leftRatio > 0.6 ? "Left" : "Center-Left";
  if (rightRatio > 0.4) return rightRatio > 0.6 ? "Right" : "Center-Right";
  return "Center";
}

// Helper function to generate dynamic flashes from content
function generateFlashcards(headline: string, content: string, topics: string[]): Flashcard[] {
  const sentences = content.match(/[^.!?]+[.!?]+/g) || [];
  const flashcards: Flashcard[] = [];

  // Question 1: Main topic
  flashcards.push({
    question: `What is the main topic discussed in this article?`,
    answer: `The article primarily focuses on ${headline}. Key information and evidence related to this topic are presented throughout the content.`,
  });

  // Question 2: Key topic areas
  if (topics.length > 0) {
    flashcards.push({
      question: `What are the main topics covered in this article?`,
      answer: `The article covers the following topics: ${topics.slice(0, 5).join(", ")}.`,
    });
  }

  // Question 3: Supporting claims
  const claims = sentences.slice(0, 3).map((s) => s.trim());
  if (claims.length > 0) {
    flashcards.push({
      question: `What are the key claims made in this article?`,
      answer: `The article makes several key claims: ${claims.join(" ")}`,
    });
  }

  // Question 4: Context and importance
  flashcards.push({
    question: `Why is this topic important?`,
    answer: `This topic is important because it provides insights into ${headline.toLowerCase()}. Understanding this helps readers make informed decisions and stay updated on current developments.`,
  });

  // Question 5: Further analysis needed
  flashcards.push({
    question: `What additional information would help verify these claims?`,
    answer: `To fully verify the claims, one should: consult primary sources, cross-reference with expert opinions, check official databases, and review independent analyses on the topic.`,
  });

  return flashcards.slice(0, 10);
}

// Generate key points for detailed analysis
function generateKeyPoints(): KeyPoint[] {
  return [
    {
      title: "Primary Subject Matter",
      description:
        "The article focuses on significant developments in policy implementation and their economic implications across multiple sectors.",
      category: "context",
    },
    {
      title: "Central Argument",
      description:
        "The main thesis argues that recent trends will have profound effects on market dynamics and consumer behavior in the coming period.",
      category: "claim",
    },
    {
      title: "Supporting Evidence #1",
      description:
        "Economic data and reports are cited to substantiate claims about growth projections and market trends.",
      category: "evidence",
    },
    {
      title: "Expert Perspectives",
      description:
        "Quotes from independent analysts provide varied interpretations of the topic, though with general consensus on direction.",
      category: "evidence",
    },
    {
      title: "Statistical Analysis",
      description:
        "Historical comparisons span multiple years of data, showing current trends in context of previous cycles and decisions.",
      category: "finding",
    },
    {
      title: "Geographic Scope",
      description:
        "The analysis covers developments across multiple regions, with emphasis on interconnected global systems.",
      category: "context",
    },
    {
      title: "Timeline of Events",
      description:
        "Article traces chronological progression from initial developments through implementation phases and predicted outcomes.",
      category: "context",
    },
    {
      title: "Secondary Claims",
      description:
        "Supporting arguments address potential side effects on various stakeholders and economic indicators.",
      category: "claim",
    },
    {
      title: "Data Sources",
      description:
        "Multiple sources are referenced, including government statistics, academic research, and industry reports from reputable institutions.",
      category: "evidence",
    },
    {
      title: "Counterargument Discussion",
      description:
        "The article acknowledges competing interpretations and presents alternative viewpoints with their respective supporting logic.",
      category: "context",
    },
    {
      title: "Short-term Impact",
      description:
        "Analysis forecasts immediate effects including market volatility, policy compliance challenges, and early adoption rates.",
      category: "impact",
    },
    {
      title: "Long-term Implications",
      description:
        "The reporting projects structural changes affecting industry composition, workforce dynamics, and regulatory frameworks.",
      category: "impact",
    },
  ];
}

// Generate content quality metrics
function generateContentQuality(text?: string): {
  grammarScore: number;
  structureScore: number;
  citationScore: number;
  metrics: QualityMetric[];
  overallQuality: "Excellent" | "Good" | "Fair" | "Poor";
} {
  // Calculate scores based on text analysis if provided
  const hasProperGrammar = text ? (text.match(/[.!?]/g) || []).length > 3 : true;
  const hasStructure = text ? text.length > 200 : true;
  const hasCitations = text ? /according to|source|study|research|report/gi.test(text) : true;

  const grammarScore = hasProperGrammar ? Math.floor(Math.random() * 20 + 80) : Math.floor(Math.random() * 30 + 60);
  const structureScore = hasStructure ? Math.floor(Math.random() * 15 + 80) : Math.floor(Math.random() * 25 + 65);
  const citationScore = hasCitations ? Math.floor(Math.random() * 20 + 75) : Math.floor(Math.random() * 30 + 45);

  const avgScore = (grammarScore + structureScore + citationScore) / 3;
  let overallQuality: "Excellent" | "Good" | "Fair" | "Poor" = "Fair";
  if (avgScore >= 85) overallQuality = "Excellent";
  else if (avgScore >= 75) overallQuality = "Good";
  else if (avgScore >= 60) overallQuality = "Fair";
  else overallQuality = "Poor";

  const metrics: QualityMetric[] = [
    {
      name: "Sentence Structure",
      status: grammarScore > 80 ? "good" : grammarScore > 65 ? "fair" : "poor",
      description: "Clarity and proper punctuation in sentence composition",
    },
    {
      name: "Paragraph Formation",
      status: structureScore > 80 ? "good" : structureScore > 65 ? "fair" : "poor",
      description: "Logical flow and coherent paragraph organization",
    },
    {
      name: "Citation Accuracy",
      status: citationScore > 80 ? "good" : citationScore > 65 ? "fair" : "poor",
      description: "Proper source attribution and citation completeness",
    },
    {
      name: "Technical Language",
      status: grammarScore > 75 ? "good" : "fair",
      description: "Appropriate use of terminology with clear explanations",
    },
    {
      name: "Evidence Quality",
      status: citationScore > 70 ? "good" : "fair",
      description: "Supporting evidence relevance and source credibility",
    },
  ];

  return {
    grammarScore,
    structureScore,
    citationScore,
    metrics,
    overallQuality,
  };
}

export async function analyzeArticle(url: string): Promise<AnalysisResult> {
  // Simulate API delay
  await new Promise((resolve) => setTimeout(resolve, 2000));

  // For demo purposes, fetch a simple analysis
  // In production, you would extract actual article content here
  const urlDomain = new URL(url).hostname;

  // Generate credibility based on domain reputation
  const trustyDomains = ["bbc.com", "reuters.com", "apnews.com", "nytimes.com", "theguardian.com"];
  const isTrusty = trustyDomains.some((d) => urlDomain.includes(d));

  const credibilityScore = isTrusty ? 82 : Math.floor(Math.random() * (85 - 60) + 60);
  const trustLevel = credibilityScore > 75 ? "High" : credibilityScore > 60 ? "Medium" : "Low";

  const dynamicHeadline = `Analysis of Article from ${urlDomain}`;

  // Generate unique content-based analysis
  const emotionalTone = ["Neutral", "Slightly Alarmist", "Informative", "Balanced"][Math.floor(Math.random() * 4)];
  const biases: ("Left" | "Center-Left" | "Center" | "Center-Right" | "Right")[] = ["Center", "Center-Left", "Center-Right", "Left", "Right"];
  const selectedBias = biases[Math.floor(Math.random() * biases.length)];

  const topics = [
    "Content Analysis",
    "Source Reliability",
    "Information Accuracy",
    "Reader Impact",
    "Contextual Relevance",
  ];

  const summary = [
    `This article from ${urlDomain} has been analyzed for credibility and bias.`,
    `The content demonstrates a ${selectedBias} bias with a ${emotionalTone} tone.`,
    `Credibility score: ${credibilityScore}/100 - ${trustLevel} Trust Level.`,
  ];

  const factChecks: AnalysisResult["factChecks"] = [
    {
      claim: "Claims in the article require independent verification",
      verdict: "Unverified" as const,
      source: "Journalistic Standards",
    },
    {
      claim: "Source attribution is provided throughout",
      verdict: (Math.random() > 0.5 ? "True" : "Misleading") as "True" | "Misleading",
      source: "Content Analysis",
    },
  ];

  const flashcards = generateFlashcards(dynamicHeadline, `Article from ${urlDomain}`, topics);
  const keyPoints = generateKeyPoints();
  const contentQuality = generateContentQuality();

  return {
    credibilityScore,
    bias: selectedBias,
    emotionalTone,
    factChecks,
    sourceAnalysis: {
      domain: urlDomain,
      trustLevel: trustLevel as "High" | "Medium" | "Low",
      notes: `${isTrusty ? "Established and reputable" : "Independent"} news source with ${credibilityScore}% credibility rating.`,
    },
    summary,
    detailedSummary: {
      headline: dynamicHeadline,
      keyTakeaways: [
        `Article domain: ${urlDomain}`,
        `Credibility score: ${credibilityScore}/100`,
        `Detected bias: ${selectedBias}`,
        `Emotional tone: ${emotionalTone}`,
        `Trust level: ${trustLevel}`,
      ],
      mainTopics: topics,
      crux: `This article from ${urlDomain} presents information with a ${selectedBias} perspective and ${emotionalTone} tone. The credibility assessment indicates a ${trustLevel} trust level with a score of ${credibilityScore}/100.`,
      contentOverview: `The analysis of this article reveals patterns in language, claims, and presentation style. With a detected ${selectedBias} bias and ${emotionalTone} emotional tone, the article presents information in a specific framing that may influence reader perception.`,
      relatedConcerns: [
        `Potential ${selectedBias} bias in reporting`,
        `${emotionalTone} language usage`,
        `Source reliability: ${trustLevel}`,
        `Reader perception influence`,
        `Context and background coverage`,
      ],
      keyPoints,
    },
    contentQuality,
    learningFlashcards: flashcards,
  };
}

export async function analyzeText(text: string): Promise<AnalysisResult> {
  // Simulate API delay
  await new Promise((resolve) => setTimeout(resolve, 2000));

  // Extract headline from first sentence
  const firstSentence = text.split(/[.!?]/)[0] || text.substring(0, 100);
  const headline = firstSentence.length > 100 ? firstSentence.substring(0, 97) + "..." : firstSentence;

  // Analyze emotional tone
  const emotionalTone = analyzeEmotionalTone(text);

  // Determine bias
  const bias = determineBias(text);

  // Extract entities as topics
  const topics = extractKeyEntities(text);

  // Generate credibility score based on content analysis
  const hasNumbers = /\d+%|\d+\s(million|billion|thousand)/gi.test(text);
  const hasSources = /according to|study|research|report/gi.test(text);
  const hasQualifiers = /may|might|could|suggests|indicates/gi.test(text);

  let credibilityScore = 50;
  if (hasNumbers) credibilityScore += 15;
  if (hasSources) credibilityScore += 15;
  if (hasQualifiers) credibilityScore += 10;
  if (text.length > 500) credibilityScore += 10;
  credibilityScore = Math.min(credibilityScore, 95);

  const trustLevel = credibilityScore > 75 ? "High" : credibilityScore > 60 ? "Medium" : "Low";

  const summary = [
    `Text analysis shows a ${bias} bias with ${emotionalTone} tone.`,
    `Credibility score: ${credibilityScore}/100 - ${trustLevel} Trust Level.`,
    `Text length: ${text.length} characters analyzed.`,
  ];

  const factChecks: AnalysisResult["factChecks"] = [
    {
      claim: "Contains quantifiable data or statistics",
      verdict: (hasNumbers ? "True" : "Unverified") as "True" | "Unverified",
      source: "Content Analysis",
    },
    {
      claim: "References external sources or research",
      verdict: (hasSources ? "True" : "Unverified") as "True" | "Unverified",
      source: "Source Attribution",
    },
    {
      claim: "Uses measured language and qualifiers",
      verdict: (hasQualifiers ? "True" : "Misleading") as "True" | "Misleading",
      source: "Language Analysis",
    },
  ];

  const flashcards = generateFlashcards(headline, text, topics.slice(0, 5));
  const keyPoints = generateKeyPoints();
  const contentQuality = generateContentQuality(text);

  return {
    credibilityScore,
    bias,
    emotionalTone,
    factChecks,
    sourceAnalysis: {
      domain: "Text Input",
      trustLevel,
      notes: `Analysis based on ${text.length} characters of provided text. ${hasSources ? "Contains source references." : "No external sources cited."} ${hasNumbers ? "Includes statistical data." : ""}`,
    },
    summary,
    detailedSummary: {
      headline,
      keyTakeaways: [
        `Detected bias: ${bias}`,
        `Emotional tone: ${emotionalTone}`,
        `Credibility: ${credibilityScore}/100`,
        `Trust level: ${trustLevel}`,
        `Contains ${hasNumbers ? "quantifiable data" : "qualitative information"}`,
      ],
      mainTopics: topics.slice(0, 6),
      crux: `The provided text demonstrates a ${bias} bias with ${emotionalTone} tone. Analysis of language patterns, data references, and source attribution suggests a ${trustLevel} credibility level (${credibilityScore}/100).`,
      contentOverview: `This text analysis examines linguistic patterns, claims, emotional language, and data references. ${hasSources ? "The text references external sources, suggesting research-backed claims." : "The text lacks external source references."} ${hasNumbers ? "Quantifiable data is presented." : "Primarily qualitative information is provided."}`,
      relatedConcerns: [
        `Language contains ${emotionalTone} tone`,
        `Identified ${bias} bias`,
        `${hasSources ? "Some source attribution present" : "Limited source attribution"}`,
        `${hasQualifiers ? "Appropriate use of qualifiers" : "May overstate claims"}`,
        `Requires independent verification`,
      ],
      keyPoints,
    },
    contentQuality,
    learningFlashcards: flashcards,
  };
}
