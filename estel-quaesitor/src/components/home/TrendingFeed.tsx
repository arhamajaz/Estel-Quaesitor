'use client'

import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Newspaper, ArrowRight, ExternalLink, Zap } from 'lucide-react';

interface NewsArticle {
  title: string;
  description: string;
  url: string;
  source: string;
  publishedAt: string;
  urlToImage: string;
}

interface TrendingFeedProps {
  onSelectArticle: (url: string) => void;
}

export const TrendingFeed: React.FC<TrendingFeedProps> = ({ onSelectArticle }) => {
  const [articles, setArticles] = useState<NewsArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchNews = async () => {
      try {
        const response = await fetch('/api/news');
        const data = await response.json();
        if (data.success) {
          setArticles(data.articles);
        } else {
          setError(data.error || "Failed to load trending news.");
        }
      } catch (err) {
        setError("Network error. Please try again later.");
      } finally {
        setLoading(false);
      }
    };

    fetchNews();
  }, []);

  if (loading) {
    return (
      <div className="space-y-4 py-8">
        <div className="flex items-center gap-2 mb-6">
          <div className="w-8 h-8 bg-zinc-800 rounded animate-pulse" />
          <div className="w-48 h-6 bg-zinc-800 rounded animate-pulse" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-64 bg-zinc-900/50 rounded-xl border border-zinc-800 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (error || articles.length === 0) return null;

  return (
    <div className="py-8 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-500/10 rounded-lg">
            <Newspaper className="w-6 h-6 text-blue-400" />
          </div>
          <h2 className="text-2xl font-bold text-white tracking-tight">Trending Now</h2>
        </div>
        <p className="text-zinc-400 text-sm hidden md:block">Real-time headlines ready for AI analysis</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {articles.map((article, index) => (
          <motion.div
            key={article.url}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            className="group relative bg-zinc-900/40 hover:bg-zinc-900/60 backdrop-blur-sm border border-zinc-800/50 hover:border-blue-500/30 rounded-2xl overflow-hidden transition-all duration-300"
          >
            {/* Image overlay/fallback */}
            <div className="h-40 bg-zinc-800 relative overflow-hidden">
              {article.urlToImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img 
                  src={article.urlToImage} 
                  alt={article.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 opacity-60 group-hover:opacity-80"
                />
              ) : (
                <div className="flex items-center justify-center h-full text-zinc-600">
                  <Newspaper className="w-12 h-12" />
                </div>
              )}
              <div className="absolute top-3 left-3 px-2 py-1 bg-black/60 backdrop-blur-md rounded text-[10px] uppercase font-bold text-zinc-300 border border-white/10">
                {article.source}
              </div>
            </div>

            <div className="p-5 space-y-3">
              <h3 className="font-semibold text-zinc-100 line-clamp-2 leading-tight group-hover:text-white transition-colors">
                {article.title}
              </h3>
              <p className="text-zinc-400 text-sm line-clamp-2">
                {article.description || "Click analyze to see the full content and credibility score."}
              </p>
              
              <div className="pt-2 flex items-center justify-between">
                <button
                  onClick={() => onSelectArticle(article.url)}
                  className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-full transition-all group/btn"
                >
                  <Zap className="w-3 h-3 fill-white" />
                  Analyze Now
                  <ArrowRight className="w-3 h-3 group-hover/btn:translate-x-1 transition-transform" />
                </button>
                <a 
                  href={article.url} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="p-2 text-zinc-500 hover:text-zinc-300 transition-colors"
                  title="View original article"
                >
                  <ExternalLink className="w-4 h-4" />
                </a>
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
};
