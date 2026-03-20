import {
  AnalysisInputType,
  Prisma,
  PrismaClient,
} from "@prisma/client";
import {
  AnalyzeResponseDto,
  FactCheckResultDto,
  MlAnalysisDto,
} from "../dto/analyze-response.dto";
import { logger } from "../utils/logger";

export interface AnalysisHistoryItemDto {
  id: string;
  input_type: "url" | "text";
  url: string | null;
  text_hash: string | null;
  final_trust_score: number;
  category: string;
  created_at: string;
}

export interface SaveAnalysisInput {
  inputType: "url" | "text";
  url: string | null;
  textHash: string | null;
  cacheKey: string;
  finalScore: number;
  category: string;
  aiBreakdown: unknown;
  factCheckBreakdown: unknown;
  domainFlags: string[];
  deductions: string[];
  responsePayload: AnalyzeResponseDto;
  userId?: string | null;
}

export interface AnalysisRepository {
  findRecentByUrl(url: string, maxAgeHours: number): Promise<AnalyzeResponseDto | null>;
  saveAnalysis(input: SaveAnalysisInput): Promise<void>;
  findRecentHistoryByUser(
    userId: string,
    limit: number
  ): Promise<AnalysisHistoryItemDto[]>;
}

export class PrismaAnalysisRepository implements AnalysisRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findRecentByUrl(
    url: string,
    maxAgeHours: number
  ): Promise<AnalyzeResponseDto | null> {
    const cutoff = new Date(Date.now() - maxAgeHours * 60 * 60 * 1000);

    try {
      const report = await this.prisma.analysisReport.findFirst({
        where: {
          inputType: AnalysisInputType.URL,
          url,
          createdAt: {
            gte: cutoff,
          },
        },
        orderBy: {
          createdAt: "desc",
        },
      });

      if (!report) {
        return null;
      }

      return this.parseResponsePayload(report.responsePayload);
    } catch (error) {
      logger.error({ err: error, url }, "Failed to query cached analysis by URL");
      return null;
    }
  }

  async saveAnalysis(input: SaveAnalysisInput): Promise<void> {
    try {
      await this.prisma.analysisReport.create({
        data: {
          userId: input.userId ?? null,
          inputType:
            input.inputType === "url" ? AnalysisInputType.URL : AnalysisInputType.TEXT,
          url: input.url,
          textHash: input.textHash,
          cacheKey: input.cacheKey,
          finalScore: input.finalScore,
          category: input.category,
          aiBreakdown: input.aiBreakdown as Prisma.InputJsonValue,
          factCheckBreakdown: input.factCheckBreakdown as Prisma.InputJsonValue,
          domainFlags: input.domainFlags as Prisma.InputJsonValue,
          deductions: input.deductions as Prisma.InputJsonValue,
          responsePayload: input.responsePayload as unknown as Prisma.InputJsonValue,
        },
      });
    } catch (error) {
      // Persistence failure should not fail the main analyze request.
      logger.error({ err: error }, "Failed to persist analysis report");
    }
  }

  async findRecentHistoryByUser(
    userId: string,
    limit: number
  ): Promise<AnalysisHistoryItemDto[]> {
    const take = Math.max(1, Math.min(100, limit));

    try {
      const reports = await this.prisma.analysisReport.findMany({
        where: {
          userId,
        },
        orderBy: {
          createdAt: "desc",
        },
        take,
        select: {
          id: true,
          inputType: true,
          url: true,
          textHash: true,
          finalScore: true,
          category: true,
          createdAt: true,
        },
      });

      return reports.map((report) => ({
        id: report.id,
        input_type: report.inputType === AnalysisInputType.URL ? "url" : "text",
        url: report.url,
        text_hash: report.textHash,
        final_trust_score: report.finalScore,
        category: report.category,
        created_at: report.createdAt.toISOString(),
      }));
    } catch (error) {
      logger.error({ err: error, userId }, "Failed to query analysis history by user");
      return [];
    }
  }

  private parseResponsePayload(payload: Prisma.JsonValue): AnalyzeResponseDto | null {
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
      return null;
    }

    const candidate = payload as Partial<AnalyzeResponseDto>;
    if (
      typeof candidate.final_trust_score !== "number" ||
      !candidate.ml_analysis ||
      !candidate.domain_analysis ||
      !Array.isArray(candidate.fact_check_results) ||
      !candidate.trust_score_explanation
    ) {
      return null;
    }

    return {
      final_trust_score: candidate.final_trust_score,
      trust_score_explanation: candidate.trust_score_explanation,
      ml_analysis: candidate.ml_analysis as MlAnalysisDto,
      fact_check_results: candidate.fact_check_results as FactCheckResultDto[],
      domain_analysis: candidate.domain_analysis,
    };
  }
}
