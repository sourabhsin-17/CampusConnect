import { AlertTriangle, ArrowRight, Bot, Send, Sparkles } from 'lucide-react';
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { EventCard } from '../../components/events/EventCard';
import { Navbar } from '../../components/layout/Navbar';
import { BitmapGlyphText } from '../../components/raster/BitmapGlyphText';
import { useAuth } from '../../context/AuthContext';
import { ApiClientError, apiRequest } from '../../lib/api';
import type { EventItem } from '../../types';

interface ChatTurn {
  id: string;
  role: 'user' | 'assistant' | 'unavailable';
  text: string;
  matchedEvents?: EventItem[];
  followUpSuggestions?: string[];
}

const STARTER_PROMPTS = [
  'Find upcoming AI and machine learning events',
  'Which events are happening this week?',
  'Find hackathons where I can participate',
  'Which events are related to robotics?',
  'What events have I registered for?',
];

export default function AssistantPage() {
  const { user } = useAuth();
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [turns, setTurns] = useState<ChatTurn[]>([]);

  const submitQuery = async (queryText: string) => {
    const trimmed = queryText.trim();
    if (!trimmed || loading) return;

    const userTurn: ChatTurn = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    setTurns((prev) => [...prev, userTurn]);
    setInput('');
    setLoading(true);

    try {
      const res = await apiRequest<{
        answer: string;
        matchedEvents: EventItem[];
        followUpSuggestions: string[];
      }>('/api/ai/chat', {
        method: 'POST',
        body: JSON.stringify({ message: trimmed }),
      });

      setTurns((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: res.answer,
          matchedEvents: res.matchedEvents || [],
          followUpSuggestions: res.followUpSuggestions || [],
        },
      ]);
    } catch (err) {
      if (err instanceof ApiClientError && err.code === 'AI_SERVICE_UNAVAILABLE') {
        const details = err.details as { fallbackEvents?: EventItem[] } | undefined;
        setTurns((prev) => [
          ...prev,
          {
            id: `f-${Date.now()}`,
            role: 'unavailable',
            text: err.message,
            matchedEvents: details?.fallbackEvents || [],
          },
        ]);
      } else {
        setTurns((prev) => [
          ...prev,
          {
            id: `e-${Date.now()}`,
            role: 'unavailable',
            text:
              err instanceof Error
                ? err.message
                : 'Unable to process your request right now.',
          },
        ]);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitQuery(input);
  };

  return (
    <div data-surface="paper" className="surface-section min-h-screen flex flex-col">
      <Navbar />

      <main className="flex-1 raster-container py-10 max-w-5xl">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-8 pb-4 border-b border-[var(--surface-rule)]">
          <div className="flex items-center gap-4">
            <BitmapGlyphText text="AI" pixelSize={3} gap={1} />
            <div>
              <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight">
                Campus Assistant
              </h1>
              <p className="text-xs sm:text-sm surface-muted mt-1">
                {user
                  ? `Signed in as ${user.fullName} — answers use live campus events and your non-private schedule.`
                  : 'Ask natural-language questions about upcoming events, robotics labs, hackathons, and deadlines.'}
              </p>
            </div>
          </div>

          <Link
            to="/events"
            className="raster-btn-secondary px-3.5 py-2 text-xs"
          >
            <span>Browse All Events</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Starter Prompts */}
        <section className="surface-card p-5 mb-6">
          <div className="flex items-center gap-2 mb-3">
            <Sparkles className="w-4 h-4 text-[#0047ff] dark:text-[#dff044]" />
            <h2 className="font-mono text-xs font-semibold uppercase tracking-wide surface-muted">
              Suggested Queries
            </h2>
          </div>
          <div className="flex flex-wrap gap-2">
            {STARTER_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                disabled={loading}
                onClick={() => submitQuery(prompt)}
                className="px-3 py-1.5 text-xs font-medium border border-[var(--surface-rule)] bg-[var(--surface-bg)] text-[var(--surface-fg)] hover:bg-[#dff044] hover:text-[#101318] step-transition text-left disabled:opacity-50"
              >
                {prompt}
              </button>
            ))}
          </div>
        </section>

        {/* Conversation Thread */}
        <div className="space-y-6 mb-8">
          {turns.length === 0 ? (
            <div className="surface-card p-8 text-center space-y-2">
              <Bot className="w-7 h-7 mx-auto text-[#0047ff] dark:text-[#dff044]" />
              <p className="text-sm font-semibold">Ready for campus discovery</p>
              <p className="text-xs surface-muted max-w-md mx-auto">
                Pick a starter prompt above or ask in plain English to find matching events, check
                registration status, or explore upcoming robotics and AI sessions.
              </p>
            </div>
          ) : (
            turns.map((turn) => (
              <div
                key={turn.id}
                className={
                  turn.role === 'user'
                    ? 'surface-card p-4 border-l-4 border-l-[#0047ff] dark:border-l-[#dff044] ml-0 sm:ml-12'
                    : 'surface-card p-5'
                }
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="font-mono text-xs font-semibold uppercase tracking-wide surface-muted">
                    {turn.role === 'user'
                      ? user?.fullName || 'You'
                      : turn.role === 'unavailable'
                        ? 'Catalog Fallback Notice'
                        : 'Campus Assistant'}
                  </span>
                </div>

                {turn.role === 'unavailable' ? (
                  <div className="flex items-start gap-2.5 p-3 border border-amber-400/70 bg-amber-50 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200 text-xs sm:text-sm">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold">Live Gemini AI service is currently unavailable</p>
                      <p className="mt-0.5 opacity-90">
                        {turn.text} Showing live keyword and semantic matches from the campus catalog
                        below.
                      </p>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm leading-relaxed whitespace-pre-line">{turn.text}</p>
                )}

                {turn.matchedEvents && turn.matchedEvents.length > 0 ? (
                  <div className="mt-5 pt-4 border-t border-[var(--surface-rule-soft)]">
                    <p className="font-mono text-xs surface-muted mb-3">
                      {turn.role === 'unavailable' ? 'Closest Catalog Matches' : 'Referenced Events'}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {turn.matchedEvents.map((ev) => (
                        <EventCard key={ev.id} event={ev} />
                      ))}
                    </div>
                  </div>
                ) : null}

                {turn.followUpSuggestions && turn.followUpSuggestions.length > 0 ? (
                  <div className="mt-4 pt-3 border-t border-[var(--surface-rule-soft)] flex flex-wrap gap-2">
                    {turn.followUpSuggestions.map((s) => (
                      <button
                        key={s}
                        type="button"
                        disabled={loading}
                        onClick={() => submitQuery(s)}
                        className="px-2.5 py-1 text-xs border border-[var(--surface-rule-soft)] hover:border-[var(--surface-rule)] hover:bg-[#dff044] hover:text-[#101318] step-transition"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
            ))
          )}

          {loading ? (
            <div className="surface-card p-5 animate-pulse">
              <p className="font-mono text-xs surface-muted">Searching campus events...</p>
            </div>
          ) : null}
        </div>

        {/* Input Form */}
        <form onSubmit={handleSubmit} className="surface-card p-4 flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about AI workshops, robotics events, deadlines, or your registrations..."
            maxLength={500}
            className="raster-input flex-1 px-4 py-2.5 text-sm"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="raster-btn-primary px-5 py-2.5 text-sm disabled:opacity-50 whitespace-nowrap"
          >
            <Send className="w-4 h-4" />
            <span>{loading ? 'Asking...' : 'Ask Assistant'}</span>
          </button>
        </form>
      </main>
    </div>
  );
}
